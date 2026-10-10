import type { Place, RideTier } from './booking';

export interface DriverProfile {
  name: string;
  phone: string;
  email: string;
  vehicle: string;
  color: string;
  plate: string;
  /** Ride types this driver accepts */
  tiers: RideTier[];
}

export interface RideRequest {
  id: string;
  rider: string;
  riderRating: number;
  pickup: Place;
  destination: Place;
  tier: RideTier;
  passengers: number;
  /** Trip distance, pickup to destination */
  distanceKm: number;
  /** Driver's distance to the pickup point */
  pickupDistanceKm: number;
  pickupEtaMin: number;
  fare: number;
  /** What the driver keeps after commission */
  earning: number;
  /** Epoch ms when the request disappears */
  expiresAt: number;
}

export type TripPhase = 'to_pickup' | 'at_pickup' | 'in_trip';

export interface ActiveTrip {
  request: RideRequest;
  phase: TripPhase;
  acceptedAt: string;
}

export interface CompletedTrip {
  id: string;
  rider: string;
  pickup: string;
  destination: string;
  tier: RideTier;
  distanceKm: number;
  fare: number;
  commission: number;
  earning: number;
  tip: number;
  /** Rider's rating of the driver (1 to 5) */
  rating: number;
  comment?: string;
  completedAt: string;
}

export interface DriverStats {
  offered: number;
  accepted: number;
  cancelled: number;
}

export interface DriverData {
  profile: DriverProfile;
  online: boolean;
  history: CompletedTrip[];
  stats: DriverStats;
  trip: ActiveTrip | null;
}
