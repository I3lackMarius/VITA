import express from 'express';
import mongoose from 'mongoose';
import dotenv from 'dotenv';
import { eventBus } from './eventBus';
import { kpiJobRunner } from './kpi/jobRunner';
import dashboardRouter from './dashboard/dashboardRoutes';
import { systemJobRunner } from './system/systemJobRunner';
import personalRouter from './personal/personalRoutes';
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
    res.json({ status: 'ok' });
  });

  app.use('/api/v1/dashboard', dashboardRouter);
  app.use('/api/v1/personal', personalRouter);

  // Example route that triggers an event when a transaction is created. In a
  // real application these routes would be organized by domain.
  app.post('/finance/transactions', async (req, res) => {
    const { amount, category, type } = req.body;
    const FinanceModel = (await import('./models/finance')).FinanceModel;
    const transaction = await FinanceModel.create({ amount, category, type });
    // Emit event to trigger KPI recalculation
    eventBus.emitEvent({ type: 'finance:transactionCreated', payload: transaction });
    res.status(201).json(transaction);
  });

  // Create a new task
  app.post('/tasks', async (req, res) => {
    const { title, description, dueDate } = req.body;
    const { TaskModel } = await import('./models/tasks');
    const task = await TaskModel.create({ title, description, dueDate });
    eventBus.emitEvent({ type: 'tasks:taskCreated', payload: task });
    res.status(201).json(task);
  });

  // Update a goal's progress
  app.patch('/goals/:id', async (req, res) => {
    const { id } = req.params;
    const { currentValue } = req.body;
    const { GoalModel } = await import('./models/goals');
    const goal = await GoalModel.findByIdAndUpdate(id, { currentValue }, { new: true });
    if (!goal) {
      return res.status(404).send();
    }
    eventBus.emitEvent({ type: 'goals:goalUpdated', payload: goal });
    res.json(goal);
  });

  // Start KPI scheduled jobs
  kpiJobRunner.startScheduledJobs();
  systemJobRunner.startScheduledJobs();

  const port = parseInt(process.env.PORT || '3001', 10);
  app.listen(port, () => {
    console.log(`[backend] API server listening on port ${port}`);
  });
}

bootstrap().catch((err) => {
  console.error('[backend] Failed to start application', err);
});
