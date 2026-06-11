import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { Alert, AlertSchema } from '../alerts/schemas/alert.schema';
import { EventLog, EventLogSchema } from '../events/schemas/event-log.schema';
import {
  Telemetry,
  TelemetrySchema,
} from '../telemetry/schemas/telemetry.schema';
import { User, UserSchema } from '../users/schemas/user.schema';
import { Vehicle, VehicleSchema } from './schemas/vehicle.schema';
import { VehiclesController } from './vehicles.controller';
import { VehiclesService } from './vehicles.service';

@Module({
  imports: [
    MongooseModule.forFeature([
      { name: Vehicle.name, schema: VehicleSchema },
      { name: Telemetry.name, schema: TelemetrySchema },
      { name: Alert.name, schema: AlertSchema },
      { name: EventLog.name, schema: EventLogSchema },
      { name: User.name, schema: UserSchema },
    ]),
  ],
  controllers: [VehiclesController],
  providers: [VehiclesService],
})
export class VehiclesModule {}
