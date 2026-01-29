import { Router } from 'express';
import { asyncHandler } from '../utils/asyncHandler';
import { GoalModel } from '../models/goals';
import { eventBus } from '../eventBus';

const router = Router();

router.post(
  '/',
  asyncHandler(async (req, res) => {
    const { name, targetValue, currentValue, category } = req.body ?? {};
    if (typeof name !== 'string' || name.trim().length === 0) {
      return res.status(400).json({ error: 'name is required' });
    }
    if (!Number.isFinite(targetValue)) {
      return res.status(400).json({ error: 'targetValue is required' });
    }
    if (typeof category !== 'string' || category.trim().length === 0) {
      return res.status(400).json({ error: 'category is required' });
    }

    const goal = await GoalModel.create({
      name: name.trim(),
      targetValue: Number(targetValue),
      currentValue: Number.isFinite(currentValue) ? Number(currentValue) : 0,
      category: category.trim()
    });
    eventBus.emitEvent({ type: 'goals:goalCreated', payload: goal });
    res.status(201).json(goal);
  })
);

router.get(
  '/',
  asyncHandler(async (_req, res) => {
    const goals = await GoalModel.find().sort({ createdAt: -1 }).lean();
    res.json({ goals });
  })
);

router.patch(
  '/:id',
  asyncHandler(async (req, res) => {
    const { id } = req.params;
    const { currentValue } = req.body ?? {};
    if (!Number.isFinite(currentValue)) {
      return res.status(400).json({ error: 'currentValue is required' });
    }
    const goal = await GoalModel.findByIdAndUpdate(
      id,
      { currentValue: Number(currentValue) },
      { new: true }
    );
    if (!goal) {
      return res.status(404).send();
    }
    eventBus.emitEvent({ type: 'goals:goalUpdated', payload: goal });
    res.json(goal);
  })
);

export default router;
