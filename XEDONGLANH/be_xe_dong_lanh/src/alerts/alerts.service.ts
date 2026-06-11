import {
  ForbiddenException,
  Injectable,
  Logger,
  NotFoundException,
} from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Interval } from '@nestjs/schedule';
import { Model, Types } from 'mongoose';
import { AuthUser, UserRole } from '../common/types/auth-user.type';
import { EventsService } from '../events/events.service';
import { MonitoringGateway } from '../gateway/monitoring.gateway';
import {
  Vehicle,
  VehicleDocument,
  VehicleStatus,
} from '../vehicles/schemas/vehicle.schema';
import { Alert, AlertDocument, AlertType } from './schemas/alert.schema';

interface ThresholdAlert {
  type: AlertType;
  message: string;
  value: number;
  threshold: number;
}

const TEMPERATURE_ALERT_TYPES = [
  AlertType.TEMP_WARNING,
  AlertType.TEMP_CRITICAL,
] as const;

@Injectable()
export class AlertsService {
  private readonly logger = new Logger(AlertsService.name);

  constructor(
    @InjectModel(Alert.name) private readonly alertModel: Model<AlertDocument>,
    @InjectModel(Vehicle.name)
    private readonly vehicleModel: Model<VehicleDocument>,
    private readonly eventsService: EventsService,
    private readonly gateway: MonitoringGateway,
  ) {}

  async findForUser(user: AuthUser): Promise<Alert[]> {
    const filter =
      user.role === UserRole.ADMIN
        ? {}
        : { vehicleId: user.assignedVehicleId ?? new Types.ObjectId() };
    return this.alertModel.find(filter).sort({ createdAt: -1 }).lean();
  }

  async findForVehicle(vehicleId: string, user: AuthUser): Promise<Alert[]> {
    this.ensureVehicleAccess(vehicleId, user);
    return this.alertModel
      .find({ vehicleId: new Types.ObjectId(vehicleId) })
      .sort({ createdAt: -1 })
      .lean();
  }

  async evaluateTelemetry(
    vehicleId: Types.ObjectId,
    temperature: number,
    vibration: number,
    sessionId?: Types.ObjectId,
    mpu?: {
      vibrationPeak?: number;
      vibrationDelta?: number;
      rollDeg?: number;
      pitchDeg?: number;
      shockDetected?: boolean;
      rolloverDetected?: boolean;
    },
    thresholds?: {
      safe: number;
      warning: number;
      critical: number;
    },
  ): Promise<AlertDocument[]> {
    const pending: ThresholdAlert[] = [];
    const warningThreshold = thresholds?.warning ?? -5;
    const criticalThreshold = thresholds?.critical ?? 0;
    if (temperature > criticalThreshold) {
      pending.push({
        type: AlertType.TEMP_CRITICAL,
        message: `Critical cargo temperature: ${temperature} C`,
        value: temperature,
        threshold: criticalThreshold,
      });
    } else if (temperature > warningThreshold) {
      pending.push({
        type: AlertType.TEMP_WARNING,
        message: `Cargo temperature above safe warning level: ${temperature} C`,
        value: temperature,
        threshold: warningThreshold,
      });
    }
    if (vibration > 5) {
      pending.push({
        type: AlertType.VIBRATION_CRITICAL,
        message: `Critical vibration detected: ${vibration} g`,
        value: vibration,
        threshold: 5,
      });
    } else if (vibration > 2.5) {
      pending.push({
        type: AlertType.VIBRATION_WARNING,
        message: `Excessive vibration detected: ${vibration} g`,
        value: vibration,
        threshold: 2.5,
      });
    }
    if (mpu?.shockDetected) {
      pending.push({
        type: AlertType.SHOCK,
        message: `Shock detected: peak ${mpu.vibrationPeak ?? vibration} g`,
        value: mpu.vibrationPeak ?? vibration,
        threshold: 1.5,
      });
    }
    if (mpu?.rolloverDetected) {
      pending.push({
        type: AlertType.ROLLOVER,
        message: `Rollover detected: roll ${mpu.rollDeg ?? 0}°, pitch ${mpu.pitchDeg ?? 0}°`,
        value: Math.max(mpu.rollDeg ?? 0, mpu.pitchDeg ?? 0),
        threshold: 70,
      });
    }
    return Promise.all(
      pending.map((alert) => this.createAlert(vehicleId, alert, sessionId)),
    );
  }

  async hasOpenAlerts(vehicleId: Types.ObjectId | string): Promise<boolean> {
    return !!(await this.alertModel.exists({
      vehicleId,
      isAcknowledged: false,
    }));
  }

  async acknowledge(id: string, user: AuthUser): Promise<Alert> {
    const alert = await this.alertModel.findById(id);
    if (!alert) {
      throw new NotFoundException('Alert not found');
    }
    this.ensureVehicleAccess(alert.vehicleId.toString(), user);
    alert.isAcknowledged = true;
    alert.acknowledgedBy = new Types.ObjectId(user.userId);
    await alert.save();
    await this.eventsService.create({
      vehicleId: alert.vehicleId,
      userId: user.userId,
      eventType: 'ALERT_ACKNOWLEDGED',
      description: `Alert ${alert.type} acknowledged`,
      metadata: { alertId: alert._id.toString() },
    });
    return alert;
  }

