/**
 * Shared constants and types used across Vita applications. By placing
 * definitions here we avoid cross-package circular dependencies and ensure
 * consistent names.
 */

// KPI keys used for storing values in SystemInsight documents.
export const KPI_KEYS = {
  FINANCE_TOTAL_INCOME: 'finance.totalIncome',
  FINANCE_TOTAL_EXPENSE: 'finance.totalExpense',
  TASKS_OPEN_COUNT: 'tasks.openCount',
  GOALS_AVERAGE_PROGRESS: 'goals.averageProgress'
} as const;

// Alert codes categorise alert types for the alert engine (to be implemented in
// later phases).
export const ALERT_CODES = {
  FINANCE_OVERSPENDING: 'FINANCE_OVERSPENDING',
  TASKS_OVERDUE: 'TASKS_OVERDUE',
  SYSTEM_ANOMALY: 'SYSTEM_ANOMALY',
  PERSONAL_CHECKIN_MISSING: 'PERSONAL_CHECKIN_MISSING'
} as const;

export type AlertCode = typeof ALERT_CODES[keyof typeof ALERT_CODES];

export * from './api';
