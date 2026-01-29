import express, { NextFunction, Request, Response } from 'express';
import mongoose from 'mongoose';
import dotenv from 'dotenv';
import { kpiJobRunner } from './kpi/jobRunner';
import dashboardRouter from './dashboard/dashboardRoutes';
import { systemJobRunner } from './system/systemJobRunner';
import personalRouter from './personal/personalRoutes';
import financeRouter from './finance/financeRoutes';
import taskRouter from './tasks/taskRoutes';
import goalRouter from './goals/goalRoutes';
import { sendError, sendSuccess } from './utils/apiResponse';
import { requireApiKey } from './middleware/auth';
import alertRouter from './system/alertRoutes';
// Import telemetry setup from packages. During development ts-node will
// transpile the TypeScript source on the fly.
import { startTelemetry } from '../../../packages/telemetry/src/index';

// Load environment variables from .env file when present
dotenv.config();

async function bootstrap() {
  // Initialise telemetry early
  await startTelemetry();

  const app = express();
  app.use(express.json());

  // Connect to MongoDB
  const mongoUrl = process.env.MONGO_URL || 'mongodb://localhost:27017/vita';
  await mongoose.connect(mongoUrl);
  console.log(`[backend] Connected to Mongo at ${mongoUrl}`);

  // Register simple health endpoint
  app.get('/health', (_req, res) => {
    sendSuccess(res, { status: 'ok' });
  });

  app.use('/api/v1', requireApiKey);
  app.use('/api/v1/dashboard', dashboardRouter);
  app.use('/api/v1/personal', personalRouter);
  app.use('/api/v1/finance', financeRouter);
  app.use('/api/v1/tasks', taskRouter);
  app.use('/api/v1/goals', goalRouter);
  app.use('/api/v1/alerts', alertRouter);

  // Start KPI scheduled jobs
  kpiJobRunner.startScheduledJobs();
  systemJobRunner.startScheduledJobs();

  app.use((_req, res) => {
    sendError(res, 404, 'Not Found');
  });

  app.use((err: unknown, _req: Request, res: Response, _next: NextFunction) => {
    console.error('[backend] Unhandled error', err);
    sendError(res, 500, 'Internal Server Error');
  });

  const port = parseInt(process.env.PORT || '3001', 10);
  app.listen(port, () => {
    console.log(`[backend] API server listening on port ${port}`);
  });
}

bootstrap().catch((err) => {
  console.error('[backend] Failed to start application', err);
});
