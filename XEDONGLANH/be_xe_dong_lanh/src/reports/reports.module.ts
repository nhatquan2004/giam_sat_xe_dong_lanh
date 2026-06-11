import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { Alert, AlertSchema } from '../alerts/schemas/alert.schema';
import {
  MonitoringSession,
  MonitoringSessionSchema,
} from '../monitoring/schemas/monitoring-session.schema';
import {
  Telemetry,
  TelemetrySchema,
} from '../telemetry/schemas/telemetry.schema';
import { User, UserSchema } from '../users/schemas/user.schema';
import { Vehicle, VehicleSchema } from '../vehicles/schemas/vehicle.schema';
import { ReportsController } from './reports.controller';
import { ReportsService } from './reports.service';

@Module({
  imports: [
    MongooseModule.forFeature([
      { name: MonitoringSession.name, schema: MonitoringSessionSchema },
      { name: Telemetry.name, schema: TelemetrySchema },
      { name: Alert.name, schema: AlertSchema },
      { name: Vehicle.name, schema: VehicleSchema },
      { name: User.name, schema: UserSchema },
    ]),
  ],
  controllers: [ReportsController],
  providers: [ReportsService],
})
export class ReportsModule {}
