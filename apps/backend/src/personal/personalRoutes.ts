import { Router } from 'express';
import { asyncHandler } from '../utils/asyncHandler';
import {
  createHabit,
  getPersonalStateSnapshot,
  listHabits,
  logHabit,
  recordDailyCheckIn
} from './personalService';

const router = Router();

router.get(
  '/state',
  asyncHandler(async (_req, res) => {
    const payload = await getPersonalStateSnapshot();
    res.json(payload);
  })
);

router.post(
  '/checkins',
  asyncHandler(async (req, res) => {
    const { energy, focusScore, note, date } = req.body ?? {};
    if (!Number.isFinite(energy) || !Number.isFinite(focusScore)) {
      return res.status(400).json({ error: 'energy and focusScore are required numbers' });
    }
    const payload = await recordDailyCheckIn({
      energy: Number(energy),
      focusScore: Number(focusScore),
      note: typeof note === 'string' ? note : undefined,
      date: typeof date === 'string' ? date : undefined
    });
    res.status(201).json(payload);
  })
);

router.get(
  '/habits',
  asyncHandler(async (_req, res) => {
    const habits = await listHabits();
    res.json({ habits });
  })
);

router.post(
  '/habits',
  asyncHandler(async (req, res) => {
    const { name } = req.body ?? {};
    if (typeof name !== 'string' || name.trim().length === 0) {
      return res.status(400).json({ error: 'name is required' });
    }
    const habit = await createHabit(name.trim());
    res.status(201).json({ id: habit._id.toString(), name: habit.name, isActive: habit.isActive });
  })
);

router.post(
  '/habits/:id/logs',
  asyncHandler(async (req, res) => {
    const { id } = req.params;
    const { done, date } = req.body ?? {};
    if (typeof done !== 'boolean') {
      return res.status(400).json({ error: 'done must be boolean' });
    }
    const log = await logHabit({
      habitId: id,
      done,
      date: typeof date === 'string' ? date : undefined
    });
    res.status(201).json(log);
  })
);

export default router;
