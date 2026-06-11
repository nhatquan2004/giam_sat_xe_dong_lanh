import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import { EventLog, EventLogDocument } from './schemas/event-log.schema';

export interface CreateEvent {
  vehicleId: Types.ObjectId | string;
  userId?: Types.ObjectId | string;
  eventType: string;
  description: string;
  metadata?: Record<string, unknown>;
}

@Injectable()
export class EventsService {
  constructor(
    @InjectModel(EventLog.name)
    private readonly eventModel: Model<EventLogDocument>,
  ) {}

  create(event: CreateEvent): Promise<EventLogDocument> {
    return this.eventModel.create(event);
  }
}
