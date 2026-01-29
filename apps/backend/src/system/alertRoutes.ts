import { Router } from 'express';
import { asyncHandler } from '../utils/asyncHandler';
import { sendError, sendSuccess } from '../utils/apiResponse';
import { AlertModel } from '../models/alert';

const router = Router();

router.get(
  '/',
  asyncHandler(async (req, res) => {
    const { status, limit, page } = req.query;
    const match: Record<string, unknown> = {};
    if (status === 'active' || status === 'resolved') {
      match.status = status;
    }
    const limitValue = typeof limit === 'string' ? Number.parseInt(limit, 10) : 50;
    const pageValue = typeof page === 'string' ? Number.parseInt(page, 10) : 1;
    const safeLimit = Number.isFinite(limitValue) ? Math.min(Math.max(limitValue, 1), 200) : 50;
    const safePage = Number.isFinite(pageValue) ? Math.max(pageValue, 1) : 1;
    const skip = (safePage - 1) * safeLimit;
    const [alerts, total] = await Promise.all([
      AlertModel.find(match)
        .sort({ updatedAt: -1 })
        .skip(skip)
        .limit(safeLimit)
        .lean(),
      AlertModel.countDocuments(match)
    ]);
    sendSuccess(res, {
      alerts,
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
  '/:id/resolve',
  asyncHandler(async (req, res) => {
    const { id } = req.params;
    const alert = await AlertModel.findByIdAndUpdate(
      id,
      { status: 'resolved', resolvedAt: new Date() },
      { new: true }
    );
    if (!alert) {
      return sendError(res, 404, 'alert not found');
    }
    sendSuccess(res, alert);
  })
);

export default router;
