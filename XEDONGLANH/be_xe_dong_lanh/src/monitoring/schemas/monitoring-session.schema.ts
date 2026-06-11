import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { HydratedDocument, Types } from 'mongoose';

export type MonitoringSessionDocument = HydratedDocument<MonitoringSession>;

export enum MonitoringSessionStatus {
  ACTIVE = 'ACTIVE',
  COMPLETED = 'COMPLETED',
}

@Schema({ timestamps: true, versionKey: false })
export class MonitoringSession {
  _id: Types.ObjectId;

  @Prop({ type: Types.ObjectId, ref: 'Vehicle', required: true, index: true })
  vehicleId: Types.ObjectId;

  @Prop({ type: Types.ObjectId, ref: 'User', required: true, index: true })
  driverId: Types.ObjectId;

  @Prop({ required: true })
  startedAt: Date;

  @Prop()
  endedAt?: Date;

  @Prop({
    required: true,
    enum: MonitoringSessionStatus,
    default: MonitoringSessionStatus.ACTIVE,
  })
  status: MonitoringSessionStatus;

  createdAt: Date;
  updatedAt: Date;
}

export const MonitoringSessionSchema =
  SchemaFactory.createForClass(MonitoringSession);

MonitoringSessionSchema.index({ vehicleId: 1, startedAt: -1 });
MonitoringSessionSchema.index(
  { vehicleId: 1, status: 1 },
  {
    unique: true,
    partialFilterExpression: { status: MonitoringSessionStatus.ACTIVE },
  },
);
