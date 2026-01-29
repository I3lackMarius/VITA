import mongoose, { Document, Schema, Types } from 'mongoose';

export interface DailyCheckIn extends Document {
  dateKey: string;
  energy: number;
  focusScore: number;
  note?: string;
  createdAt: Date;
}

export interface Habit extends Document {
  name: string;
  isActive: boolean;
  createdAt: Date;
  updatedAt: Date;
}

export interface HabitLog extends Document {
  habitId: Types.ObjectId;
  dateKey: string;
  done: boolean;
  createdAt: Date;
  updatedAt: Date;
}

const DailyCheckInSchema = new Schema<DailyCheckIn>({
  dateKey: { type: String, required: true, index: true },
  energy: { type: Number, required: true, min: 0, max: 5 },
  focusScore: { type: Number, required: true, min: 0, max: 5 },
  note: { type: String }
});

DailyCheckInSchema.index({ dateKey: 1 }, { unique: true });

const HabitSchema = new Schema<Habit>(
  {
    name: { type: String, required: true },
    isActive: { type: Boolean, default: true }
  },
  { timestamps: true }
);

const HabitLogSchema = new Schema<HabitLog>(
  {
    habitId: { type: Schema.Types.ObjectId, ref: 'Habit', required: true, index: true },
    dateKey: { type: String, required: true, index: true },
    done: { type: Boolean, default: false }
  },
  { timestamps: true }
);

HabitLogSchema.index({ habitId: 1, dateKey: 1 }, { unique: true });

export const DailyCheckInModel = mongoose.model<DailyCheckIn>('DailyCheckIn', DailyCheckInSchema);
export const HabitModel = mongoose.model<Habit>('Habit', HabitSchema);
export const HabitLogModel = mongoose.model<HabitLog>('HabitLog', HabitLogSchema);
