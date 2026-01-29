import { trace } from '@opentelemetry/api';
import { AlertModel } from '../models/alert';
import { TaskModel } from '../models/tasks';
import { SystemInsightModel } from '../models/system';
import { SystemInsightRecordModel } from '../models/systemInsightRecord';
import { ALERT_CODES, KPI_KEYS } from '../../../../packages/shared/src/index';

const tracer = trace.getTracer('alert-engine');

type AlertDefinition = {
  code: keyof typeof ALERT_CODES;
  domain: string;
  severity: 'low' | 'medium' | 'high';
  message: string;
  active: boolean;
  metadata?: Record<string, unknown>;
};

async function upsertAlert(definition: AlertDefinition) {
  const codeValue = ALERT_CODES[definition.code];
  if (definition.active) {
    await AlertModel.findOneAndUpdate(
      { code: codeValue },
      {
        code: codeValue,
        domain: definition.domain,
        message: definition.message,
        severity: definition.severity,
        status: 'active',
        resolvedAt: null,
        metadata: definition.metadata ?? {}
      },
      { upsert: true, new: true }
    );
    return;
  }

  await AlertModel.findOneAndUpdate(
    { code: codeValue, status: 'active' },
    { status: 'resolved', resolvedAt: new Date() },
    { new: true }
  );
}

async function getLatestKpiValue(metricKey: string) {
  const latest = await SystemInsightModel.findOne({ metricKey })
    .sort({ capturedAt: -1 })
    .lean();
  return latest?.value ?? 0;
}

export async function evaluateAlerts() {
  return tracer.startActiveSpan('alerts.evaluate', async (span) => {
    try {
      const [income, expense, overdueTasks, latestSystemInsight] = await Promise.all([
        getLatestKpiValue(KPI_KEYS.FINANCE_TOTAL_INCOME),
        getLatestKpiValue(KPI_KEYS.FINANCE_TOTAL_EXPENSE),
        TaskModel.countDocuments({ completed: false, dueDate: { $lt: new Date() } }),
        SystemInsightRecordModel.findOne().sort({ generatedAt: -1 }).lean()
      ]);

      const financeActive = income > 0 && expense > income * 1.05;
      const tasksActive = overdueTasks > 0;
      const systemErrors = latestSystemInsight?.errorStats?.count ?? 0;
      const systemActive = systemErrors > 0;

      const definitions: AlertDefinition[] = [
        {
          code: 'FINANCE_OVERSPENDING',
          domain: 'finance',
          severity: financeActive ? 'high' : 'low',
          message: 'Spesa corrente superiore alle entrate previste',
          active: financeActive,
          metadata: { income, expense }
        },
        {
          code: 'TASKS_OVERDUE',
          domain: 'tasks',
          severity: tasksActive ? 'medium' : 'low',
          message: 'Ci sono attività in ritardo da recuperare',
          active: tasksActive,
          metadata: { overdue: overdueTasks }
        },
        {
          code: 'SYSTEM_ANOMALY',
          domain: 'system',
          severity: systemActive ? 'high' : 'low',
          message: 'Sono presenti anomalie di sistema recenti',
          active: systemActive,
          metadata: { errors: systemErrors }
        }
      ];

      for (const definition of definitions) {
        await upsertAlert(definition);
      }

      span.setAttribute('finance.active', financeActive);
      span.setAttribute('tasks.overdue', overdueTasks);
      span.setAttribute('system.errors', systemErrors);
    } finally {
      span.end();
    }
  });
}
