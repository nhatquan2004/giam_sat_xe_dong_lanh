import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { JwtService } from '@nestjs/jwt';
import { InjectModel } from '@nestjs/mongoose';
import {
  ConnectedSocket,
  OnGatewayConnection,
  SubscribeMessage,
  WebSocketGateway,
  WebSocketServer,
} from '@nestjs/websockets';
import { Server, Socket } from 'socket.io';
import { Model } from 'mongoose';
import { AuthUser, UserRole } from '../common/types/auth-user.type';
import { User, UserDocument } from '../users/schemas/user.schema';

@Injectable()
@WebSocketGateway({
  namespace: '/monitoring',
  cors: { origin: true, credentials: true },
})
export class MonitoringGateway implements OnGatewayConnection {
  @WebSocketServer()
  server: Server;

  private readonly logger = new Logger(MonitoringGateway.name);

  constructor(
    private readonly jwtService: JwtService,
    private readonly configService: ConfigService,
    @InjectModel(User.name) private readonly userModel: Model<UserDocument>,
  ) {}

  async handleConnection(client: Socket): Promise<void> {
    const token =
      (client.handshake.auth?.token as string | undefined) ??
      client.handshake.headers.authorization?.replace(/^Bearer\s+/i, '');
    if (!token) {
      this.logger.warn(`Rejected socket without token ${client.id}`);
      client.disconnect(true);
      return;
    }
    try {
      const payload = await this.jwtService.verifyAsync<AuthUser>(token, {
        secret: this.configService.getOrThrow<string>('JWT_SECRET'),
      });
      const user = await this.userModel.findById(payload.userId).lean();
      if (!user) {
        client.disconnect(true);
        return;
      }
      client.data.user = user;
      if (user.role === UserRole.ADMIN) {
        await client.join('admin');
      } else if (user.assignedVehicleId) {
        await client.join(`vehicle:${user.assignedVehicleId.toString()}`);
      }
    } catch {
      this.logger.warn(`Rejected unauthenticated socket ${client.id}`);
      client.disconnect(true);
    }
  }

  @SubscribeMessage('monitoring:ping')
  ping(@ConnectedSocket() client: Socket): { event: string; data: string } {
    return { event: 'monitoring:pong', data: client.id };
  }

  emitTelemetry(
    payload: Record<string, unknown> & { vehicleId: string },
  ): void {
    this.toVehicle(payload.vehicleId).emit('telemetry:update', payload);
  }

  emitAlert(payload: Record<string, unknown> & { vehicleId: string }): void {
    this.toVehicle(payload.vehicleId).emit('alert:new', payload);
  }

  emitMonitoringActivity(payload: {
    vehicleId: string;
    vehicleCode: string;
    driverName: string;
    action: 'STARTED' | 'STOPPED';
    timestamp: string;
  }): void {
    this.server.to('admin').emit('monitoring:activity', payload);
  }

  emitVehicleStatus(payload: { vehicleId: string; status: string }): void {
    this.toVehicle(payload.vehicleId).emit('vehicle:status', payload);
  }

  private toVehicle(vehicleId: string) {
    return this.server.to('admin').to(`vehicle:${vehicleId}`);
  }
}
