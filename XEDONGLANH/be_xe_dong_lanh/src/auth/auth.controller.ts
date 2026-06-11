import {
  Body,
  Controller,
  Get,
  HttpCode,
  Post,
  Req,
  Res,
} from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { Request, Response } from 'express';
import { GetUser } from '../common/decorators/get-user.decorator';
import { Public } from '../common/decorators/public.decorator';
import { AuthUser } from '../common/types/auth-user.type';
import { AuthService, TokenResult } from './auth.service';
import { LoginDto } from './dto/login.dto';
import { RefreshTokenDto } from './dto/refresh-token.dto';
import { RegisterDto } from './dto/register.dto';

@ApiTags('Auth')
@Controller('auth')
export class AuthController {
  constructor(private readonly authService: AuthService) {}

  @Public()
  @Post('register')
  @ApiOperation({ summary: 'Register a driver account' })
  async register(
    @Body() dto: RegisterDto,
    @Res({ passthrough: true }) response: Response,
  ): Promise<TokenResult> {
    const result = await this.authService.register(dto);
    this.setRefreshCookie(response, result.refresh_token);
    return result;
  }

  @Public()
  @HttpCode(200)
  @Post('login')
  @ApiOperation({ summary: 'Log in with email and password' })
  async login(
    @Body() dto: LoginDto,
    @Res({ passthrough: true }) response: Response,
  ): Promise<TokenResult> {
    const result = await this.authService.login(dto);
    this.setRefreshCookie(response, result.refresh_token);
    return result;
  }

  @Public()
  @HttpCode(200)
  @Post('refresh')
  @ApiOperation({ summary: 'Refresh access and refresh tokens' })
  async refresh(
    @Body() dto: RefreshTokenDto,
    @Req() request: Request & { cookies?: { refresh_token?: string } },
    @Res({ passthrough: true }) response: Response,
  ): Promise<TokenResult> {
    const result = await this.authService.refresh(
      request.cookies?.refresh_token ?? dto.refresh_token,
    );
    this.setRefreshCookie(response, result.refresh_token);
    return result;
  }

  @Public()
  @HttpCode(200)
  @Post('logout')
  @ApiOperation({ summary: 'Clear the refresh token cookie' })
  logout(@Res({ passthrough: true }) response: Response): { loggedOut: true } {
    response.clearCookie('refresh_token', { path: '/api/auth' });
    return { loggedOut: true };
  }

  @Get('me')
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Return the authenticated profile' })
  me(@GetUser() user: AuthUser) {
    return this.authService.me(user.userId);
  }

  private setRefreshCookie(response: Response, token: string): void {
    response.cookie('refresh_token', token, {
      httpOnly: true,
      sameSite: 'strict',
      secure: process.env.NODE_ENV === 'production',
      path: '/api/auth',
    });
  }
}
