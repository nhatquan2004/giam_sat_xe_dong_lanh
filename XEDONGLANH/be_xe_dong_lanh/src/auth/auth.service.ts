import {
  ConflictException,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { JwtService } from '@nestjs/jwt';
import { InjectModel } from '@nestjs/mongoose';
import { compare, hash } from 'bcryptjs';
import { Model } from 'mongoose';
import { AuthUser, UserRole } from '../common/types/auth-user.type';
import { User, UserDocument } from '../users/schemas/user.schema';
import { LoginDto } from './dto/login.dto';
import { RegisterDto } from './dto/register.dto';

export interface TokenResult {
  access_token: string;
  refresh_token: string;
  user: Omit<User, 'password'>;
}

@Injectable()
export class AuthService {
  constructor(
    @InjectModel(User.name) private readonly userModel: Model<UserDocument>,
    private readonly jwtService: JwtService,
    private readonly configService: ConfigService,
  ) {}

  async register(dto: RegisterDto): Promise<TokenResult> {
    const existing = await this.userModel.exists({
      email: dto.email.toLowerCase(),
    });
    if (existing) {
      throw new ConflictException('Email is already registered');
    }
    const user = await this.userModel.create({
      ...dto,
      email: dto.email.toLowerCase(),
      password: await hash(dto.password, 12),
      role: UserRole.DRIVER,
    });
    return this.issueTokens(user);
  }

  async login(dto: LoginDto): Promise<TokenResult> {
    const user = await this.userModel
      .findOne({ email: dto.email.toLowerCase() })
      .select('+password');
    if (!user || !(await compare(dto.password, user.password))) {
      throw new UnauthorizedException('Invalid email or password');
    }
    return this.issueTokens(user);
  }

  async refresh(refreshToken: string | undefined): Promise<TokenResult> {
    if (!refreshToken) {
      throw new UnauthorizedException('Refresh token is required');
    }
    let payload: AuthUser;
    try {
      payload = await this.jwtService.verifyAsync<AuthUser>(refreshToken, {
        secret: this.configService.getOrThrow<string>('JWT_REFRESH_SECRET'),
      });
    } catch {
      throw new UnauthorizedException('Invalid or expired refresh token');
    }
    const user = await this.userModel.findById(payload.userId);
    if (!user) {
      throw new UnauthorizedException('User no longer exists');
    }
    return this.issueTokens(user);
  }

  async me(userId: string): Promise<User> {
    const user = await this.userModel.findById(userId).lean();
    if (!user) {
      throw new UnauthorizedException('User no longer exists');
    }
    return user;
  }

  private async issueTokens(user: UserDocument): Promise<TokenResult> {
    const payload: AuthUser = {
      userId: user._id.toString(),
      email: user.email,
      role: user.role,
      assignedVehicleId: user.assignedVehicleId,
    };
    const [access_token, refresh_token] = await Promise.all([
      this.jwtService.signAsync(payload, {
        secret: this.configService.getOrThrow<string>('JWT_SECRET'),
        expiresIn: this.configService.get<string>(
          'JWT_EXPIRES_IN',
          '15m',
        ) as any,
      }),
      this.jwtService.signAsync(payload, {
        secret: this.configService.getOrThrow<string>('JWT_REFRESH_SECRET'),
        expiresIn: this.configService.get<string>(
          'JWT_REFRESH_EXPIRES_IN',
          '7d',
        ) as any,
      }),
    ]);
    const cleanUser = user.toObject();
    delete (cleanUser as Partial<User> & { password?: string }).password;
    return { access_token, refresh_token, user: cleanUser };
  }
}
