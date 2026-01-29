import { trace } from '@opentelemetry/api';
import { Types } from 'mongoose';
import { DailyCheckInModel, HabitLogModel, HabitModel } from '../models/personal';
import { formatDate } from '../utils/date';

const tracer = trace.getTracer('personal-service');

export type PersonalStateSnapshot = {
  energy: number;
  habit: {
    name: string;
    doneToday: boolean;
  };
  focusScore: number;
};

export type HabitSummary = {
  id: string;
  name: string;
  isActive: boolean;
};

function normalizeDateKey(date?: string) {
  if (date) {
    const parsed = new Date(date);
    if (!Number.isNaN(parsed.getTime())) {
      return formatDate(parsed);
    }
  }
  return formatDate(new Date());
}

export async function recordDailyCheckIn(input: {
  energy: number;
  focusScore: number;
  note?: string;
  date?: string;
}) {
  return tracer.startActiveSpan('personal.checkin.record', async (span) => {
    try {
      const dateKey = normalizeDateKey(input.date);
      const payload = {
        dateKey,
        energy: input.energy,
        focusScore: input.focusScore,
        note: input.note
      };
      const checkIn = await DailyCheckInModel.findOneAndUpdate(
        { dateKey },
        payload,
        { upsert: true, new: true }
      ).lean();

      span.setAttribute('dateKey', dateKey);
      return checkIn;
    } finally {
      span.end();
    }
  });
}

export async function createHabit(name: string) {
  return tracer.startActiveSpan('personal.habit.create', async (span) => {
    try {
      const habit = await HabitModel.create({ name, isActive: true });
      span.setAttribute('habitId', habit._id.toString());
      return habit;
    } finally {
      span.end();
    }
  });
}

export async function listHabits(): Promise<HabitSummary[]> {
  const habits = await HabitModel.find().sort({ createdAt: 1 }).lean();
  return habits.map((habit) => ({
    id: habit._id.toString(),
    name: habit.name,
    isActive: habit.isActive
  }));
}

export async function logHabit(input: { habitId: string; done: boolean; date?: string }) {
  return tracer.startActiveSpan('personal.habit.log', async (span) => {
    try {
      const habitObjectId = new Types.ObjectId(input.habitId);
      const dateKey = normalizeDateKey(input.date);
      const log = await HabitLogModel.findOneAndUpdate(
        { habitId: habitObjectId, dateKey },
        { habitId: habitObjectId, dateKey, done: input.done },
        { upsert: true, new: true }
      ).lean();

      span.setAttribute('habitId', input.habitId);
      span.setAttribute('dateKey', dateKey);
      return log;
    } finally {
      span.end();
    }
  });
}

export async function getPersonalStateSnapshot(): Promise<PersonalStateSnapshot> {
  return tracer.startActiveSpan('personal.state.snapshot', async (span) => {
    try {
      const todayKey = formatDate(new Date());
      const [todayCheckIn, latestCheckIn, activeHabit] = await Promise.all([
        DailyCheckInModel.findOne({ dateKey: todayKey }).lean(),
        DailyCheckInModel.findOne().sort({ dateKey: -1 }).lean(),
        HabitModel.findOne({ isActive: true }).sort({ createdAt: 1 }).lean()
      ]);

      const checkIn = todayCheckIn ?? latestCheckIn;
      const habitName = activeHabit?.name ?? 'N/A';
      const habitLog =
        activeHabit
          ? await HabitLogModel.findOne({
              habitId: activeHabit._id,
              dateKey: todayKey
            }).lean()
          : null;

      return {
        energy: checkIn?.energy ?? 0,
        focusScore: checkIn?.focusScore ?? 0,
        habit: {
          name: habitName,
          doneToday: habitLog?.done ?? false
        }
      };
    } finally {
      span.end();
    }
  });
}
