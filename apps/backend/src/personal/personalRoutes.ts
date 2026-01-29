import { Router } from 'express';
import { asyncHandler } from '../utils/asyncHandler';
import { sendError, sendSuccess } from '../utils/apiResponse';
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
    sendSuccess(res, payload);
  })
);

router.post(
  '/checkins',
  asyncHandler(async (req, res) => {
    const { energy, focusScore, note, date } = req.body ?? {};
    if (!Number.isFinite(energy) || !Number.isFinite(focusScore)) {
      return sendError(res, 400, 'energy and focusScore are required numbers');
    }
    const payload = await recordDailyCheckIn({
      energy: Number(energy),
      focusScore: Number(focusScore),
      note: typeof note === 'string' ? note : undefined,
      date: typeof date === 'string' ? date : undefined
    });
    sendSuccess(res, payload, 201);
  })
);

router.get(
  '/habits',
  asyncHandler(async (_req, res) => {
    const habits = await listHabits();
    sendSuccess(res, { habits });
  })
);

router.post(
  '/habits',
  asyncHandler(async (req, res) => {
    const { name } = req.body ?? {};
    if (typeof name !== 'string' || name.trim().length === 0) {
      return sendError(res, 400, 'name is required');
    }
    const habit = await createHabit(name.trim());
    sendSuccess(
      res,
      { id: habit._id.toString(), name: habit.name, isActive: habit.isActive },
      201
    );
  })
);

router.post(
  '/habits/:id/logs',
  asyncHandler(async (req, res) => {
    const { id } = req.params;
    const { done, date } = req.body ?? {};
    if (typeof done !== 'boolean') {
      return sendError(res, 400, 'done must be boolean');
    }
    const log = await logHabit({
      habitId: id,
      done,
      date: typeof date === 'string' ? date : undefined
    });
    sendSuccess(res, log, 201);
  })
);

export default router;
