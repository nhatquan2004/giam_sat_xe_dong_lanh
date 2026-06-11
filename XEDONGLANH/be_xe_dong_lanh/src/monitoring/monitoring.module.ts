import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { EventsModule } from '../events/events.module';
import { GatewayModule } from '../gateway/gateway.module';
import { Vehicle, VehicleSchema } from '../vehicles/schemas/vehicle.schema';
import { MonitoringController } from './monitoring.controller';
import { MonitoringService } from './monitoring.service';
import {
  MonitoringSession,
  MonitoringSessionSchema,
} from './schemas/monitoring-session.schema';

@Module({
  imports: [
    MongooseModule.forFeature([
      { name: MonitoringSession.name, schema: MonitoringSessionSchema },
      { name: Vehicle.name, schema: VehicleSchema },
    ]),
    EventsModule,
    GatewayModule,
  ],
  controllers: [MonitoringController],
  providers: [MonitoringService],
})
export class MonitoringModule {}
