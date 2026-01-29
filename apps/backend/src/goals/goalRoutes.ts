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
  asyncHandler(async (req, res) => {
    const { category, limit, page } = req.query;
    const match: Record<string, unknown> = {};
    if (typeof category === 'string' && category.trim().length > 0) {
      match.category = category.trim();
    }
    const limitValue = typeof limit === 'string' ? Number.parseInt(limit, 10) : 50;
    const pageValue = typeof page === 'string' ? Number.parseInt(page, 10) : 1;
    const safeLimit = Number.isFinite(limitValue) ? Math.min(Math.max(limitValue, 1), 200) : 50;
    const safePage = Number.isFinite(pageValue) ? Math.max(pageValue, 1) : 1;
    const skip = (safePage - 1) * safeLimit;
    const [goals, total] = await Promise.all([
      GoalModel.find(match)
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(safeLimit)
        .lean(),
      GoalModel.countDocuments(match)
    ]);
    sendSuccess(res, {
      goals,
      meta: {
        page: safePage,
        limit: safeLimit,
        total,
        pages: Math.ceil(total / safeLimit)
      }
    });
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
