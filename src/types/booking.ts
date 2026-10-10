export interface Place {
  /** Short display name, e.g. "Yaba, Lagos" */
  label: string;
  /** Full address returned by the geocoder */
  address?: string;
  lat: number;
  lon: number;
}

export type RideTier = 'economy' | 'comfort' | 'xl';
/** What is stored. "completed" is derived from the date, see lib/status.ts */
export type StoredStatus = 'scheduled' | 'cancelled';
export type DisplayStatus = 'upcoming' | 'completed' | 'cancelled';

export interface Booking {
  id: string;
  pickup: Place;
  destination: Place;
  date: string; 
  time: string; 
  tier: RideTier;
  passengers: number;
  notes: string;
  distanceKm: number;
  fare: number;
  status: StoredStatus;
  createdAt: string;
  /** Driver rating (1 to 5) given after a trip */
  rating?: number;
}

export type NewBooking = Omit<Booking, 'id' | 'createdAt' | 'status' | 'rating'>;
