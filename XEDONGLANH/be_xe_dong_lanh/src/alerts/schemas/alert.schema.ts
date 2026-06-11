import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { HydratedDocument, Types } from 'mongoose';

export type AlertDocument = HydratedDocument<Alert>;

export enum AlertType {
  TEMP_WARNING = 'TEMP_WARNING',
  TEMP_CRITICAL = 'TEMP_CRITICAL',
  VIBRATION_WARNING = 'VIBRATION_WARNING',
  VIBRATION_CRITICAL = 'VIBRATION_CRITICAL',
  SHOCK = 'SHOCK',
  ROLLOVER = 'ROLLOVER',
  CONNECTION_LOST = 'CONNECTION_LOST',
}

@Schema({ timestamps: true, versionKey: false })
export class Alert {
  _id: Types.ObjectId;

  @Prop({ type: Types.ObjectId, ref: 'Vehicle', required: true })
  vehicleId: Types.ObjectId;

  @Prop({ type: Types.ObjectId, ref: 'MonitoringSession' })
  sessionId?: Types.ObjectId;

  @Prop({ required: true, enum: AlertType })
  type: AlertType;

  @Prop({ required: true })
  message: string;

  @Prop({ required: true })
  value: number;

  @Prop({ required: true })
  threshold: number;

  @Prop({ required: true, default: false })
  isAcknowledged: boolean;

  @Prop({ type: Types.ObjectId, ref: 'User' })
  acknowledgedBy?: Types.ObjectId;

  createdAt: Date;
  updatedAt: Date;
}

export const AlertSchema = SchemaFactory.createForClass(Alert);
AlertSchema.index({ vehicleId: 1, isAcknowledged: 1 });
AlertSchema.index({ sessionId: 1, createdAt: 1 });
