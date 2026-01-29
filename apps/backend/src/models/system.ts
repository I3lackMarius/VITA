import mongoose, { Document, Schema } from 'mongoose';

/**
 * SystemInsight documents store aggregated telemetry metrics and traces
 * information extracted periodically from OpenTelemetry exporters. They are
 * read by the dashboard without performing heavy computations on request.
 */
export interface SystemInsight extends Document {
  metricKey: string;
  value: number;
  capturedAt: Date;
}

const SystemInsightSchema = new Schema<SystemInsight>({
  metricKey: { type: String, required: true },
  value: { type: Number, required: true },
  capturedAt: { type: Date, default: Date.now }
});

export const SystemInsightModel = mongoose.model<SystemInsight>('SystemInsight', SystemInsightSchema);