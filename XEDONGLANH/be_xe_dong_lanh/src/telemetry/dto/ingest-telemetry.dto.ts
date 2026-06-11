import { ApiProperty } from '@nestjs/swagger';
import {
  IsBoolean,
  IsDateString,
  IsEnum,
  IsLatitude,
  IsLongitude,
  IsNumber,
  IsOptional,
  IsString,
  Matches,
  ValidateNested,
} from 'class-validator';
import { Type } from 'class-transformer';
import { EngineStatus } from '../schemas/telemetry.schema';

class GpsDto {
  @ApiProperty({ example: 10.7769 })
  @IsLatitude()
  lat: number;

  @ApiProperty({ example: 106.7009 })
  @IsLongitude()
  lng: number;

  @ApiProperty({ example: 45 })
  @IsNumber()
  speed: number;
}

export class IngestTelemetryDto {
  @ApiProperty({
    example: 'XE-101',
    description: 'Business vehicle code used to identify the physical vehicle',
  })
  @IsString()
  @Matches(/^[A-Z0-9-]+$/)
  vehicleCode: string;

  @ApiProperty({ example: '2026-05-26T03:30:00.000Z' })
  @IsDateString()
  timestamp: string;

  @ApiProperty({ type: GpsDto })
  @ValidateNested()
  @Type(() => GpsDto)
  gps: GpsDto;

  @ApiProperty({ example: -18.5 })
  @IsNumber()
  temperature: number;

  @ApiProperty({ example: 0.2, required: false })
  @IsOptional()
  @IsNumber()
  vibration?: number;

  @ApiProperty({ example: 0.8, required: false })
  @IsOptional()
  @IsNumber()
  vibrationPeak?: number;

  @ApiProperty({ example: 0.15, required: false })
  @IsOptional()
  @IsNumber()
  vibrationDelta?: number;

  @ApiProperty({ example: 5.2, required: false })
  @IsOptional()
  @IsNumber()
  rollDeg?: number;

  @ApiProperty({ example: 2.1, required: false })
  @IsOptional()
  @IsNumber()
  pitchDeg?: number;

  @ApiProperty({ example: true, required: false })
  @IsOptional()
  @IsBoolean()
  shockDetected?: boolean;

  @ApiProperty({ example: false, required: false })
  @IsOptional()
  @IsBoolean()
  rolloverDetected?: boolean;

  @ApiProperty({ enum: EngineStatus })
  @IsEnum(EngineStatus)
  engineStatus: EngineStatus;
}
