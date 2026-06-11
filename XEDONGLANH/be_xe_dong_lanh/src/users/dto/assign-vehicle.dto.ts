import { ApiProperty } from '@nestjs/swagger';
import { IsMongoId } from 'class-validator';

export class AssignVehicleDto {
  @ApiProperty({ example: '66547e9586a65f58e21cb799' })
  @IsMongoId()
  vehicleId: string;
}
