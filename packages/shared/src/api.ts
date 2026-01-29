export type ApiSuccess<T> = {
  ok: true;
  data: T;
};

export type ApiError = {
  ok: false;
  error: {
    message: string;
    code?: string;
    details?: unknown;
  };
};

export type ApiResponse<T> = ApiSuccess<T> | ApiError;

export type DashboardStatus = {
  date: string;
  week: string;
  systemStatus: 'green' | 'yellow' | 'red';
  alerts: { domain: string; message: string }[];
};

export type FinanceSnapshot = {
  netWorth: number;
  deltaMonth: number;
  liquidity: number;
  savingRate: number;
  burnRate: number;
  runwayMonths: number;
  asOf: string;
};

export type TaskFocus = {
  tasks: { id: string; title: string; priority: 'high' | 'medium' | 'low'; dueDate?: string | Date }[];
  openCount: number;
  overdueCount: number;
};

export type GoalProgress = {
  goal: { id: string; name: string; progress: number; delta30d: number } | null;
  nextAction: string | null;
};

export type PersonalState = {
  energy: number;
  habit: { name: string; doneToday: boolean };
  focusScore: number;
};

export type SystemInsights = {
  usage: { topSections: string[]; actionsCount: Record<string, number> };
  performance: { homepageP95Ms: number | null; slowOperations: string[] };
  errors: { count: number; byDomain: Record<string, number> };
};

export type DashboardHomepage = {
  status: DashboardStatus;
  finance: FinanceSnapshot;
  tasks: TaskFocus;
  goals: GoalProgress;
  personal: PersonalState;
  system: SystemInsights;
};

export type FinanceTransaction = {
  _id: string;
  amount: number;
  category: string;
  type: 'income' | 'expense';
  timestamp: string;
};

export type FinanceSummary = {
  range: string;
  income: number;
  expense: number;
  net: number;
};

export type TaskItem = {
  _id: string;
  title: string;
  description?: string;
  completed: boolean;
  dueDate?: string;
  createdAt: string;
};

export type GoalItem = {
  _id: string;
  name: string;
  targetValue: number;
  currentValue: number;
  category: string;
  createdAt: string;
  updatedAt: string;
};

export type HabitItem = {
  id: string;
  name: string;
  isActive: boolean;
};

export type DailyCheckIn = {
  _id: string;
  dateKey: string;
  energy: number;
  focusScore: number;
  note?: string;
};

export type AlertItem = {
  _id: string;
  code: string;
  domain: string;
  message: string;
  severity: 'low' | 'medium' | 'high';
  status: 'active' | 'resolved';
  resolvedAt?: string | null;
  lastSeenAt?: string | null;
  metadata?: Record<string, unknown>;
  createdAt?: string;
  updatedAt?: string;
};
