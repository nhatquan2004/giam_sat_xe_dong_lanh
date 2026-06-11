import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { HydratedDocument, Types } from 'mongoose';

export type EventLogDocument = HydratedDocument<EventLog>;

@Schema({
  timestamps: { createdAt: true, updatedAt: false },
  versionKey: false,
})
export class EventLog {
  _id: Types.ObjectId;

  @Prop({ type: Types.ObjectId, ref: 'Vehicle', required: true })
  vehicleId: Types.ObjectId;

  @Prop({ type: Types.ObjectId, ref: 'User' })
  userId?: Types.ObjectId;

  @Prop({ required: true })
  eventType: string;

  @Prop({ required: true })
  description: string;

  @Prop({ type: Object, default: {} })
  metadata: Record<string, unknown>;

  createdAt: Date;
}

export const EventLogSchema = SchemaFactory.createForClass(EventLog);
EventLogSchema.index({ vehicleId: 1, createdAt: -1 });
