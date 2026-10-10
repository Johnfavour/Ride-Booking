import { create } from 'zustand';
import { adminApi } from '@/api/adminApi';
import { defaultSettings } from '@/lib/adminSeed';
import { formatNaira } from '@/lib/format';
import type {
  AdminData, AdminRide, DriverStatus, PlatformSettings, Promotion, UserStatus,
} from '@/types/admin';

export type PromoInput = Pick<Promotion, 'code' | 'description' | 'type' | 'value' | 'minFare' | 'maxUses' | 'startsAt' | 'endsAt'>;
export type SaveResult = { ok: true } | { ok: false; error: string };

interface AdminState extends AdminData {
  loaded: boolean;
  load: () => Promise<void>;
  setUserStatus: (id: string, status: UserStatus) => void;
  setDriverStatus: (id: string, status: DriverStatus) => void;
  cancelRide: (id: string) => void;
  refundPayment: (id: string) => void;
  retryPayment: (id: string) => void;
  savePromotion: (input: PromoInput, id?: string) => SaveResult;
  togglePromoPaused: (id: string) => void;
  deletePromotion: (id: string) => void;
  updateSettings: (s: PlatformSettings) => void;
  resetDemo: () => Promise<void>;
}

const snapshot = (s: AdminState): AdminData => ({
  users: s.users,
  drivers: s.drivers,
  rides: s.rides,
  payments: s.payments,
  promotions: s.promotions,
  settings: s.settings,
  audit: s.audit,
});

export const useAdmin = create<AdminState>((set, get) => {
  /** Apply a change, record it in the audit log, then persist through the mock API. */
  const commit = (patch: Partial<AdminData>, message: string) => {
    const entry = { id: crypto.randomUUID(), at: new Date().toISOString(), message };
    set({ ...patch, audit: [entry, ...get().audit].slice(0, 100) });
    void adminApi.save(snapshot(get()));
  };

  const DRIVER_VERBS: Record<DriverStatus, string> = {
    active: 'Approved or reactivated',
    pending: 'Moved to pending',
    suspended: 'Suspended',
    rejected: 'Rejected',
  };

  return {
    users: [], drivers: [], rides: [], payments: [], promotions: [], settings: defaultSettings(), audit: [],
    loaded: false,

    async load() {
      if (get().loaded) return;
      set({ ...(await adminApi.load()), loaded: true });
    },

    setUserStatus(id, status) {
      const user = get().users.find((u) => u.id === id);
      if (!user || user.status === status) return;
      commit(
        { users: get().users.map((u) => (u.id === id ? { ...u, status } : u)) },
        `${status === 'suspended' ? 'Suspended' : 'Reactivated'} rider ${user.name}`,
      );
    },

    setDriverStatus(id, status) {
      const driver = get().drivers.find((d) => d.id === id);
      if (!driver || driver.status === status) return;
      commit({ drivers: get().drivers.map((d) => (d.id === id ? { ...d, status } : d)) }, `${DRIVER_VERBS[status]} driver ${driver.name}`);
    },

    cancelRide(id) {
      const ride = get().rides.find((r) => r.id === id);
      if (!ride || (ride.status !== 'scheduled' && ride.status !== 'in_progress')) return;
      commit(
        {
          rides: get().rides.map((r): AdminRide => (r.id === id ? { ...r, status: 'cancelled' } : r)),
          // A held card payment is released when the ride is cancelled.
          payments: get().payments.map((p) => (p.rideId === id && p.status === 'pending' ? { ...p, status: 'refunded' } : p)),
        },
        `Cancelled ride ${id}`,
      );
    },

    refundPayment(id) {
      const p = get().payments.find((x) => x.id === id);
      if (!p || p.status !== 'paid') return;
      commit({ payments: get().payments.map((x) => (x.id === id ? { ...x, status: 'refunded' } : x)) }, `Refunded ${formatNaira(p.amount)} for ride ${p.rideId}`);
    },

    retryPayment(id) {
      const p = get().payments.find((x) => x.id === id);
      if (!p || p.status !== 'failed') return;
      commit({ payments: get().payments.map((x) => (x.id === id ? { ...x, status: 'paid' } : x)) }, `Retried payment ${id} for ride ${p.rideId}`);
    },

    savePromotion(input, id) {
      const code = input.code.trim().toUpperCase();
      const { promotions } = get();
      if (promotions.some((p) => p.code === code && p.id !== id)) return { ok: false, error: `The code ${code} is already in use.` };

      if (id) {
        const existing = promotions.find((p) => p.id === id);
        if (!existing) return { ok: false, error: 'This promotion no longer exists.' };
        if (input.maxUses < existing.used) return { ok: false, error: `Max uses can’t be below the ${existing.used} already used.` };
        commit({ promotions: promotions.map((p) => (p.id === id ? { ...p, ...input, code } : p)) }, `Updated promotion ${code}`);
      } else {
        const created: Promotion = { ...input, code, id: `PR-${Date.now().toString(36)}`, used: 0, paused: false };
        commit({ promotions: [created, ...promotions] }, `Created promotion ${code}`);
      }
      return { ok: true };
    },

    togglePromoPaused(id) {
      const promo = get().promotions.find((p) => p.id === id);
      if (!promo) return;
      commit({ promotions: get().promotions.map((p) => (p.id === id ? { ...p, paused: !p.paused } : p)) }, `${promo.paused ? 'Resumed' : 'Paused'} promotion ${promo.code}`);
    },

    deletePromotion(id) {
      const promo = get().promotions.find((p) => p.id === id);
      if (!promo) return;
      commit({ promotions: get().promotions.filter((p) => p.id !== id) }, `Deleted promotion ${promo.code}`);
    },

    updateSettings: (settings) => commit({ settings }, 'Updated platform settings'),

    async resetDemo() {
      set({ ...(await adminApi.reset()), loaded: true });
    },
  };
});