  @Interval(60_000)
  async detectLostConnections(): Promise<void> {
    const deadline = new Date(Date.now() - 5 * 60 * 1000);
    const vehicles = await this.vehicleModel.find({
      lastSeen: { $lt: deadline },
      status: VehicleStatus.ACTIVE,
    });
    for (const vehicle of vehicles) {
      const existing = await this.alertModel.exists({
        vehicleId: vehicle._id,
        type: AlertType.CONNECTION_LOST,
        isAcknowledged: false,
      });
      if (!existing) {
        const minutes = Math.floor(
          (Date.now() - vehicle.lastSeen!.getTime()) / 60_000,
        );
        await this.createAlert(
          vehicle._id,
          {
            type: AlertType.CONNECTION_LOST,
            message: `Vehicle has not sent telemetry for ${minutes} minutes`,
            value: minutes,
            threshold: 5,
          },
          vehicle.activeSessionId,
        );
      }
    }
  }

  private async createAlert(
    vehicleId: Types.ObjectId,
    input: ThresholdAlert,
    sessionId?: Types.ObjectId,
  ): Promise<AlertDocument> {
    const baseFilter = {
      vehicleId,
      isAcknowledged: false,
      ...(sessionId ? { sessionId } : { sessionId: { $exists: false } }),
    };

    if (input.type === AlertType.SHOCK) {
      this.logger.log(
        `Creating shock alert vehicle=${vehicleId.toString()} value=${input.value} threshold=${input.threshold} session=${sessionId?.toString() ?? 'none'}`,
      );
      return this.persistAlert(vehicleId, input, sessionId);
    }

    if (input.type === AlertType.ROLLOVER) {
      const existingRollover = await this.alertModel.findOne({
        ...baseFilter,
        type: AlertType.ROLLOVER,
      });
      if (existingRollover) {
        return existingRollover;
      }
      return this.persistAlert(vehicleId, input, sessionId);
    }

    if (
      input.type === AlertType.TEMP_WARNING ||
      input.type === AlertType.TEMP_CRITICAL
    ) {
      const existingTemperatureAlert = await this.alertModel
        .findOne({
          ...baseFilter,
          type: { $in: TEMPERATURE_ALERT_TYPES },
        })
        .sort({ createdAt: -1 });

      if (
        existingTemperatureAlert &&
        existingTemperatureAlert.value >= input.value &&
        existingTemperatureAlert.type === input.type
      ) {
        return existingTemperatureAlert;
      }

      if (existingTemperatureAlert) {
        existingTemperatureAlert.type = input.type;
        existingTemperatureAlert.message = input.message;
        existingTemperatureAlert.value = input.value;
        existingTemperatureAlert.threshold = input.threshold;
        existingTemperatureAlert.acknowledgedBy = undefined;
        existingTemperatureAlert.isAcknowledged = false;
        await existingTemperatureAlert.save();
        await this.eventsService.create({
          vehicleId,
          eventType: 'ALERT_UPDATED',
          description: input.message,
          metadata: {
            alertId: existingTemperatureAlert._id.toString(),
            type: input.type,
          },
        });
        this.gateway.emitAlert({
          alertId: existingTemperatureAlert._id.toString(),
          vehicleId: vehicleId.toString(),
          type: existingTemperatureAlert.type,
          message: existingTemperatureAlert.message,
          value: existingTemperatureAlert.value,
        });
        return existingTemperatureAlert;
      }

      return this.persistAlert(vehicleId, input, sessionId);
    }

    const existing = await this.alertModel.findOne({
      ...baseFilter,
      type: input.type,
    });
    if (existing) {
      return existing;
    }

    return this.persistAlert(vehicleId, input, sessionId);
  }

  private async persistAlert(
    vehicleId: Types.ObjectId,
    input: ThresholdAlert,
    sessionId?: Types.ObjectId,
  ): Promise<AlertDocument> {
    const alert = await this.alertModel.create({
      vehicleId,
      ...(sessionId && { sessionId }),
      ...input,
    });
    this.logger.log(
      `Alert persisted id=${alert._id.toString()} type=${alert.type} vehicle=${vehicleId.toString()} value=${alert.value}`,
    );
    await this.eventsService.create({
      vehicleId,
      eventType: 'ALERT_CREATED',
      description: input.message,
      metadata: { alertId: alert._id.toString(), type: input.type },
    });
    this.gateway.emitAlert({
      alertId: alert._id.toString(),
      vehicleId: vehicleId.toString(),
      type: alert.type,
      message: alert.message,
      value: alert.value,
    });
    return alert;
  }

  private ensureVehicleAccess(vehicleId: string, user: AuthUser): void {
    if (
      user.role !== UserRole.ADMIN &&
      user.assignedVehicleId?.toString() !== vehicleId
    ) {
      throw new ForbiddenException('You cannot access alerts for this vehicle');
    }
  }
}
