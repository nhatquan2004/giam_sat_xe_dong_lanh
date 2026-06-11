import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import { Alert, AlertDocument } from '../alerts/schemas/alert.schema';
import { AuthUser, UserRole } from '../common/types/auth-user.type';
import { EventLog, EventLogDocument } from '../events/schemas/event-log.schema';
import {
  Telemetry,
  TelemetryDocument,
} from '../telemetry/schemas/telemetry.schema';
import { User, UserDocument } from '../users/schemas/user.schema';
import { CreateVehicleDto } from './dto/create-vehicle.dto';
import { TelemetryQueryDto } from './dto/telemetry-query.dto';
import { UpdateVehicleDto } from './dto/update-vehicle.dto';
import { Vehicle, VehicleDocument } from './schemas/vehicle.schema';

@Injectable()
export class VehiclesService {
  private validateTemperatureThresholds(input: {
    temperatureSafeThreshold?: number;
    temperatureWarningThreshold?: number;
    temperatureCriticalThreshold?: number;
  }): void {
    const {
      temperatureSafeThreshold,
      temperatureWarningThreshold,
      temperatureCriticalThreshold,
    } = input;

    if (
      temperatureSafeThreshold === undefined ||
      temperatureWarningThreshold === undefined ||
      temperatureCriticalThreshold === undefined
    ) {
      return;
    }

    if (temperatureSafeThreshold >= temperatureWarningThreshold) {
      throw new BadRequestException(
        'Temperature warning threshold must be greater than safe threshold',
      );
    }
    if (temperatureWarningThreshold >= temperatureCriticalThreshold) {
      throw new BadRequestException(
        'Temperature critical threshold must be greater than warning threshold',
      );
    }
  }

  constructor(
    @InjectModel(Vehicle.name)
    private readonly vehicleModel: Model<VehicleDocument>,
    @InjectModel(Telemetry.name)
    private readonly telemetryModel: Model<TelemetryDocument>,
    @InjectModel(Alert.name) private readonly alertModel: Model<AlertDocument>,
    @InjectModel(EventLog.name)
    private readonly eventModel: Model<EventLogDocument>,
    @InjectModel(User.name) private readonly userModel: Model<UserDocument>,
  ) {}

  findAll(user: AuthUser): Promise<Vehicle[]> {
    const filter =
      user.role === UserRole.ADMIN
        ? {}
        : { _id: user.assignedVehicleId ?? new Types.ObjectId() };
    return this.vehicleModel.find(filter).sort({ vehicleCode: 1 }).lean();
  }

  async create(dto: CreateVehicleDto, user: AuthUser): Promise<Vehicle> {
    this.validateTemperatureThresholds(dto);
    if (
      await this.vehicleModel.exists({
        vehicleCode: dto.vehicleCode.toUpperCase(),
      })
    ) {
      throw new ConflictException('Vehicle code already exists');
    }
    const vehicle = await this.vehicleModel.create({
      ...dto,
      vehicleCode: dto.vehicleCode.toUpperCase(),
    });
    await this.createEvent(
      vehicle._id,
      user.userId,
      'VEHICLE_CREATED',
      'Vehicle created',
    );
    return vehicle;
  }

  async findOne(id: string, user: AuthUser): Promise<Vehicle> {
    this.ensureAccess(id, user);
    const vehicle = await this.vehicleModel.findById(id).lean();
    if (!vehicle) {
      throw new NotFoundException('Vehicle not found');
    }
    return vehicle;
  }

