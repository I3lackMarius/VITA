import mongoose, { Document, Schema } from 'mongoose';

/**
 * Task represents a single actionable item to be completed. It may be
 * associated with a due date and completion status. KPI calculations run
 * asynchronously; no expensive queries should occur on request.
 */
export interface Task extends Document {
  title: string;
  description?: string;
  dueDate?: Date;
  completed: boolean;
  createdAt: Date;
}

const TaskSchema = new Schema<Task>({
  title: { type: String, required: true },
  description: { type: String },
  dueDate: { type: Date },
  completed: { type: Boolean, default: false },
  createdAt: { type: Date, default: Date.now }
});

export const TaskModel = mongoose.model<Task>('Task', TaskSchema);