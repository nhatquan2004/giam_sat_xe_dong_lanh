import { Types } from 'mongoose';

export enum UserRole {
  ADMIN = 'ADMIN',
  DRIVER = 'DRIVER',
}

export interface AuthUser {
  userId: string;
  email: string;
  role: UserRole;
  assignedVehicleId?: Types.ObjectId | string;
}
