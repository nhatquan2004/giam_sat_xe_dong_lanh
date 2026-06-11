import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  Patch,
  Post,
  Query,
} from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { GetUser } from '../common/decorators/get-user.decorator';
import { Roles } from '../common/decorators/roles.decorator';
import { ParseObjectIdPipe } from '../common/pipes/parse-object-id.pipe';
import { AuthUser, UserRole } from '../common/types/auth-user.type';
import { CreateVehicleDto } from './dto/create-vehicle.dto';
import { TelemetryQueryDto } from './dto/telemetry-query.dto';
import { UpdateVehicleDto } from './dto/update-vehicle.dto';
import { VehiclesService } from './vehicles.service';

@ApiTags('Vehicles')
@ApiBearerAuth()
@Controller('vehicles')
export class VehiclesController {
  constructor(private readonly vehiclesService: VehiclesService) {}

  @Get()
  @ApiOperation({
    summary: 'List all vehicles for admin or assigned vehicle for driver',
  })
  findAll(@GetUser() user: AuthUser) {
    return this.vehiclesService.findAll(user);
  }

  @Post()
  @Roles(UserRole.ADMIN)
  create(@Body() dto: CreateVehicleDto, @GetUser() user: AuthUser) {
    return this.vehiclesService.create(dto, user);
  }

  @Get(':id/telemetry')
  telemetry(
    @Param('id', ParseObjectIdPipe) id: string,
    @Query() query: TelemetryQueryDto,
    @GetUser() user: AuthUser,
  ) {
    return this.vehiclesService.telemetry(id, query, user);
  }

  @Get(':id/alerts')
  alerts(
    @Param('id', ParseObjectIdPipe) id: string,
    @GetUser() user: AuthUser,
  ) {
    return this.vehiclesService.alerts(id, user);
  }

  @Get(':id/events')
  events(
    @Param('id', ParseObjectIdPipe) id: string,
    @GetUser() user: AuthUser,
  ) {
    return this.vehiclesService.events(id, user);
  }

  @Get(':id')
  findOne(
    @Param('id', ParseObjectIdPipe) id: string,
    @GetUser() user: AuthUser,
  ) {
    return this.vehiclesService.findOne(id, user);
  }

  @Patch(':id')
  @Roles(UserRole.ADMIN)
  update(
    @Param('id', ParseObjectIdPipe) id: string,
    @Body() dto: UpdateVehicleDto,
    @GetUser() user: AuthUser,
  ) {
    return this.vehiclesService.update(id, dto, user);
  }

  @Delete(':id')
  @Roles(UserRole.ADMIN)
  remove(
    @Param('id', ParseObjectIdPipe) id: string,
    @GetUser() user: AuthUser,
  ) {
    return this.vehiclesService.remove(id, user);
  }
}
