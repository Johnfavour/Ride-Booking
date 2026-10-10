import { create } from 'zustand';
import { DEFAULT_DRIVER, driverApi } from '@/api/driverApi';
import { completeTrip, makeRng, seedTrips } from '@/lib/driver';
import type { ActiveTrip, CompletedTrip, DriverData, DriverProfile, RideRequest } from '@/types/driver';

interface DriverState extends DriverData {
  loaded: boolean;
  /** The ride currently on offer. Not persisted: it expires in seconds. */
  request: RideRequest | null;
  load: () => Promise<void>;
  updateProfile: (p: DriverProfile) => void;
  setOnline: (online: boolean) => void;
  offer: (r: RideRequest) => void;
  expire: () => void;
  decline: () => void;
  accept: () => boolean;
  arrive: () => void;
  start: () => void;
  complete: () => CompletedTrip | undefined;
  cancelTrip: () => void;
  loadSample: () => void;
  clearHistory: () => void;
}

const snapshot = (s: DriverState): DriverData => ({
  profile: s.profile,
  online: s.online,
  history: s.history,
  stats: s.stats,
  trip: s.trip,
});

export const useDriver = create<DriverState>((set, get) => {
  /** Update state immediately, then persist through the mock API. */
  const commit = (patch: Partial<DriverState>) => {
    set(patch);
    void driverApi.save(snapshot(get()));
  };
  const setPhase = (phase: ActiveTrip['phase']) => {
    const { trip } = get();
    if (trip) commit({ trip: { ...trip, phase } });
  };

  return {
    ...DEFAULT_DRIVER,
    loaded: false,
    request: null,

    async load() {
      if (get().loaded) return;
      set({ ...(await driverApi.load()), loaded: true });
    },

    updateProfile: (profile) => commit({ profile }),
    setOnline: (online) => {
      if (get().trip) return; // can't go offline mid-trip
      commit({ online, request: online ? get().request : null });
    },

    offer(request) {
      set({ request });
      commit({ stats: { ...get().stats, offered: get().stats.offered + 1 } });
    },
    expire: () => set({ request: null }),
    decline: () => set({ request: null }),

    accept() {
      const { request, stats } = get();
      if (!request || request.expiresAt < Date.now()) {
        set({ request: null });
        return false;
      }
      commit({
        request: null,
        trip: { request, phase: 'to_pickup', acceptedAt: new Date().toISOString() },
        stats: { ...stats, accepted: stats.accepted + 1 },
      });
      return true;
    },

    arrive: () => setPhase('at_pickup'),
    start: () => setPhase('in_trip'),

    complete() {
      const { trip, history } = get();
      if (!trip) return undefined;
      const done = completeTrip(trip.request, Math.random, new Date());
      commit({ history: [done, ...history], trip: null });
      return done;
    },

    cancelTrip() {
      const { stats } = get();
      commit({ trip: null, stats: { ...stats, cancelled: stats.cancelled + 1 } });
    },

    loadSample() {
      const sample = seedTrips(makeRng(Date.now()), new Date());
      commit({ history: [...get().history, ...sample].sort((a, b) => b.completedAt.localeCompare(a.completedAt)) });
    },
    clearHistory: () => commit({ history: [], stats: { offered: 0, accepted: 0, cancelled: 0 } }),
  };
});
