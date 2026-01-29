import { Router } from 'express';
import { asyncHandler } from '../utils/asyncHandler';
import { sendError, sendSuccess } from '../utils/apiResponse';
import { GoalModel } from '../models/goals';
import { eventBus } from '../eventBus';

const router = Router();

router.post(
  '/',
  asyncHandler(async (req, res) => {
    const { name, targetValue, currentValue, category } = req.body ?? {};
    if (typeof name !== 'string' || name.trim().length === 0) {
      return sendError(res, 400, 'name is required');
    }
    if (!Number.isFinite(targetValue)) {
      return sendError(res, 400, 'targetValue is required');
    }
    if (typeof category !== 'string' || category.trim().length === 0) {
      return sendError(res, 400, 'category is required');
    }

    const goal = await GoalModel.create({
      name: name.trim(),
      targetValue: Number(targetValue),
      currentValue: Number.isFinite(currentValue) ? Number(currentValue) : 0,
      category: category.trim()
    });
    eventBus.emitEvent({ type: 'goals:goalCreated', payload: goal });
    sendSuccess(res, goal, 201);
  })
);

router.get(
  '/',
  asyncHandler(async (_req, res) => {
    const goals = await GoalModel.find().sort({ createdAt: -1 }).lean();
    sendSuccess(res, { goals });
  })
);

router.patch(
  '/:id',
  asyncHandler(async (req, res) => {
    const { id } = req.params;
    const { currentValue } = req.body ?? {};
    if (!Number.isFinite(currentValue)) {
      return sendError(res, 400, 'currentValue is required');
    }
    const goal = await GoalModel.findByIdAndUpdate(
      id,
      { currentValue: Number(currentValue) },
      { new: true }
    );
    if (!goal) {
      return sendError(res, 404, 'goal not found');
    }
    eventBus.emitEvent({ type: 'goals:goalUpdated', payload: goal });
    sendSuccess(res, goal);
  })
);

export default router;
