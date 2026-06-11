import {
  ConflictException,
  ForbiddenException,
  Injectable,
  NotFoundException,
  OnModuleInit,
} from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import { AuthUser, UserRole } from '../common/types/auth-user.type';
import { EventsService } from '../events/events.service';
import { MonitoringGateway } from '../gateway/monitoring.gateway';
import {
  Vehicle,
  VehicleDocument,
  VehicleStatus,
} from '../vehicles/schemas/vehicle.schema';
import {
  MonitoringSession,
  MonitoringSessionDocument,
  MonitoringSessionStatus,
} from './schemas/monitoring-session.schema';

@Injectable()
export class MonitoringService implements OnModuleInit {
  constructor(
    @InjectModel(MonitoringSession.name)
    private readonly sessionModel: Model<MonitoringSessionDocument>,
    @InjectModel(Vehicle.name)
    private readonly vehicleModel: Model<VehicleDocument>,
    private readonly eventsService: EventsService,
    private readonly gateway: MonitoringGateway,
  ) {}

  async onModuleInit(): Promise<void> {
    await this.vehicleModel.updateMany(
      { status: 'ALERT' },
      {
        $set: { status: VehicleStatus.INACTIVE },
        $unset: { activeSessionId: 1 },
      },
    );
  }

  async start(vehicleId: string, user: AuthUser): Promise<MonitoringSession> {
    const vehicle = await this.getVehicleForUser(vehicleId, user);
    if (vehicle.status === VehicleStatus.ACTIVE || vehicle.activeSessionId) {
      throw new ConflictException('Vehicle monitoring is already active');
    }

    const existing = await this.sessionModel.findOne({
      vehicleId: vehicle._id,
      status: MonitoringSessionStatus.ACTIVE,
    });
    if (existing) {
      throw new ConflictException('Vehicle already has an active session');
    }

    const now = new Date();
    const session = await this.sessionModel.create({
      vehicleId: vehicle._id,
      driverId: new Types.ObjectId(user.userId),
      startedAt: now,
      status: MonitoringSessionStatus.ACTIVE,
    });

    vehicle.status = VehicleStatus.ACTIVE;
    vehicle.activeSessionId = session._id;
    await vehicle.save();

    await this.eventsService.create({
      vehicleId: vehicle._id,
      userId: user.userId,
      eventType: 'MONITORING_STARTED',
      description: 'Driver started vehicle monitoring',
      metadata: { sessionId: session._id.toString(), startedAt: now },
    });
    this.gateway.emitVehicleStatus({
      vehicleId,
      status: VehicleStatus.ACTIVE,
    });
    this.gateway.emitMonitoringActivity({
      vehicleId,
      vehicleCode: vehicle.vehicleCode,
      driverName: vehicle.driverName ?? user.email,
      action: 'STARTED',
      timestamp: now.toISOString(),
    });

    return session.toObject();
  }

  async stop(vehicleId: string, user: AuthUser): Promise<MonitoringSession> {
    const vehicle = await this.getVehicleForUser(vehicleId, user);
    const session = await this.sessionModel.findOne({
      vehicleId: vehicle._id,
      status: MonitoringSessionStatus.ACTIVE,
    });
    if (!session) {
      throw new ConflictException('Vehicle monitoring is not active');
    }

    const now = new Date();
    session.status = MonitoringSessionStatus.COMPLETED;
    session.endedAt = now;
    await session.save();

    vehicle.status = VehicleStatus.INACTIVE;
    vehicle.activeSessionId = undefined;
    await vehicle.save();

    await this.eventsService.create({
      vehicleId: vehicle._id,
      userId: user.userId,
      eventType: 'MONITORING_STOPPED',
      description: 'Driver stopped vehicle monitoring',
      metadata: {
        sessionId: session._id.toString(),
        startedAt: session.startedAt,
        endedAt: now,
      },
    });
    this.gateway.emitVehicleStatus({
      vehicleId,
      status: VehicleStatus.INACTIVE,
    });
    this.gateway.emitMonitoringActivity({
      vehicleId,
      vehicleCode: vehicle.vehicleCode,
      driverName: vehicle.driverName ?? user.email,
      action: 'STOPPED',
      timestamp: now.toISOString(),
    });

    return session.toObject();
  }

  async current(
    vehicleId: string,
    user: AuthUser,
  ): Promise<MonitoringSession | null> {
    const vehicle = await this.getVehicleForUser(vehicleId, user);
    return this.sessionModel
      .findOne({
        vehicleId: vehicle._id,
        status: MonitoringSessionStatus.ACTIVE,
      })
      .lean();
  }

  async history(
    vehicleId: string,
    user: AuthUser,
  ): Promise<MonitoringSession[]> {
    const vehicle = await this.getVehicleForUser(vehicleId, user);
    return this.sessionModel
      .find({ vehicleId: vehicle._id })
      .sort({ startedAt: -1 })
      .lean();
  }

  private async getVehicleForUser(
    vehicleId: string,
    user: AuthUser,
  ): Promise<VehicleDocument> {
    const vehicle = await this.vehicleModel.findById(vehicleId);
    if (!vehicle) {
      throw new NotFoundException('Vehicle not found');
    }
    if (
      user.role !== UserRole.ADMIN &&
      user.assignedVehicleId?.toString() !== vehicleId
    ) {
      throw new ForbiddenException('You cannot monitor this vehicle');
    }
    return vehicle;
  }
}
