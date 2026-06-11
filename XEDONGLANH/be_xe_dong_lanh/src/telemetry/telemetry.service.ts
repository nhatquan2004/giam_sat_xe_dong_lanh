import { Injectable, Logger, NotFoundException } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import { AlertsService } from '../alerts/alerts.service';
import { MonitoringGateway } from '../gateway/monitoring.gateway';
import { Vehicle, VehicleDocument } from '../vehicles/schemas/vehicle.schema';
import { IngestTelemetryDto } from './dto/ingest-telemetry.dto';
import { Telemetry, TelemetryDocument } from './schemas/telemetry.schema';

@Injectable()
export class TelemetryService {
  private readonly logger = new Logger(TelemetryService.name);

  constructor(
    @InjectModel(Telemetry.name)
    private readonly telemetryModel: Model<TelemetryDocument>,
    @InjectModel(Vehicle.name)
    private readonly vehicleModel: Model<VehicleDocument>,
    private readonly alertsService: AlertsService,
    private readonly gateway: MonitoringGateway,
  ) {}

  async ingest(dto: IngestTelemetryDto): Promise<Telemetry> {
    const vehicle = await this.vehicleModel.findOne({ vehicleCode: dto.vehicleCode });
    if (!vehicle) {
      throw new NotFoundException(`Vehicle not found for code ${dto.vehicleCode}`);
    }
    const vibration = dto.vibration ?? dto.vibrationPeak ?? 0;
    this.logger.log(
      `Telemetry ingest vehicle=${vehicle.vehicleCode} temp=${dto.temperature} vibration=${vibration} shock=${dto.shockDetected ?? false} rollover=${dto.rolloverDetected ?? false} timestamp=${dto.timestamp}`,
    );
    const vehicleId = new Types.ObjectId(vehicle._id);
    const telemetry = await this.telemetryModel.create({
      vehicleId,
      ...(vehicle.activeSessionId && { sessionId: vehicle.activeSessionId }),
      timestamp: new Date(dto.timestamp),
      temperature: dto.temperature,
      vibration,
      vibrationPeak: dto.vibrationPeak ?? vibration,
      vibrationDelta: dto.vibrationDelta ?? 0,
      rollDeg: dto.rollDeg ?? 0,
      pitchDeg: dto.pitchDeg ?? 0,
      shockDetected: dto.shockDetected ?? false,
      rolloverDetected: dto.rolloverDetected ?? false,
      lat: dto.gps.lat,
      lng: dto.gps.lng,
      speed: dto.gps.speed,
      engineStatus: dto.engineStatus,
    });

    await this.alertsService.evaluateTelemetry(
      vehicleId,
      dto.temperature,
      vibration,
      vehicle.activeSessionId,
      {
        vibrationPeak: dto.vibrationPeak ?? vibration,
        vibrationDelta: dto.vibrationDelta ?? 0,
        rollDeg: dto.rollDeg ?? 0,
        pitchDeg: dto.pitchDeg ?? 0,
        shockDetected: dto.shockDetected ?? false,
        rolloverDetected: dto.rolloverDetected ?? false,
      },
      {
        safe: vehicle.temperatureSafeThreshold,
        warning: vehicle.temperatureWarningThreshold,
        critical: vehicle.temperatureCriticalThreshold,
      },
    );
    vehicle.currentTemp = dto.temperature;
    vehicle.currentLat = dto.gps.lat;
    vehicle.currentLng = dto.gps.lng;
    vehicle.lastSeen = new Date(dto.timestamp);
    await vehicle.save();

    this.gateway.emitTelemetry({
      vehicleId: String(vehicle._id),
      vehicleCode: vehicle.vehicleCode,
      temperature: dto.temperature,
      lat: dto.gps.lat,
      lng: dto.gps.lng,
      vibration,
      timestamp: dto.timestamp,
    });
    return telemetry;
  }
}
