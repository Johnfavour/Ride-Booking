import { create } from 'zustand';
import { accountApi, DEFAULT_ACCOUNT } from '@/api/accountApi';
import type {
  AccountData, AppNotification, CardBrand, PlaceKind, Profile, SavedPlace, Settings,
} from '@/types/account';
import type { Place } from '@/types/booking';

export type NewNotification = Pick<AppNotification, 'kind' | 'title' | 'body'>;

interface AccountState extends AccountData {
  loaded: boolean;
  load: () => Promise<void>;
  updateProfile: (p: Profile) => void;
  updateSettings: (s: Settings) => void;
  addPlace: (input: { label: string; kind: PlaceKind; place: Place }) => void;
  removePlace: (id: string) => void;
  addCard: (c: { brand: CardBrand; last4: string; expiry: string }) => void;
  removePayment: (id: string) => void;
  setDefaultPayment: (id: string) => void;
  notify: (n: NewNotification) => void;
  markRead: (id: string) => void;
  markAllRead: () => void;
  clearNotifications: () => void;
}

const snapshot = (s: AccountState): AccountData => ({
  profile: s.profile,
  settings: s.settings,
  places: s.places,
  payments: s.payments,
  defaultPaymentId: s.defaultPaymentId,
  notifications: s.notifications,
});

export const useAccount = create<AccountState>((set, get) => {
  /** Update state immediately, then persist through the mock API. */
  const commit = (patch: Partial<AccountData>) => {
    set(patch);
    void accountApi.save(snapshot(get()));
  };

  return {
    ...DEFAULT_ACCOUNT,
    loaded: false,

    async load() {
      if (get().loaded) return;
      set({ ...(await accountApi.load()), loaded: true });
    },

    updateProfile: (profile) => commit({ profile }),
    updateSettings: (settings) => commit({ settings }),

    addPlace({ label, kind, place }) {
      // Only one Home and one Work: saving a new one replaces the old one.
      const kept = get().places.filter((p) => kind === 'other' || p.kind !== kind);
      const next: SavedPlace = { id: crypto.randomUUID(), label, kind, place };
      commit({ places: [...kept, next] });
    },
    removePlace: (id) => commit({ places: get().places.filter((p) => p.id !== id) }),

    addCard({ brand, last4, expiry }) {
      commit({ payments: [...get().payments, { id: crypto.randomUUID(), kind: 'card', brand, last4, expiry }] });
    },
    removePayment(id) {
      if (id === 'cash') return;
      const { defaultPaymentId, payments } = get();
      commit({ payments: payments.filter((p) => p.id !== id), defaultPaymentId: defaultPaymentId === id ? 'cash' : defaultPaymentId });
    },
    setDefaultPayment: (id) => commit({ defaultPaymentId: id }),

    notify(n) {
      const { settings, notifications } = get();
      if ((n.kind === 'ride' && !settings.rideUpdates) || (n.kind === 'weather' && !settings.weatherAlerts)) return;
      const item: AppNotification = { ...n, id: crypto.randomUUID(), createdAt: new Date().toISOString(), read: false };
      commit({ notifications: [item, ...notifications].slice(0, 50) });
    },
    markRead: (id) => commit({ notifications: get().notifications.map((n) => (n.id === id ? { ...n, read: true } : n)) }),
    markAllRead: () => commit({ notifications: get().notifications.map((n) => ({ ...n, read: true })) }),
    clearNotifications: () => commit({ notifications: [] }),
  };
});

