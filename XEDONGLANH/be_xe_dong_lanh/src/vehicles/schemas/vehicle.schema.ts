import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { HydratedDocument, Types } from 'mongoose';

export type VehicleDocument = HydratedDocument<Vehicle>;

export enum VehicleStatus {
  ACTIVE = 'ACTIVE',
  INACTIVE = 'INACTIVE',
}

@Schema({ timestamps: true, versionKey: false })
export class Vehicle {
  _id: Types.ObjectId;

  @Prop({ required: true, unique: true, uppercase: true, trim: true })
  vehicleCode: string;

  @Prop({ required: true, trim: true })
  licensePlate: string;

  @Prop({ trim: true })
  driverName?: string;

  @Prop({ type: Types.ObjectId, ref: 'User' })
  assignedDriverId?: Types.ObjectId;

  @Prop()
  currentTemp?: number;

  @Prop()
  currentLat?: number;

  @Prop()
  currentLng?: number;

  @Prop()
  lastSeen?: Date;

  @Prop({ type: Types.ObjectId, ref: 'MonitoringSession' })
  activeSessionId?: Types.ObjectId;

  @Prop({ required: true, default: -18 })
  temperatureSafeThreshold: number;

  @Prop({ required: true, default: -5 })
  temperatureWarningThreshold: number;

  @Prop({ required: true, default: 0 })
  temperatureCriticalThreshold: number;

  @Prop({
    required: true,
    enum: VehicleStatus,
    default: VehicleStatus.INACTIVE,
  })
  status: VehicleStatus;

  createdAt: Date;
  updatedAt: Date;
}

export const VehicleSchema = SchemaFactory.createForClass(Vehicle);
