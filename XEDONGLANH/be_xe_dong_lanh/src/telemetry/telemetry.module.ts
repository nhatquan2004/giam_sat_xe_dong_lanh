import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { AlertsModule } from '../alerts/alerts.module';
import { ApiKeyGuard } from '../common/guards/api-key.guard';
import { GatewayModule } from '../gateway/gateway.module';
import { Vehicle, VehicleSchema } from '../vehicles/schemas/vehicle.schema';
import { Telemetry, TelemetrySchema } from './schemas/telemetry.schema';
import { TelemetryController } from './telemetry.controller';
import { TelemetryService } from './telemetry.service';

@Module({
  imports: [
    MongooseModule.forFeature([
      { name: Telemetry.name, schema: TelemetrySchema },
      { name: Vehicle.name, schema: VehicleSchema },
    ]),
    AlertsModule,
    GatewayModule,
  ],
  controllers: [TelemetryController],
  providers: [TelemetryService, ApiKeyGuard],
  exports: [MongooseModule],
})
export class TelemetryModule {}
