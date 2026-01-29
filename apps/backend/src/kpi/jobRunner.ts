import { eventBus } from '../eventBus';
import { FinanceModel } from '../models/finance';
import { TaskModel } from '../models/tasks';
import { GoalModel } from '../models/goals';
import { SystemInsightModel } from '../models/system';
import { KPI_KEYS } from '../../../../packages/shared/src/index';

/**
 * KPIJobRunner coordinates the execution of scheduled and event-driven KPI
 * calculations. It listens to domain events via the internal event bus and
 * triggers recalculation routines. Scheduled jobs should be registered in
 * `startScheduledJobs` and use lightweight Mongo queries.
 */
class KPIJobRunner {
  constructor() {
    // Register event listeners
    eventBus.onEvent('finance:transactionCreated', async () => {
      await this.calculateFinanceKPIs();
    });

    eventBus.onEvent('tasks:taskCreated', async () => {
      await this.calculateTaskKPIs();
    });

    eventBus.onEvent('goals:goalUpdated', async () => {
      await this.calculateGoalKPIs();
    });
  }

  /**
   * Start all scheduled KPI jobs. This function should be called once at
   * startup. In this simplified implementation we use setInterval for
   * demonstration; in a production system consider a job scheduler like
   * BullMQ or Agenda.
   */
  startScheduledJobs() {
    // Daily financial aggregation
    setInterval(() => this.calculateFinanceKPIs(), 24 * 60 * 60 * 1000);
    // Hourly task aggregation
    setInterval(() => this.calculateTaskKPIs(), 60 * 60 * 1000);
    // Daily goal aggregation
    setInterval(() => this.calculateGoalKPIs(), 24 * 60 * 60 * 1000);
  }

  /**
   * Compute finance-related KPIs such as total income and expenses.
   */
  async calculateFinanceKPIs() {
    const incomeSum = await FinanceModel.aggregate([
      { $match: { type: 'income' } },
      { $group: { _id: null, total: { $sum: '$amount' } } }
    ]);
    const expenseSum = await FinanceModel.aggregate([
      { $match: { type: 'expense' } },
      { $group: { _id: null, total: { $sum: '$amount' } } }
    ]);

    const totalIncome = incomeSum[0]?.total || 0;
    const totalExpense = expenseSum[0]?.total || 0;

    await SystemInsightModel.findOneAndUpdate(
      { metricKey: KPI_KEYS.FINANCE_TOTAL_INCOME },
      { value: totalIncome, capturedAt: new Date() },
      { upsert: true }
    );
    await SystemInsightModel.findOneAndUpdate(
      { metricKey: KPI_KEYS.FINANCE_TOTAL_EXPENSE },
      { value: totalExpense, capturedAt: new Date() },
      { upsert: true }
    );
  }

  /**
   * Compute task-related KPIs such as the number of open tasks.
   */
  async calculateTaskKPIs() {
    const openTasksCount = await TaskModel.countDocuments({ completed: false });
    await SystemInsightModel.findOneAndUpdate(
      { metricKey: KPI_KEYS.TASKS_OPEN_COUNT },
      { value: openTasksCount, capturedAt: new Date() },
      { upsert: true }
    );
  }

  /**
   * Compute goal-related KPIs such as overall progress.
   */
  async calculateGoalKPIs() {
    const goals = await GoalModel.find();
    const totalProgress = goals.reduce((sum, goal) => sum + goal.currentValue / goal.targetValue, 0);
    const averageProgress = goals.length > 0 ? totalProgress / goals.length : 0;
    await SystemInsightModel.findOneAndUpdate(
      { metricKey: KPI_KEYS.GOALS_AVERAGE_PROGRESS },
      { value: averageProgress, capturedAt: new Date() },
      { upsert: true }
    );
  }
}

export const kpiJobRunner = new KPIJobRunner();
