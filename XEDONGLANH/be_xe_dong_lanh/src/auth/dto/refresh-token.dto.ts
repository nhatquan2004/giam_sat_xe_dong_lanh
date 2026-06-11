import { ApiPropertyOptional } from '@nestjs/swagger';
import { IsOptional, IsString } from 'class-validator';

export class RefreshTokenDto {
  @ApiPropertyOptional({ description: 'Optional when the cookie is present' })
  @IsOptional()
  @IsString()
  refresh_token?: string;
}
