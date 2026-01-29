import { Router } from 'express';
import { asyncHandler } from '../utils/asyncHandler';
import { sendError, sendSuccess } from '../utils/apiResponse';
import { TaskModel } from '../models/tasks';
import { eventBus } from '../eventBus';

const router = Router();

router.post(
  '/',
  asyncHandler(async (req, res) => {
    const { title, description, dueDate } = req.body ?? {};
    if (typeof title !== 'string' || title.trim().length === 0) {
      return sendError(res, 400, 'title is required');
    }
    const task = await TaskModel.create({
      title: title.trim(),
      description: typeof description === 'string' ? description : undefined,
      dueDate: typeof dueDate === 'string' ? new Date(dueDate) : undefined
    });
    eventBus.emitEvent({ type: 'tasks:taskCreated', payload: task });
    sendSuccess(res, task, 201);
  })
);

router.get(
  '/',
  asyncHandler(async (req, res) => {
    const { completed, limit } = req.query;
    const match: Record<string, unknown> = {};
    if (completed === 'true' || completed === 'false') {
      match.completed = completed === 'true';
    }
    const limitValue = typeof limit === 'string' ? Number.parseInt(limit, 10) : 50;
    const tasks = await TaskModel.find(match)
      .sort({ dueDate: 1, createdAt: -1 })
      .limit(Number.isFinite(limitValue) ? Math.min(limitValue, 200) : 50)
      .lean();
    sendSuccess(res, { tasks });
  })
);

router.patch(
  '/:id',
  asyncHandler(async (req, res) => {
    const { id } = req.params;
    const updates: Record<string, unknown> = {};
    const { title, description, dueDate, completed } = req.body ?? {};

    if (typeof title === 'string') {
      updates.title = title.trim();
    }
    if (typeof description === 'string') {
      updates.description = description;
    }
    if (typeof dueDate === 'string') {
      updates.dueDate = new Date(dueDate);
    }
    if (typeof completed === 'boolean') {
      updates.completed = completed;
    }

    const task = await TaskModel.findByIdAndUpdate(id, updates, { new: true });
    if (!task) {
      return sendError(res, 404, 'task not found');
    }
    eventBus.emitEvent({ type: 'tasks:taskUpdated', payload: task });
    sendSuccess(res, task);
  })
);

export default router;
