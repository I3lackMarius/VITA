import { Router } from 'express';
import { trace } from '@opentelemetry/api';
import { asyncHandler } from '../utils/asyncHandler';
import { sendSuccess } from '../utils/apiResponse';
import {
  getDashboardStatus,
  getFinanceSnapshot,
  getGoalProgress,
  getPersonalState,
  getSystemInsights,
  getTasksFocus
} from './dashboardService';

const router = Router();
const tracer = trace.getTracer('dashboard-controller');

router.get(
  '/status',
  asyncHandler(async (_req, res) => {
    await tracer.startActiveSpan('dashboard.status', async (span) => {
      try {
        const payload = await getDashboardStatus();
        sendSuccess(res, payload);
      } finally {
        span.end();
      }
    });
  })
);

router.get(
  '/finance-snapshot',
  asyncHandler(async (req, res) => {
    const range = typeof req.query.range === 'string' ? req.query.range : 'MTD';
    await tracer.startActiveSpan('dashboard.finance_snapshot', async (span) => {
      try {
        span.setAttribute('range', range);
        const payload = await getFinanceSnapshot(range);
        sendSuccess(res, payload);
      } finally {
        span.end();
      }
    });
  })
);

router.get(
  '/tasks-focus',
  asyncHandler(async (_req, res) => {
    await tracer.startActiveSpan('dashboard.tasks_focus', async (span) => {
      try {
        const payload = await getTasksFocus();
        sendSuccess(res, payload);
      } finally {
        span.end();
      }
    });
  })
);

router.get(
  '/goal-progress',
  asyncHandler(async (_req, res) => {
    await tracer.startActiveSpan('dashboard.goal_progress', async (span) => {
      try {
        const payload = await getGoalProgress();
        sendSuccess(res, payload);
      } finally {
        span.end();
      }
    });
  })
);

router.get(
  '/personal-state',
  asyncHandler(async (_req, res) => {
    await tracer.startActiveSpan('dashboard.personal_state', async (span) => {
      try {
        const payload = await getPersonalState();
        sendSuccess(res, payload);
      } finally {
        span.end();
      }
    });
  })
);

router.get(
  '/system-insights',
  asyncHandler(async (req, res) => {
    const windowDays =
      typeof req.query.window === 'string' ? Number.parseInt(req.query.window, 10) : undefined;
    await tracer.startActiveSpan('dashboard.system_insights', async (span) => {
      try {
        if (windowDays) {
          span.setAttribute('windowDays', windowDays);
        }
        const payload = await getSystemInsights(windowDays);
        sendSuccess(res, payload);
      } finally {
        span.end();
      }
    });
  })
);

router.get(
  '/homepage',
  asyncHandler(async (req, res) => {
    const range = typeof req.query.range === 'string' ? req.query.range : 'MTD';
    const windowDays =
      typeof req.query.window === 'string' ? Number.parseInt(req.query.window, 10) : undefined;
    await tracer.startActiveSpan('dashboard.homepage', async (span) => {
      try {
        span.setAttribute('range', range);
        if (windowDays) {
          span.setAttribute('windowDays', windowDays);
        }
        const [status, finance, tasks, goals, personal, system] = await Promise.all([
          getDashboardStatus(),
          getFinanceSnapshot(range),
          getTasksFocus(),
          getGoalProgress(),
          getPersonalState(),
          getSystemInsights(windowDays)
        ]);
        sendSuccess(res, { status, finance, tasks, goals, personal, system });
      } finally {
        span.end();
      }
    });
  })
);

export default router;
