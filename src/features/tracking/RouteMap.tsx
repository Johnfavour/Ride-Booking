import { APPROACH, TRIP, carState, pathD, type Phase } from '@/lib/tracking';

const LABEL: Record<Phase, string> = {
  idle: 'Route preview',
  searching: 'Searching for a driver',
  assigned: 'Driver assigned, not yet moving',
  arriving: 'Driver heading to your pickup',
  in_trip: 'Driver taking you to your destination',
  completed: 'You have arrived',
  cancelled: 'Ride cancelled',
};

/** Schematic route (not a real map). A live map can replace this component later. */
export function RouteMap({ phase, progress, label }: { phase: Phase; progress: number; label?: string }) {
  const car = carState(phase, progress);
  const pickup = TRIP[0];
  const dest = TRIP[3];

  return (
    <svg viewBox="0 0 600 300" role="img" aria-label={`Schematic route. ${label ?? LABEL[phase]}.`} className="h-auto w-full rounded-xl bg-raised/60">
      <g stroke="#2a3a57" strokeWidth="1">
        {[100, 200, 300, 400, 500].map((x) => <line key={`v${x}`} x1={x} y1="0" x2={x} y2="300" />)}
        {[75, 150, 225].map((y) => <line key={`h${y}`} x1="0" y1={y} x2="600" y2={y} />)}
      </g>
      <path d={pathD(APPROACH)} fill="none" stroke="#8fa1bf" strokeWidth="3" strokeDasharray="3 8" strokeLinecap="round" />
      <path d={pathD(TRIP)} fill="none" stroke="#f5b544" strokeWidth="4" strokeLinecap="round" />

      <circle cx={pickup.x} cy={pickup.y} r="8" fill="#f5b544" />
      <text x={pickup.x + 14} y={pickup.y + 24} fill="#8fa1bf" fontSize="13">Pickup</text>
      <circle cx={dest.x} cy={dest.y} r="8" fill="#0b1424" stroke="#f5b544" strokeWidth="4" />
      <text x={dest.x - 70} y={dest.y - 16} fill="#8fa1bf" fontSize="13">Destination</text>

      {car && (
        <g transform={`translate(${car.x} ${car.y}) rotate(${car.angle})`}>
          <rect x="-14" y="-8" width="28" height="16" rx="5" fill="#dce5f2" stroke="#0b1424" strokeWidth="2" />
          <rect x="2" y="-6" width="7" height="12" rx="2" fill="#0b1424" />
        </g>
      )}
    </svg>
  );
}
