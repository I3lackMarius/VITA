import { EventEmitter } from 'events';

/**
 * Internal event bus used throughout the backend. The bus extends Node.js
 * EventEmitter but constrains the event names to a known set. Events are
 * strongly typed via a generic payload type for better developer safety.
 */
export type DomainEvent =
  | { type: 'finance:transactionCreated'; payload: any }
  | { type: 'tasks:taskCreated'; payload: any }
  | { type: 'tasks:taskUpdated'; payload: any }
  | { type: 'goals:goalCreated'; payload: any }
  | { type: 'goals:goalUpdated'; payload: any }
  | { type: 'system:heartbeat'; payload: any };

class InternalEventBus extends EventEmitter {
  emitEvent(event: DomainEvent) {
    super.emit(event.type, event.payload);
  }

  onEvent<T extends DomainEvent['type']>(
    type: T,
    listener: (payload: Extract<DomainEvent, { type: T }>['payload']) => void
  ) {
    super.on(type, listener);
  }
}

export const eventBus = new InternalEventBus();
