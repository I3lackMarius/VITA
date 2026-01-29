import { trace } from '@opentelemetry/api';
import { FinanceModel } from '../models/finance';
import { TaskModel } from '../models/tasks';
import { GoalModel } from '../models/goals';
import { SystemInsightModel } from '../models/system';
import { SystemInsightRecordModel } from '../models/systemInsightRecord';
import { AlertModel } from '../models/alert';
import { getPersonalStateSnapshot } from '../personal/personalService';
import { KPI_KEYS } from '../../../../packages/shared/src/index';
import { diffInDays, endOfMonth, formatDate, getIsoWeekString, startOfMonth } from '../utils/date';

type SystemStatus = 'green' | 'yellow' | 'red';

type DashboardAlert = {
  domain: string;
  message: string;
};

type DashboardStatusResponse = {
  date: string;
  week: string;
  systemStatus: SystemStatus;
  alerts: DashboardAlert[];
};

type FinanceSnapshotResponse = {
  netWorth: number;
  deltaMonth: number;
  liquidity: number;
  savingRate: number;
  burnRate: number;
  runwayMonths: number;
  asOf: string;
};

type TaskFocusItem = {
  id: string;
  title: string;
  priority: 'high' | 'medium' | 'low';
  dueDate?: Date;
  goal?: string | null;
};

type TasksFocusResponse = {
  tasks: TaskFocusItem[];
  openCount: number;
  overdueCount: number;
};

type GoalProgressResponse = {
  goal: {
    id: string;
    name: string;
    progress: number;
    delta30d: number;
  } | null;
  nextAction: string | null;
};

type PersonalStateResponse = {
  energy: number;
  habit: {
    name: string;
    doneToday: boolean;
  };
  focusScore: number;
};

type SystemInsightsResponse = {
  usage: {
    topSections: string[];
    actionsCount: Record<string, number>;
  };
  performance: {
    homepageP95Ms: number | null;
    slowOperations: string[];
  };
  errors: {
    count: number;
    byDomain: Record<string, number>;
  };
};

const tracer = trace.getTracer('dashboard-service');

async function getLatestKpiValue(metricKey: string) {
  const latest = await SystemInsightModel.findOne({ metricKey })
    .sort({ capturedAt: -1 })
    .lean();
  return latest?.value ?? 0;
}

async function aggregateFinanceTotals(match: Record<string, unknown>) {
  const rows = await FinanceModel.aggregate([
    { $match: match },
    { $group: { _id: '$type', total: { $sum: '$amount' } } }
  ]);

  let income = 0;
  let expense = 0;
  for (const row of rows) {
    if (row._id === 'income') {
      income = row.total ?? 0;
    } else if (row._id === 'expense') {
      expense = row.total ?? 0;
    }
  }
  return { income, expense };
}

function computePriority(dueDate?: Date): 'low' | 'medium' | 'high' {
  if (!dueDate) {
    return 'low';
  }
  const days = diffInDays(new Date(), dueDate);
  if (days <= 2) {
    return 'high';
  }
  if (days <= 7) {
    return 'medium';
  }
  return 'low';
}

export async function getDashboardStatus(): Promise<DashboardStatusResponse> {
  return tracer.startActiveSpan('dashboard.status.load', async (span) => {
    try {
  const [income, expense, openTasks, goalsProgress, activeAlerts] = await Promise.all([
    getLatestKpiValue(KPI_KEYS.FINANCE_TOTAL_INCOME),
    getLatestKpiValue(KPI_KEYS.FINANCE_TOTAL_EXPENSE),
    getLatestKpiValue(KPI_KEYS.TASKS_OPEN_COUNT),
    getLatestKpiValue(KPI_KEYS.GOALS_AVERAGE_PROGRESS),
    AlertModel.find({ status: 'active' }).sort({ updatedAt: -1 }).limit(2).lean()
  ]);

  const alerts: DashboardAlert[] = [];
  for (const alert of activeAlerts) {
    alerts.push({ domain: alert.domain, message: alert.message });
  }
  if (alerts.length === 0) {
    if (income > 0 && expense > income) {
      alerts.push({
        domain: 'finance',
        message: 'Spesa sopra le entrate nel periodo corrente'
      });
    }
    if (openTasks > 10) {
      alerts.push({
        domain: 'tasks',
        message: 'Troppe attività aperte rispetto alla capacità attuale'
      });
    }
    if (goalsProgress > 0 && goalsProgress < 0.4) {
      alerts.push({
        domain: 'goals',
        message: 'Progressi sugli obiettivi sotto la soglia attesa'
      });
    }
  }

      const systemStatus: SystemStatus =
        alerts.length === 0 ? 'green' : alerts.length > 1 ? 'red' : 'yellow';

      const now = new Date();
      return {
        date: formatDate(now),
        week: getIsoWeekString(now),
        systemStatus,
        alerts: alerts.slice(0, 2)
      };
    } finally {
      span.end();
    }
  });
}

