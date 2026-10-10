import type { RideTier } from './booking';

export type UserStatus = 'active' | 'suspended';

export interface AdminUser {
  id: string;
  name: string;
  email: string;
  phone: string;
  city: string;
  status: UserStatus;
  joinedAt: string;
}

export type DriverStatus = 'pending' | 'active' | 'suspended' | 'rejected';
export type DocStatus = 'verified' | 'pending' | 'expired';

export interface AdminDriver {
  id: string;
  name: string;
  email: string;
  phone: string;
  vehicle: string;
  plate: string;
  tiers: RideTier[];
  status: DriverStatus;
  joinedAt: string;
  documents: { licence: DocStatus; registration: DocStatus; insurance: DocStatus };
}

export type RideStatus = 'scheduled' | 'in_progress' | 'completed' | 'cancelled';
export type PayMethod = 'cash' | 'card';

export interface AdminRide {
  id: string;
  userId: string;
  driverId: string | null;
  pickup: string;
  destination: string;
  tier: RideTier;
  distanceKm: number;
  fare: number;
  /** The platform's cut of the fare */
  commission: number;
  status: RideStatus;
  method: PayMethod;
  /** Rider's rating of the driver, completed rides only */
  rating?: number;
  /** When the ride happens (ISO) */
  at: string;
}

export type PaymentStatus = 'paid' | 'pending' | 'refunded' | 'failed';

export interface AdminPayment {
  id: string;
  rideId: string;
  userId: string;
  amount: number;
  method: PayMethod;
  status: PaymentStatus;
  at: string;
}

export interface Promotion {
  id: string;
  code: string;
  description: string;
  type: 'percent' | 'fixed';
  value: number;
  minFare: number;
  maxUses: number;
  used: number;
  /** YYYY-MM-DD */
  startsAt: string;
  endsAt: string;
  paused: boolean;
}

export type PromoState = 'active' | 'scheduled' | 'expired' | 'paused' | 'exhausted';

export interface PlatformSettings {
  commissionPct: number;
  cancellationFee: number;
  surgeEnabled: boolean;
  surgeMultiplier: number;
  supportEmail: string;
  maintenanceMode: boolean;
  fares: Record<RideTier, { base: number; perKm: number }>;
}

export interface AuditEntry {
  id: string;
  at: string;
  message: string;
}

export interface AdminData {
  users: AdminUser[];
  drivers: AdminDriver[];
  rides: AdminRide[];
  payments: AdminPayment[];
  promotions: Promotion[];
  settings: PlatformSettings;
  audit: AuditEntry[];
}
