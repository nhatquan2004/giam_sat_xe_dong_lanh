import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { HydratedDocument, Types } from 'mongoose';

export type TelemetryDocument = HydratedDocument<Telemetry>;

export enum EngineStatus {
  ON = 'on',
  OFF = 'off',
}

@Schema({ timestamps: false, versionKey: false })
export class Telemetry {
  _id: Types.ObjectId;

  @Prop({ type: Types.ObjectId, ref: 'Vehicle', required: true })
  vehicleId: Types.ObjectId;

  @Prop({ type: Types.ObjectId, ref: 'MonitoringSession' })
  sessionId?: Types.ObjectId;

  @Prop({ required: true })
  timestamp: Date;

  @Prop({ required: true })
  temperature: number;

  @Prop({ required: true })
  vibration: number;

  @Prop({ default: 0 })
  vibrationPeak: number;

  @Prop({ default: 0 })
  vibrationDelta: number;

  @Prop({ default: 0 })
  rollDeg: number;

  @Prop({ default: 0 })
  pitchDeg: number;

  @Prop({ default: false })
  shockDetected: boolean;

  @Prop({ default: false })
  rolloverDetected: boolean;

  @Prop({ required: true })
  lat: number;

  @Prop({ required: true })
  lng: number;

  @Prop({ required: true })
  speed: number;

  @Prop({ required: true, enum: EngineStatus })
  engineStatus: EngineStatus;
}

export const TelemetrySchema = SchemaFactory.createForClass(Telemetry);
TelemetrySchema.index({ vehicleId: 1, timestamp: -1 });
TelemetrySchema.index({ sessionId: 1, timestamp: 1 });
