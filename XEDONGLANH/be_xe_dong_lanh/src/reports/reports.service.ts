import {
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Workbook } from 'exceljs';
import { FilterQuery, Model, Types } from 'mongoose';
import {
  Alert,
  AlertDocument,
  AlertType,
} from '../alerts/schemas/alert.schema';
import { AuthUser, UserRole } from '../common/types/auth-user.type';
import {
  MonitoringSession,
  MonitoringSessionDocument,
} from '../monitoring/schemas/monitoring-session.schema';
import {
  EngineStatus,
  Telemetry,
  TelemetryDocument,
} from '../telemetry/schemas/telemetry.schema';
import { User, UserDocument } from '../users/schemas/user.schema';
import { Vehicle, VehicleDocument } from '../vehicles/schemas/vehicle.schema';
import { ListReportsQueryDto } from './dto/list-reports-query.dto';

export interface NumericStats {
  average: number | null;
  minimum: number | null;
  maximum: number | null;
}

export interface SessionIdentity {
  sessionId: string;
  vehicleId: string;
  vehicleCode: string;
  licensePlate: string;
  driverId: string;
  driverName: string;
  startedAt: Date;
  endedAt?: Date;
  status: string;
}

@Injectable()
export class ReportsService {
  constructor(
    @InjectModel(MonitoringSession.name)
    private readonly sessionModel: Model<MonitoringSessionDocument>,
    @InjectModel(Telemetry.name)
    private readonly telemetryModel: Model<TelemetryDocument>,
    @InjectModel(Alert.name)
    private readonly alertModel: Model<AlertDocument>,
    @InjectModel(Vehicle.name)
    private readonly vehicleModel: Model<VehicleDocument>,
    @InjectModel(User.name)
    private readonly userModel: Model<UserDocument>,
  ) {}

  async list(query: ListReportsQueryDto, user: AuthUser) {
    const filter = this.buildSessionFilter(query, user);
    const [sessions, total] = await Promise.all([
      this.sessionModel
        .find(filter)
        .sort({ startedAt: -1 })
        .skip((query.page - 1) * query.limit)
        .limit(query.limit)
        .lean(),
      this.sessionModel.countDocuments(filter),
    ]);

    const items = await Promise.all(
      sessions.map(async (session) => {
        const identity = await this.getIdentity(session);
        const [telemetry, alertCount] = await Promise.all([
          this.telemetryModel
            .find({ sessionId: session._id })
            .sort({ timestamp: 1 })
            .lean(),
          this.alertModel.countDocuments({ sessionId: session._id }),
        ]);
        return {
          ...this.summary(identity, telemetry),
          alertCount,
        };
      }),
    );

    return { items, total, page: query.page, limit: query.limit };
  }

  async detail(id: string, user: AuthUser) {
    const session = await this.getAccessibleSession(id, user);
    const identity = await this.getIdentity(session);
    const [telemetry, alerts] = await Promise.all([
      this.telemetryModel
        .find({ sessionId: session._id })
        .sort({ timestamp: 1 })
        .lean(),
      this.alertModel
        .find({ sessionId: session._id })
        .sort({ createdAt: 1 })
        .lean(),
    ]);

    return {
      ...this.summary(identity, telemetry),
      alertCount: alerts.length,
      alertsByType: this.countAlerts(alerts),
      telemetry,
      alerts,
    };
  }

  async exportExcel(
    id: string,
    user: AuthUser,
  ): Promise<{ buffer: Buffer; filename: string }> {
    const report = await this.detail(id, user);
    const workbook = new Workbook();
    workbook.creator = 'Xe Dong Lanh';
    workbook.created = new Date();

    this.createOverviewSheet(workbook, report);
    this.createTelemetrySheet(workbook, report.telemetry);
    this.createAlertsSheet(workbook, report.alerts);

    const output = await workbook.xlsx.writeBuffer();
    const date = report.startedAt.toISOString().slice(0, 10);
    return {
      buffer: Buffer.from(output),
      filename: `bao-cao-${report.vehicleCode}-${date}.xlsx`,
    };
  }

  private buildSessionFilter(
    query: ListReportsQueryDto,
    user: AuthUser,
  ): FilterQuery<MonitoringSessionDocument> {
    const startedAt: { $gte?: Date; $lte?: Date } = {};
    if (query.from) startedAt.$gte = new Date(query.from);
    if (query.to) startedAt.$lte = new Date(query.to);

    return {
      ...(query.vehicleId && {
        vehicleId: new Types.ObjectId(query.vehicleId),
      }),
      ...(query.status && { status: query.status }),
      ...(Object.keys(startedAt).length && { startedAt }),
      ...(user.role === UserRole.DRIVER && {
        vehicleId: user.assignedVehicleId ?? new Types.ObjectId(),
      }),
    };
  }

