import { trace } from '@opentelemetry/api';
import { FinanceModel } from '../models/finance';
import { TaskModel } from '../models/tasks';
import { GoalModel } from '../models/goals';
import { DailyCheckInModel, HabitLogModel } from '../models/personal';
import { formatDate } from '../utils/date';
import { AlertModel } from '../models/alert';
import { SystemInsightRecordModel } from '../models/systemInsightRecord';

const tracer = trace.getTracer('system-insights-service');

type SectionCount = { section: string; count: number };

function sanitizeKeys(input: Record<string, number>) {
  const sanitized: Record<string, number> = {};
  for (const [key, value] of Object.entries(input)) {
    sanitized[key.replace(/\./g, '_')] = value;
  }
  return sanitized;
}

function pickTopSections(counts: SectionCount[], limit = 3) {
  return counts
    .filter((entry) => entry.count > 0)
    .sort((a, b) => b.count - a.count)
    .slice(0, limit)
    .map((entry) => entry.section);
}

export async function generateSystemInsights(windowDays = 7) {
  return tracer.startActiveSpan('system.insights.generate', async (span) => {
    try {
      const now = new Date();
      const windowStart = new Date(now.getTime() - windowDays * 24 * 60 * 60 * 1000);
      const startKey = formatDate(windowStart);
      const endKey = formatDate(now);

      const [financeCount, tasksCount, goalsCount, activeAlerts, checkinsCount, habitDoneCount] =
        await Promise.all([
        FinanceModel.countDocuments({ timestamp: { $gte: windowStart } }),
        TaskModel.countDocuments({ createdAt: { $gte: windowStart } }),
        GoalModel.countDocuments({ updatedAt: { $gte: windowStart } }),
        AlertModel.find({ status: 'active' }).lean(),
        DailyCheckInModel.countDocuments({ dateKey: { $gte: startKey, $lte: endKey } }),
        HabitLogModel.countDocuments({
          dateKey: { $gte: startKey, $lte: endKey },
          done: true
        })
      ]);

      const sectionCounts: SectionCount[] = [
        { section: 'finance', count: financeCount },
        { section: 'tasks', count: tasksCount },
        { section: 'goals', count: goalsCount },
        { section: 'personal', count: checkinsCount + habitDoneCount }
      ];

      const actionsCount: Record<string, number> = sanitizeKeys({
        finance_transactions: financeCount,
        tasks_created: tasksCount,
        goals_updated: goalsCount,
        personal_checkins: checkinsCount,
        personal_habits_done: habitDoneCount
      });

      const byDomain: Record<string, number> = {};
      for (const alert of activeAlerts) {
        byDomain[alert.domain] = (byDomain[alert.domain] ?? 0) + 1;
      }

      const record = await SystemInsightRecordModel.create({
        windowDays,
        generatedAt: now,
        usage: {
          topSections: pickTopSections(sectionCounts),
          actionsCount
        },
        performance: {
          homepageP95Ms: null,
          slowOperations: []
        },
        errorStats: {
          count: activeAlerts.length,
          byDomain
        }
      });

      span.setAttribute('windowDays', windowDays);
      span.setAttribute('alerts.count', activeAlerts.length);
      span.setAttribute('finance.count', financeCount);
      span.setAttribute('tasks.count', tasksCount);
      span.setAttribute('goals.count', goalsCount);

      return record;
    } finally {
      span.end();
    }
  });
}
