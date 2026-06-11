import { Controller, Get, Param, Query, Res } from '@nestjs/common';
import {
  ApiBearerAuth,
  ApiOperation,
  ApiProduces,
  ApiTags,
} from '@nestjs/swagger';
import { Response } from 'express';
import { GetUser } from '../common/decorators/get-user.decorator';
import { ParseObjectIdPipe } from '../common/pipes/parse-object-id.pipe';
import { AuthUser } from '../common/types/auth-user.type';
import { ListReportsQueryDto } from './dto/list-reports-query.dto';
import { ReportsService } from './reports.service';

@ApiTags('Reports')
@ApiBearerAuth()
@Controller('reports')
export class ReportsController {
  constructor(private readonly reportsService: ReportsService) {}

  @Get('sessions')
  @ApiOperation({ summary: 'List monitoring session reports' })
  list(@Query() query: ListReportsQueryDto, @GetUser() user: AuthUser) {
    return this.reportsService.list(query, user);
  }

  @Get('sessions/:id/export')
  @ApiOperation({ summary: 'Export a monitoring session report to Excel' })
  @ApiProduces(
    'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  )
  async export(
    @Param('id', ParseObjectIdPipe) id: string,
    @GetUser() user: AuthUser,
    @Res() response: Response,
  ): Promise<void> {
    const file = await this.reportsService.exportExcel(id, user);
    response.setHeader(
      'Content-Type',
      'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
    );
    response.setHeader(
      'Content-Disposition',
      `attachment; filename*=UTF-8''${encodeURIComponent(file.filename)}`,
    );
    response.send(file.buffer);
  }

  @Get('sessions/:id')
  @ApiOperation({ summary: 'Get detailed monitoring session report' })
  detail(
    @Param('id', ParseObjectIdPipe) id: string,
    @GetUser() user: AuthUser,
  ) {
    return this.reportsService.detail(id, user);
  }
}