  private async getAccessibleSession(
    id: string,
    user: AuthUser,
  ): Promise<MonitoringSessionDocument> {
    const session = await this.sessionModel.findById(id);
    if (!session) throw new NotFoundException('Monitoring session not found');
    if (
      user.role === UserRole.DRIVER &&
      user.assignedVehicleId?.toString() !== session.vehicleId.toString()
    ) {
      throw new ForbiddenException('You cannot access this report');
    }
    return session;
  }

  private async getIdentity(
    session: MonitoringSession | MonitoringSessionDocument,
  ): Promise<SessionIdentity> {
    const [vehicle, driver] = await Promise.all([
      this.vehicleModel.findById(session.vehicleId).lean(),
      this.userModel.findById(session.driverId).lean(),
    ]);
    return {
      sessionId: session._id.toString(),
      vehicleId: session.vehicleId.toString(),
      vehicleCode: vehicle?.vehicleCode ?? 'Unknown',
      licensePlate: vehicle?.licensePlate ?? '--',
      driverId: session.driverId.toString(),
      driverName: driver?.name ?? vehicle?.driverName ?? '--',
      startedAt: session.startedAt,
      endedAt: session.endedAt,
      status: session.status,
    };
  }

  private summary(identity: SessionIdentity, telemetry: Telemetry[]) {
    const end = identity.endedAt ?? new Date();
    return {
      ...identity,
      durationMinutes: Math.max(
        0,
        Math.round((end.getTime() - identity.startedAt.getTime()) / 60_000),
      ),
      distanceKm: this.distanceKm(telemetry),
      telemetryCount: telemetry.length,
      temperature: this.numericStats(telemetry.map((item) => item.temperature)),
      vibration: this.numericStats(telemetry.map((item) => item.vibration)),
      maxSpeed: telemetry.length
        ? Number(Math.max(...telemetry.map((item) => item.speed)).toFixed(2))
        : null,
    };
  }

  private numericStats(values: number[]): NumericStats {
    if (!values.length) return { average: null, minimum: null, maximum: null };
    const average =
      values.reduce((sum, value) => sum + value, 0) / values.length;
    return {
      average: Number(average.toFixed(2)),
      minimum: Number(Math.min(...values).toFixed(2)),
      maximum: Number(Math.max(...values).toFixed(2)),
    };
  }

  private distanceKm(telemetry: Telemetry[]): number {
    let total = 0;
    for (let index = 1; index < telemetry.length; index += 1) {
      const previous = telemetry[index - 1];
      const current = telemetry[index];
      if (!this.validCoordinate(previous.lat, previous.lng)) continue;
      if (!this.validCoordinate(current.lat, current.lng)) continue;
      total += this.haversine(
        previous.lat,
        previous.lng,
        current.lat,
        current.lng,
      );
    }
    return Number(total.toFixed(3));
  }

  private validCoordinate(lat: number, lng: number): boolean {
    return (
      Number.isFinite(lat) &&
      Number.isFinite(lng) &&
      Math.abs(lat) <= 90 &&
      Math.abs(lng) <= 180
    );
  }

  private haversine(
    lat1: number,
    lng1: number,
    lat2: number,
    lng2: number,
  ): number {
    const radius = 6371;
    const toRad = (value: number) => (value * Math.PI) / 180;
    const deltaLat = toRad(lat2 - lat1);
    const deltaLng = toRad(lng2 - lng1);
    const a =
      Math.sin(deltaLat / 2) ** 2 +
      Math.cos(toRad(lat1)) *
        Math.cos(toRad(lat2)) *
        Math.sin(deltaLng / 2) ** 2;
    return radius * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  }

  private countAlerts(alerts: Alert[]): Record<AlertType, number> {
    return Object.values(AlertType).reduce(
      (counts, type) => ({
        ...counts,
        [type]: alerts.filter((alert) => alert.type === type).length,
      }),
      {} as Record<AlertType, number>,
    );
  }

