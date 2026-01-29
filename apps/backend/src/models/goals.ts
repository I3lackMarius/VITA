import mongoose, { Document, Schema } from 'mongoose';

/**
 * Goal represents a user-defined objective. Goals may be financial or
 * personal; progress is updated through events and recorded metrics. The
 * KPI engine should process events asynchronously for progress tracking.
 */
export interface Goal extends Document {
  name: string;
  targetValue: number;
  currentValue: number;
  category: string;
  createdAt: Date;
  updatedAt: Date;
}

const GoalSchema = new Schema<Goal>({
  name: { type: String, required: true },
  targetValue: { type: Number, required: true },
  currentValue: { type: Number, default: 0 },
  category: { type: String, required: true },
  createdAt: { type: Date, default: Date.now },
  updatedAt: { type: Date, default: Date.now }
});

GoalSchema.pre('save', function (next) {
  this.updatedAt = new Date();
  next();
});

export const GoalModel = mongoose.model<Goal>('Goal', GoalSchema);