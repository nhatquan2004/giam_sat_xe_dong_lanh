import { Body, Controller, Post, Req, UseGuards } from '@nestjs/common';
import { ApiHeader, ApiOperation, ApiTags } from '@nestjs/swagger';
import { Request } from 'express';
import { Public } from '../common/decorators/public.decorator';
import { ApiKeyGuard } from '../common/guards/api-key.guard';
import { IngestTelemetryDto } from './dto/ingest-telemetry.dto';
import { TelemetryService } from './telemetry.service';

@ApiTags('Telemetry')
@Controller('telemetry')
export class TelemetryController {
  constructor(private readonly telemetryService: TelemetryService) {}

  @Public()
  @UseGuards(ApiKeyGuard)
  @Post('ingest')
  @ApiHeader({ name: 'x-api-key', required: true })
  @ApiOperation({ summary: 'Ingest telemetry sent by vehicle hardware' })
  ingest(@Body() dto: IngestTelemetryDto, @Req() req: Request) {
    console.log(
      `[TELEMETRY][INGEST] from=${req.ip} vehicleCode=${dto.vehicleCode} ` +
        `temp=${dto.temperature} vibration=${dto.vibration} engine=${dto.engineStatus} ` +
        `lat=${dto.gps?.lat} lng=${dto.gps?.lng} speed=${dto.gps?.speed}`,
    );
    console.log(`[TELEMETRY][INGEST] raw=${JSON.stringify(dto)}`);
    return this.telemetryService.ingest(dto);
  }
}