  private createOverviewSheet(
    workbook: Workbook,
    report: Awaited<ReturnType<ReportsService['detail']>>,
  ): void {
    const sheet = workbook.addWorksheet('Tổng quan');
    sheet.columns = [{ width: 28 }, { width: 34 }];
    sheet.addRow(['BÁO CÁO CHUYẾN XE ĐÔNG LẠNH']);
    sheet.mergeCells('A1:B1');
    sheet.getCell('A1').font = {
      bold: true,
      size: 16,
      color: { argb: 'FF00B4FF' },
    };
    sheet.getCell('A1').alignment = { horizontal: 'center' };
    const rows: Array<[string, string | number]> = [
      ['Mã xe', report.vehicleCode],
      ['Biển số', report.licensePlate],
      ['Tài xế', report.driverName],
      [
        'Trạng thái',
        report.status === 'ACTIVE' ? 'Đang hoạt động' : 'Đã hoàn thành',
      ],
      ['Bắt đầu', report.startedAt.toLocaleString('vi-VN')],
      ['Kết thúc', report.endedAt?.toLocaleString('vi-VN') ?? 'Đang diễn ra'],
      ['Thời lượng (phút)', report.durationMinutes],
      ['Quãng đường (km)', report.distanceKm],
      ['Số mẫu cảm biến', report.telemetryCount],
      ['Tốc độ cao nhất (km/h)', report.maxSpeed ?? '--'],
      [
        'Nhiệt độ TB / thấp / cao (°C)',
        `${report.temperature.average ?? '--'} / ${report.temperature.minimum ?? '--'} / ${report.temperature.maximum ?? '--'}`,
      ],
      [
        'Rung TB / thấp / cao (g)',
        `${report.vibration.average ?? '--'} / ${report.vibration.minimum ?? '--'} / ${report.vibration.maximum ?? '--'}`,
      ],
      ['Tổng cảnh báo', report.alertCount],
    ];
    rows.forEach((row) => sheet.addRow(row));
    sheet.getColumn(1).font = { bold: true };
    sheet.eachRow((row, index) => {
      if (index > 1) row.alignment = { vertical: 'middle' };
    });
  }

  private createTelemetrySheet(
    workbook: Workbook,
    telemetry: Telemetry[],
  ): void {
    const sheet = workbook.addWorksheet('Dữ liệu cảm biến');
    sheet.columns = [
      { header: 'Thời gian', key: 'timestamp', width: 22 },
      { header: 'Nhiệt độ (°C)', key: 'temperature', width: 16 },
      { header: 'Rung chấn (g)', key: 'vibration', width: 16 },
      { header: 'Vĩ độ', key: 'lat', width: 15 },
      { header: 'Kinh độ', key: 'lng', width: 15 },
      { header: 'Tốc độ (km/h)', key: 'speed', width: 17 },
      { header: 'Động cơ', key: 'engineStatus', width: 12 },
    ];
    telemetry.forEach((item) =>
      sheet.addRow({
        timestamp: item.timestamp.toLocaleString('vi-VN'),
        temperature: item.temperature,
        vibration: item.vibration,
        lat: item.lat,
        lng: item.lng,
        speed: item.speed,
        engineStatus: item.engineStatus === EngineStatus.ON ? 'Bật' : 'Tắt',
      }),
    );
    this.styleTableHeader(sheet);
    sheet.views = [{ state: 'frozen', ySplit: 1 }];
    sheet.autoFilter = 'A1:G1';
  }

  private createAlertsSheet(workbook: Workbook, alerts: Alert[]): void {
    const sheet = workbook.addWorksheet('Cảnh báo');
    sheet.columns = [
      { header: 'Thời gian', key: 'createdAt', width: 22 },
      { header: 'Loại', key: 'type', width: 25 },
      { header: 'Nội dung', key: 'message', width: 55 },
      { header: 'Giá trị', key: 'value', width: 12 },
      { header: 'Ngưỡng', key: 'threshold', width: 12 },
      { header: 'Đã xử lý', key: 'acknowledged', width: 14 },
    ];
    alerts.forEach((alert) =>
      sheet.addRow({
        createdAt: alert.createdAt.toLocaleString('vi-VN'),
        type: alert.type,
        message: alert.message,
        value: alert.value,
        threshold: alert.threshold,
        acknowledged: alert.isAcknowledged ? 'Có' : 'Chưa',
      }),
    );
    this.styleTableHeader(sheet);
    sheet.views = [{ state: 'frozen', ySplit: 1 }];
    sheet.autoFilter = 'A1:F1';
  }

  private styleTableHeader(sheet: ReturnType<Workbook['addWorksheet']>): void {
    const row = sheet.getRow(1);
    row.font = { bold: true, color: { argb: 'FFFFFFFF' } };
    row.fill = {
      type: 'pattern',
      pattern: 'solid',
      fgColor: { argb: 'FF073B5C' },
    };
    row.alignment = { horizontal: 'center' };
  }
}
