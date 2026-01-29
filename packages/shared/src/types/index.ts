// Shared type definitions for VITA domains

export interface FinanceRecord {
  _id: string;
  userId: string;
  amount: number;
  category: string;
  timestamp: Date;
}

export interface Task {
  _id: string;
  userId: string;
  title: string;
  description?: string;
  completed: boolean;
  dueDate?: Date;
}

export interface Goal {
  _id: string;
  userId: string;
  name: string;
  target: number;
  progress: number;
  dueDate?: Date;
}

export interface SystemInsight {
  _id: string;
  timestamp: Date;
  metric: string;
  value: number;
  tags?: Record<string, string>;
}

/**
 * Generic event envelope used by the internal EventBus.  Each event
 * carries a type and a payload whose shape depends on the event.
 */
export interface DomainEvent<T = any> {
  type: string;
  payload: T;
  timestamp: Date;
}

export type KPIKey =
  | 'finance:spendingRate'
  | 'tasks:completionRate'
  | 'goals:progressRate'
  | 'system:uptime'
  | 'system:errorRate'
  | 'system:latency';