  async update(
    id: string,
    dto: UpdateVehicleDto,
    user: AuthUser,
  ): Promise<Vehicle> {
    const existingVehicle = await this.vehicleModel.findById(id).lean();
    if (!existingVehicle) {
      throw new NotFoundException('Vehicle not found');
    }
    this.validateTemperatureThresholds({
      temperatureSafeThreshold:
        dto.temperatureSafeThreshold ?? existingVehicle.temperatureSafeThreshold,
      temperatureWarningThreshold:
        dto.temperatureWarningThreshold ??
        existingVehicle.temperatureWarningThreshold,
      temperatureCriticalThreshold:
        dto.temperatureCriticalThreshold ??
        existingVehicle.temperatureCriticalThreshold,
    });
    if (dto.vehicleCode) {
      const duplicate = await this.vehicleModel.exists({
        vehicleCode: dto.vehicleCode.toUpperCase(),
        _id: { $ne: id },
      });
      if (duplicate) {
        throw new ConflictException('Vehicle code already exists');
      }
    }
    const vehicle = await this.vehicleModel
      .findByIdAndUpdate(
        id,
        {
          ...dto,
          ...(dto.vehicleCode && {
            vehicleCode: dto.vehicleCode.toUpperCase(),
          }),
        },
        { new: true, runValidators: true },
      )
      .lean();
    if (!vehicle) {
      throw new NotFoundException('Vehicle not found');
    }
    await this.createEvent(
      new Types.ObjectId(id),
      user.userId,
      'VEHICLE_UPDATED',
      'Vehicle information updated',
      { ...dto },
    );
    return vehicle;
  }

  async remove(id: string, user: AuthUser): Promise<{ deleted: true }> {
    const vehicle = await this.vehicleModel.findById(id);
    if (!vehicle) {
      throw new NotFoundException('Vehicle not found');
    }
    await this.createEvent(
      vehicle._id,
      user.userId,
      'VEHICLE_DELETED',
      'Vehicle deleted',
    );
    await this.userModel.updateMany(
      { assignedVehicleId: vehicle._id },
      { $unset: { assignedVehicleId: 1 } },
    );
    await vehicle.deleteOne();
    return { deleted: true };
  }

  async telemetry(
    id: string,
    query: TelemetryQueryDto,
    user: AuthUser,
  ): Promise<Telemetry[]> {
    const vehicle = await this.findOne(id, user);
    const timestamp: { $gte?: Date; $lte?: Date } = {};
    if (query.from) timestamp.$gte = new Date(query.from);
    if (query.to) timestamp.$lte = new Date(query.to);
    const filter = {
      vehicleId: new Types.ObjectId(vehicle._id),
      ...(Object.keys(timestamp).length && { timestamp }),
    };
    const items = await this.telemetryModel
      .find(filter)
      .sort({ timestamp: -1 })
      .limit(query.limit)
      .lean();

    console.log(
      `[VEHICLES][TELEMETRY] vehicleCode=${vehicle.vehicleCode} vehicleId=${id} from=${query.from ?? 'none'} to=${query.to ?? 'none'} limit=${query.limit} count=${items.length}`,
    );
    if (items[0]) {
      console.log(
        `[VEHICLES][TELEMETRY] latest timestamp=${items[0].timestamp?.toISOString?.() ?? items[0].timestamp} vibrationPeak=${items[0].vibrationPeak ?? 'n/a'} rollDeg=${items[0].rollDeg ?? 'n/a'} pitchDeg=${items[0].pitchDeg ?? 'n/a'} shock=${items[0].shockDetected ?? false} rollover=${items[0].rolloverDetected ?? false}`,
      );
    }

    return items;
  }

  async alerts(id: string, user: AuthUser): Promise<Alert[]> {
    await this.findOne(id, user);
    const vehicleId = new Types.ObjectId(id);
    return this.alertModel
      .find({ vehicleId })
      .sort({ createdAt: -1 })
      .lean();
  }

  async events(id: string, user: AuthUser): Promise<EventLog[]> {
    await this.findOne(id, user);
    const vehicleId = new Types.ObjectId(id);
    return this.eventModel
      .find({ vehicleId })
      .sort({ createdAt: -1 })
      .lean();
  }

  private ensureAccess(id: string, user: AuthUser): void {
    if (
      user.role !== UserRole.ADMIN &&
      user.assignedVehicleId?.toString() !== id
    ) {
      throw new ForbiddenException('You cannot access this vehicle');
    }
  }

  private createEvent(
    vehicleId: Types.ObjectId,
    userId: string,
    eventType: string,
    description: string,
    metadata: Record<string, unknown> = {},
  ): Promise<EventLogDocument> {
    return this.eventModel.create({
      vehicleId,
      userId: new Types.ObjectId(userId),
      eventType,
      description,
      metadata,
    });
  }
}
