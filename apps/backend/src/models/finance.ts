import mongoose, { Document, Schema } from 'mongoose';

/**
 * FinanceTransaction represents a record of a financial activity such as an
 * income or an expense. Calculations for KPIs are performed asynchronously
 * elsewhere via scheduled jobs and event listeners.
 */
export interface FinanceTransaction extends Document {
  amount: number;
  category: string;
  type: 'income' | 'expense';
  timestamp: Date;
}

const FinanceSchema = new Schema<FinanceTransaction>({
  amount: { type: Number, required: true },
  category: { type: String, required: true },
  type: { type: String, enum: ['income', 'expense'], required: true },
  timestamp: { type: Date, default: Date.now }
});

export const FinanceModel = mongoose.model<FinanceTransaction>('Finance', FinanceSchema);