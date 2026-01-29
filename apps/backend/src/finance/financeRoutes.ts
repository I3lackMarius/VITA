import { Router } from 'express';
import { asyncHandler } from '../utils/asyncHandler';
import { sendError, sendSuccess } from '../utils/apiResponse';
import { FinanceModel } from '../models/finance';
import { eventBus } from '../eventBus';
import { endOfMonth, startOfMonth } from '../utils/date';

const router = Router();

function parseDateInput(value: unknown) {
  if (typeof value !== 'string') {
    return null;
  }
  const parsed = new Date(value);
  return Number.isNaN(parsed.getTime()) ? null : parsed;
}

router.post(
  '/transactions',
  asyncHandler(async (req, res) => {
    const { amount, category, type, timestamp } = req.body ?? {};
    if (!Number.isFinite(amount) || typeof category !== 'string') {
      return sendError(res, 400, 'amount and category are required');
    }
    if (type !== 'income' && type !== 'expense') {
      return sendError(res, 400, 'type must be income or expense');
    }

    const ts = parseDateInput(timestamp) ?? new Date();
    const transaction = await FinanceModel.create({
      amount: Number(amount),
      category: category.trim(),
      type,
      timestamp: ts
    });

    eventBus.emitEvent({ type: 'finance:transactionCreated', payload: transaction });
    sendSuccess(res, transaction, 201);
  })
);

router.get(
  '/transactions',
  asyncHandler(async (req, res) => {
    const { type, from, to, limit, page, category, sort } = req.query;
    const match: Record<string, unknown> = {};
    if (type === 'income' || type === 'expense') {
      match.type = type;
    }
    if (typeof category === 'string' && category.trim().length > 0) {
      match.category = category.trim();
    }
    const fromDate = parseDateInput(from);
    const toDate = parseDateInput(to);
    if (fromDate || toDate) {
      match.timestamp = {
        ...(fromDate ? { $gte: fromDate } : {}),
        ...(toDate ? { $lte: toDate } : {})
      };
    }
    const limitValue = typeof limit === 'string' ? Number.parseInt(limit, 10) : 50;
    const pageValue = typeof page === 'string' ? Number.parseInt(page, 10) : 1;
    const safeLimit = Number.isFinite(limitValue) ? Math.min(Math.max(limitValue, 1), 200) : 50;
    const safePage = Number.isFinite(pageValue) ? Math.max(pageValue, 1) : 1;
    const sortDirection = sort === 'asc' ? 1 : -1;
    const skip = (safePage - 1) * safeLimit;
    const [transactions, total] = await Promise.all([
      FinanceModel.find(match)
        .sort({ timestamp: sortDirection })
        .skip(skip)
        .limit(safeLimit)
        .lean(),
      FinanceModel.countDocuments(match)
    ]);
    sendSuccess(res, {
      transactions,
      meta: {
        page: safePage,
        limit: safeLimit,
        total,
        pages: Math.ceil(total / safeLimit)
      }
    });
  })
);

router.get(
  '/summary',
  asyncHandler(async (req, res) => {
    const range = typeof req.query.range === 'string' ? req.query.range.toUpperCase() : 'MTD';
    const now = new Date();
    let rangeStart: Date | null = null;
    let rangeEnd: Date | null = null;

    if (range === 'MTD') {
      rangeStart = startOfMonth(now);
      rangeEnd = now;
    } else if (range === 'YTD') {
      rangeStart = new Date(now.getFullYear(), 0, 1);
      rangeEnd = now;
    } else if (range === 'LAST_MONTH') {
      const prevMonth = new Date(now.getFullYear(), now.getMonth() - 1, 1);
      rangeStart = startOfMonth(prevMonth);
      rangeEnd = endOfMonth(prevMonth);
    }

    const match: Record<string, unknown> = {};
    if (rangeStart && rangeEnd) {
      match.timestamp = { $gte: rangeStart, $lte: rangeEnd };
    }

    const rows = await FinanceModel.aggregate([
      { $match: match },
      { $group: { _id: '$type', total: { $sum: '$amount' } } }
    ]);

    let income = 0;
    let expense = 0;
    for (const row of rows) {
      if (row._id === 'income') {
        income = row.total ?? 0;
      } else if (row._id === 'expense') {
        expense = row.total ?? 0;
      }
    }

    sendSuccess(res, {
      range,
      income,
      expense,
      net: income - expense
    });
  })
);

export default router;
