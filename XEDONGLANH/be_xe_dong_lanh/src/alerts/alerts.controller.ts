import { Controller, Get, Param, Patch } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { GetUser } from '../common/decorators/get-user.decorator';
import { AuthUser } from '../common/types/auth-user.type';
import { ParseObjectIdPipe } from '../common/pipes/parse-object-id.pipe';
import { AlertsService } from './alerts.service';

@ApiTags('Alerts')
@ApiBearerAuth()
@Controller('alerts')
export class AlertsController {
  constructor(private readonly alertsService: AlertsService) {}

  @Get()
  @ApiOperation({ summary: 'List accessible alerts' })
  findAll(@GetUser() user: AuthUser) {
    return this.alertsService.findForUser(user);
  }

  @Patch(':id/acknowledge')
  @ApiOperation({ summary: 'Acknowledge an alert' })
  acknowledge(
    @Param('id', ParseObjectIdPipe) id: string,
    @GetUser() user: AuthUser,
  ) {
    return this.alertsService.acknowledge(id, user);
  }
}
