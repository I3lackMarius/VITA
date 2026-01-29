import mongoose, { Document, Schema } from 'mongoose';

export interface SystemInsightRecord extends Document {
  windowDays: number;
  generatedAt: Date;
  usage: {
    topSections: string[];
    actionsCount: Record<string, number>;
  };
  performance: {
    homepageP95Ms: number | null;
    slowOperations: string[];
  };
  errorStats: {
    count: number;
    byDomain: Record<string, number>;
  };
}

const SystemInsightRecordSchema = new Schema<SystemInsightRecord>({
  windowDays: { type: Number, required: true },
  generatedAt: { type: Date, required: true, index: true },
  usage: {
    topSections: { type: [String], default: [] },
    actionsCount: { type: Map, of: Number, default: {} }
  },
  performance: {
    homepageP95Ms: { type: Number, default: null },
    slowOperations: { type: [String], default: [] }
  },
  errorStats: {
    count: { type: Number, default: 0 },
    byDomain: { type: Map, of: Number, default: {} }
  }
});

SystemInsightRecordSchema.index({ generatedAt: -1 });

export const SystemInsightRecordModel = mongoose.model<SystemInsightRecord>(
  'SystemInsightRecord',
  SystemInsightRecordSchema
);
