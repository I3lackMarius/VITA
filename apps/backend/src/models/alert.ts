import mongoose, { Document, Schema } from 'mongoose';
import { AlertCode } from '../../../../packages/shared/src/index';

export type AlertSeverity = 'low' | 'medium' | 'high';
export type AlertStatus = 'active' | 'resolved';

export interface Alert extends Document {
  code: AlertCode;
  domain: string;
  message: string;
  severity: AlertSeverity;
  status: AlertStatus;
  resolvedAt?: Date | null;
  lastSeenAt?: Date | null;
  metadata?: Record<string, unknown>;
  createdAt: Date;
  updatedAt: Date;
}

const AlertSchema = new Schema<Alert>(
  {
    code: { type: String, required: true, index: true },
    domain: { type: String, required: true },
    message: { type: String, required: true },
    severity: { type: String, enum: ['low', 'medium', 'high'], required: true },
    status: { type: String, enum: ['active', 'resolved'], required: true, index: true },
    resolvedAt: { type: Date, default: null },
    lastSeenAt: { type: Date, default: null },
    metadata: { type: Schema.Types.Mixed }
  },
  { timestamps: true }
);

AlertSchema.index({ code: 1, status: 1 });

export const AlertModel = mongoose.model<Alert>('Alert', AlertSchema);
