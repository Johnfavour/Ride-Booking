import type { Place, RideTier } from './booking';

export interface Profile {
  name: string;
  email: string;
  phone: string;
  emergencyName: string;
  emergencyPhone: string;
}

export interface Settings {
  defaultTier: RideTier;
  defaultPassengers: number;
  rideUpdates: boolean;
  weatherAlerts: boolean;
  promotions: boolean;
}

export type PlaceKind = 'home' | 'work' | 'other';

export interface SavedPlace {
  id: string;
  label: string;
  kind: PlaceKind;
  place: Place;
}

export type CardBrand = 'Visa' | 'Mastercard' | 'Verve';

/** Demo only: we never store a full card number, just the last four digits. */
export interface PaymentMethod {
  id: string;
  kind: 'cash' | 'card';
  brand?: CardBrand;
  last4?: string;
  expiry?: string; 
}

export type NotificationKind = 'ride' | 'weather' | 'payment' | 'system';

export interface AppNotification {
  id: string;
  kind: NotificationKind;
  title: string;
  body: string;
  createdAt: string;
  read: boolean;
}

export interface AccountData {
  profile: Profile;
  settings: Settings;
  places: SavedPlace[];
  payments: PaymentMethod[];
  defaultPaymentId: string;
  notifications: AppNotification[];
}
