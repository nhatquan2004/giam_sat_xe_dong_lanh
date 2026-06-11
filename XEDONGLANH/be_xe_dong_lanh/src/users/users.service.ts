import {
  ConflictException,
  Injectable,
  NotFoundException,
  BadRequestException,
} from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { hash } from 'bcryptjs';
import { Model, Types } from 'mongoose';
import { UserRole } from '../common/types/auth-user.type';
import { EventsService } from '../events/events.service';
import { Vehicle, VehicleDocument } from '../vehicles/schemas/vehicle.schema';
import { AssignVehicleDto } from './dto/assign-vehicle.dto';
import { CreateUserDto } from './dto/create-user.dto';
import { ListUsersQueryDto } from './dto/list-users-query.dto';
import { UpdateUserDto } from './dto/update-user.dto';
import { User, UserDocument } from './schemas/user.schema';

@Injectable()
export class UsersService {
  constructor(
    @InjectModel(User.name) private readonly userModel: Model<UserDocument>,
    @InjectModel(Vehicle.name)
    private readonly vehicleModel: Model<VehicleDocument>,
    private readonly eventsService: EventsService,
  ) {}

  async findAll(query: ListUsersQueryDto) {
    const skip = (query.page - 1) * query.limit;
    const [items, total] = await Promise.all([
      this.userModel
        .find()
        .skip(skip)
        .limit(query.limit)
        .sort({ createdAt: -1 })
        .lean(),
      this.userModel.countDocuments(),
    ]);
    return { items, total, page: query.page, limit: query.limit };
  }

  async create(dto: CreateUserDto): Promise<User> {
    if (await this.userModel.exists({ email: dto.email.toLowerCase() })) {
      throw new ConflictException('Email is already registered');
    }
    const user = await this.userModel.create({
      ...dto,
      email: dto.email.toLowerCase(),
      password: await hash(dto.password, 12),
    });
    return this.findOne(user._id.toString());
  }

  async findOne(id: string): Promise<User> {
    const user = await this.userModel.findById(id).lean();
    if (!user) {
      throw new NotFoundException('User not found');
    }
    return user;
  }

  async update(id: string, dto: UpdateUserDto): Promise<User> {
    const changes: Record<string, unknown> = { ...dto };
    if (dto.email) {
      changes.email = dto.email.toLowerCase();
      const duplicate = await this.userModel.exists({
        email: changes.email,
        _id: { $ne: id },
      });
      if (duplicate) {
        throw new ConflictException('Email is already registered');
      }
    }
    if (dto.password) {
      changes.password = await hash(dto.password, 12);
    }
    const user = await this.userModel
      .findByIdAndUpdate(id, changes, { new: true, runValidators: true })
      .lean();
    if (!user) {
      throw new NotFoundException('User not found');
    }
    return user;
  }

  async remove(id: string): Promise<{ deleted: true }> {
    const user = await this.userModel.findByIdAndDelete(id);
    if (!user) {
      throw new NotFoundException('User not found');
    }
    await this.vehicleModel.updateMany(
      { assignedDriverId: user._id },
      { $unset: { assignedDriverId: 1, driverName: 1 } },
    );
    return { deleted: true };
  }

  async assignVehicle(userId: string, dto: AssignVehicleDto): Promise<User> {
    const [user, vehicle] = await Promise.all([
      this.userModel.findById(userId),
      this.vehicleModel.findById(dto.vehicleId),
    ]);
    if (!user) {
      throw new NotFoundException('User not found');
    }
    if (user.role !== UserRole.DRIVER) {
      throw new BadRequestException('Only drivers can be assigned to vehicles');
    }
    if (!vehicle) {
      throw new NotFoundException('Vehicle not found');
    }

    const userObjectId = new Types.ObjectId(userId);
    const vehicleObjectId = new Types.ObjectId(dto.vehicleId);
    await Promise.all([
      this.userModel.updateOne(
        { assignedVehicleId: vehicleObjectId, _id: { $ne: userObjectId } },
        { $unset: { assignedVehicleId: 1 } },
      ),
      this.vehicleModel.updateMany(
        { assignedDriverId: userObjectId, _id: { $ne: vehicleObjectId } },
        { $unset: { assignedDriverId: 1, driverName: 1 } },
      ),
    ]);
    vehicle.assignedDriverId = userObjectId;
    vehicle.driverName = user.name;
    user.assignedVehicleId = vehicleObjectId;
    await Promise.all([vehicle.save(), user.save()]);
    await this.eventsService.create({
      vehicleId: vehicleObjectId,
      userId,
      eventType: 'DRIVER_ASSIGNED',
      description: `Driver ${user.name} assigned to vehicle`,
      metadata: { driverId: userId, driverName: user.name },
    });
    return user;
  }
}
