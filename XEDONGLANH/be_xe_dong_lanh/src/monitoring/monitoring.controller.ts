import { Controller, Get, Param, Post } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { GetUser } from '../common/decorators/get-user.decorator';
import { Roles } from '../common/decorators/roles.decorator';
import { ParseObjectIdPipe } from '../common/pipes/parse-object-id.pipe';
import { AuthUser, UserRole } from '../common/types/auth-user.type';
import { MonitoringService } from './monitoring.service';

@ApiTags('Monitoring sessions')
@ApiBearerAuth()
@Controller('vehicles/:vehicleId/monitoring')
export class MonitoringController {
  constructor(private readonly monitoringService: MonitoringService) {}

  @Post('start')
  @Roles(UserRole.DRIVER)
  @ApiOperation({ summary: 'Start a monitoring session for a vehicle' })
  start(
    @Param('vehicleId', ParseObjectIdPipe) vehicleId: string,
    @GetUser() user: AuthUser,
  ) {
    return this.monitoringService.start(vehicleId, user);
  }

  @Post('stop')
  @Roles(UserRole.DRIVER)
  @ApiOperation({ summary: 'Stop the active monitoring session' })
  stop(
    @Param('vehicleId', ParseObjectIdPipe) vehicleId: string,
    @GetUser() user: AuthUser,
  ) {
    return this.monitoringService.stop(vehicleId, user);
  }

  @Get('current')
  @ApiOperation({ summary: 'Get the active monitoring session' })
  current(
    @Param('vehicleId', ParseObjectIdPipe) vehicleId: string,
    @GetUser() user: AuthUser,
  ) {
    return this.monitoringService.current(vehicleId, user);
  }

  @Get('history')
  @ApiOperation({ summary: 'Get monitoring session history for reports' })
  history(
    @Param('vehicleId', ParseObjectIdPipe) vehicleId: string,
    @GetUser() user: AuthUser,
  ) {
    return this.monitoringService.history(vehicleId, user);
  }
}
