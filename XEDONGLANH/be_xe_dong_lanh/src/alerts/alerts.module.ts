import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { EventsModule } from '../events/events.module';
import { GatewayModule } from '../gateway/gateway.module';
import { Vehicle, VehicleSchema } from '../vehicles/schemas/vehicle.schema';
import { AlertsController } from './alerts.controller';
import { AlertsService } from './alerts.service';
import { Alert, AlertSchema } from './schemas/alert.schema';

@Module({
  imports: [
    MongooseModule.forFeature([
      { name: Alert.name, schema: AlertSchema },
      { name: Vehicle.name, schema: VehicleSchema },
    ]),
    EventsModule,
    GatewayModule,
  ],
  controllers: [AlertsController],
  providers: [AlertsService],
  exports: [AlertsService, MongooseModule],
})
export class AlertsModule {}