export async function getFinanceSnapshot(range: string): Promise<FinanceSnapshotResponse> {
  return tracer.startActiveSpan('dashboard.finance_snapshot.load', async (span) => {
    try {
      const now = new Date();
      const normalizedRange = range.toUpperCase();
      let rangeStart: Date | null = null;
      let rangeEnd: Date | null = null;
      let prevStart: Date | null = null;
      let prevEnd: Date | null = null;

      if (normalizedRange === 'MTD') {
        rangeStart = startOfMonth(now);
        rangeEnd = now;
        const prevMonthDate = new Date(now.getFullYear(), now.getMonth() - 1, 1);
        prevStart = startOfMonth(prevMonthDate);
        prevEnd = endOfMonth(prevMonthDate);
      } else if (normalizedRange === 'YTD') {
        rangeStart = new Date(now.getFullYear(), 0, 1);
        rangeEnd = now;
      }

      const match: Record<string, unknown> = {};
      if (rangeStart && rangeEnd) {
        match.timestamp = { $gte: rangeStart, $lte: rangeEnd };
      }

      const { income, expense } = await aggregateFinanceTotals(match);
      const netWorth = income - expense;
      let deltaMonth = 0;
      if (prevStart && prevEnd) {
        const prevTotals = await aggregateFinanceTotals({
          timestamp: { $gte: prevStart, $lte: prevEnd }
        });
        deltaMonth = netWorth - (prevTotals.income - prevTotals.expense);
      }

      const liquidity = netWorth;
      const savingRate = income > 0 ? ((income - expense) / income) * 100 : 0;

      const days = rangeStart ? Math.max(1, diffInDays(rangeStart, rangeEnd ?? now) + 1) : 30;
      const burnRate = days > 0 ? (expense / days) * 30 : 0;
      const runwayMonths = burnRate > 0 ? liquidity / burnRate : 0;

      return {
        netWorth,
        deltaMonth,
        liquidity,
        savingRate: Number(savingRate.toFixed(2)),
        burnRate: Number(burnRate.toFixed(2)),
        runwayMonths: Number(runwayMonths.toFixed(1)),
        asOf: formatDate(now)
      };
    } finally {
      span.end();
    }
  });
}

export async function getTasksFocus(): Promise<TasksFocusResponse> {
  return tracer.startActiveSpan('dashboard.tasks_focus.load', async (span) => {
    try {
      const now = new Date();
      const openTasks = await TaskModel.find({ completed: false }).lean();
      const openCount = openTasks.length;
      const overdueCount = openTasks.filter(
        (task) => task.dueDate && task.dueDate < now
      ).length;

      const tasks = openTasks
        .sort((a, b) => {
          const aTime = a.dueDate ? a.dueDate.getTime() : Number.MAX_SAFE_INTEGER;
          const bTime = b.dueDate ? b.dueDate.getTime() : Number.MAX_SAFE_INTEGER;
          return aTime - bTime;
        })
        .slice(0, 3)
        .map((task) => ({
          id: task._id.toString(),
          title: task.title,
          priority: computePriority(task.dueDate),
          dueDate: task.dueDate,
          goal: null
        }));

      return { tasks, openCount, overdueCount };
    } finally {
      span.end();
    }
  });
}

export async function getGoalProgress(): Promise<GoalProgressResponse> {
  return tracer.startActiveSpan('dashboard.goal_progress.load', async (span) => {
    try {
      const goals = await GoalModel.find().lean();
      if (goals.length === 0) {
        return { goal: null, nextAction: null };
      }

      const scored = goals.map((goal) => {
        const progress = goal.targetValue > 0 ? goal.currentValue / goal.targetValue : 0;
        return { goal, progress };
      });

      scored.sort((a, b) => a.progress - b.progress);
      const target = scored[0];
      const progressPercent = Math.round(target.progress * 100);
      const nextAction = `Aggiorna il progresso per "${target.goal.name}"`;

      return {
        goal: {
          id: target.goal._id.toString(),
          name: target.goal.name,
          progress: progressPercent,
          delta30d: 0
        },
        nextAction
      };
    } finally {
      span.end();
    }
  });
}

export async function getPersonalState(): Promise<PersonalStateResponse> {
  return tracer.startActiveSpan('dashboard.personal_state.load', async (span) => {
    try {
      return await getPersonalStateSnapshot();
    } finally {
      span.end();
    }
  });
}

export async function getSystemInsights(windowDays?: number): Promise<SystemInsightsResponse> {
  return tracer.startActiveSpan('dashboard.system_insights.load', async (span) => {
    try {
      const latest = await SystemInsightRecordModel.findOne({
        ...(windowDays ? { windowDays } : {})
      })
        .sort({ generatedAt: -1 })
        .lean();

      if (!latest) {
        return {
          usage: { topSections: [], actionsCount: {} },
          performance: { homepageP95Ms: null, slowOperations: [] },
          errors: { count: 0, byDomain: {} }
        };
      }

      const actionsCount =
        latest.usage?.actionsCount && latest.usage.actionsCount instanceof Map
          ? Object.fromEntries(latest.usage.actionsCount)
          : latest.usage?.actionsCount ?? {};

      const byDomain =
        latest.errorStats?.byDomain && latest.errorStats.byDomain instanceof Map
          ? Object.fromEntries(latest.errorStats.byDomain)
          : latest.errorStats?.byDomain ?? {};

      return {
        usage: {
          topSections: latest.usage?.topSections ?? [],
          actionsCount
        },
        performance: {
          homepageP95Ms: latest.performance?.homepageP95Ms ?? null,
          slowOperations: latest.performance?.slowOperations ?? []
        },
        errors: {
          count: latest.errorStats?.count ?? 0,
          byDomain
        }
      };
    } finally {
      span.end();
    }
  });
}
