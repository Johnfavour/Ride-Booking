/** Ride simulation: phases, a deterministic mock driver, and the schematic route geometry. */

export type Phase = 'idle' | 'searching' | 'assigned' | 'arriving' | 'in_trip' | 'completed' | 'cancelled';
export type ActivePhase = 'searching' | 'assigned' | 'arriving' | 'in_trip';

export const STEPS: { phase: Exclude<Phase, 'idle' | 'cancelled'>; label: string }[] = [
  { phase: 'searching', label: 'Finding a driver' },
  { phase: 'assigned', label: 'Driver assigned' },
  { phase: 'arriving', label: 'Driver arriving' },
  { phase: 'in_trip', label: 'On the way' },
  { phase: 'completed', label: 'Arrived' },
];

/** How long each phase lasts in the demo (ms). A full run is about 30 seconds. */
export const PHASE_MS: Record<ActivePhase, number> = { searching: 3000, assigned: 2500, arriving: 9000, in_trip: 14000 };

export interface Driver {
  name: string;
  vehicle: string;
  plate: string;
  rating: number;
  trips: number;
}

const NAMES = ['Chidi Okafor', 'Amina Bello', 'Tunde Adeyemi', 'Ngozi Eze', 'Ibrahim Musa', 'Funke Balogun', 'Emeka Nwosu', 'Zainab Yusuf'];
const VEHICLES = ['Toyota Corolla, silver', 'Honda Accord, black', 'Toyota Camry, white', 'Hyundai Elantra, grey', 'Kia Rio, blue'];
const LETTERS = 'ABCDEFGHJKLMNPRSTUVWXYZ';

function hash(s: string): number {
  let h = 0;
  for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) >>> 0;
  return h;
}

/** The same ride id always gets the same driver. */
export function driverFor(id: string): Driver {
  const h = hash(id);
  const l = (n: number) => LETTERS[(h >> n) % LETTERS.length];
  return {
    name: NAMES[h % NAMES.length],
    vehicle: VEHICLES[(h >> 3) % VEHICLES.length],
    plate: `${l(5)}${l(8)}${l(11)}-${100 + (h % 900)}${l(14)}${l(17)}`,
    rating: 4.5 + ((h >> 6) % 5) / 10,
    trips: 300 + (h % 2200),
  };
}

export interface Pt { x: number; y: number }
export type Segment = [Pt, Pt, Pt, Pt];

/** Schematic 600x300 map: the driver's approach to the pickup, then the trip. */
export const APPROACH: Segment = [{ x: 40, y: 60 }, { x: 40, y: 190 }, { x: 80, y: 220 }, { x: 140, y: 215 }];
export const TRIP: Segment = [{ x: 140, y: 215 }, { x: 260, y: 205 }, { x: 330, y: 70 }, { x: 520, y: 70 }];

export function cubicPoint([p0, p1, p2, p3]: Segment, t: number): Pt {
  const u = 1 - t;
  return {
    x: u ** 3 * p0.x + 3 * u * u * t * p1.x + 3 * u * t * t * p2.x + t ** 3 * p3.x,
    y: u ** 3 * p0.y + 3 * u * u * t * p1.y + 3 * u * t * t * p2.y + t ** 3 * p3.y,
  };
}

export const pathD = ([p0, p1, p2, p3]: Segment) => `M${p0.x} ${p0.y} C${p1.x} ${p1.y} ${p2.x} ${p2.y} ${p3.x} ${p3.y}`;

/** Where the car is, or null while no driver has been assigned yet. */
export function carState(phase: Phase, progress: number): (Pt & { angle: number }) | null {
  let seg: Segment;
  let t: number;
  if (phase === 'assigned') [seg, t] = [APPROACH, 0];
  else if (phase === 'arriving') [seg, t] = [APPROACH, progress];
  else if (phase === 'in_trip') [seg, t] = [TRIP, progress];
  else if (phase === 'completed') [seg, t] = [TRIP, 1];
  else return null;

  const at = cubicPoint(seg, t);
  const before = cubicPoint(seg, Math.max(0, t - 0.02));
  const after = cubicPoint(seg, Math.min(1, t + 0.02));
  return { ...at, angle: (Math.atan2(after.y - before.y, after.x - before.x) * 180) / Math.PI };
}
