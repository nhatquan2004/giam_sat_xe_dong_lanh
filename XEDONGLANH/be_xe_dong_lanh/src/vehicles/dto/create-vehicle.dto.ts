import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import {
  IsNumber,
  IsOptional,
  IsString,
  Matches,
  MaxLength,
  MinLength,
} from 'class-validator';

export class CreateVehicleDto {
  @ApiProperty({ example: 'XDL-001' })
  @IsString()
  @MinLength(2)
  @MaxLength(30)
  @Matches(/^[A-Za-z0-9-]+$/, {
    message: 'Mã xe chỉ được chứa chữ, số và dấu gạch nối',
  })
  vehicleCode: string;

  @ApiProperty({ example: '51C-123.45' })
  @IsString()
  @MinLength(4)
  licensePlate: string;

  @ApiPropertyOptional({ example: 'Nguyen Van Tai' })
  @IsOptional()
  @IsString()
  driverName?: string;

  @ApiProperty({ example: -18 })
  @IsNumber()
  temperatureSafeThreshold: number;

  @ApiProperty({ example: -5 })
  @IsNumber()
  temperatureWarningThreshold: number;

  @ApiProperty({ example: 0 })
  @IsNumber()
  temperatureCriticalThreshold: number;
}
