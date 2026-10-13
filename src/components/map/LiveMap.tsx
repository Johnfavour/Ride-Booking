'use client';

import { useEffect, useState, type ComponentType } from 'react';
import { RouteMap } from '@/features/tracking/RouteMap';
import type { LeafletMapProps } from './LeafletMap';

/**
 * Shows the trip on a real map. Leaflet is fetched on demand, so pages that never show a map
 * don't pay for it. While it loads, or if it can't, the schematic route stands in.
 */
export function LiveMap(props: LeafletMapProps) {
  const [Impl, setImpl] = useState<ComponentType<LeafletMapProps> | null>(null);

  useEffect(() => {
    let alive = true;
    import('./LeafletMap')
      .then((m) => { if (alive) setImpl(() => m.default); })
      .catch(() => { /* keep the schematic fallback */ });
    return () => { alive = false; };
  }, []);

  if (Impl) return <Impl {...props} />;
  if (props.phase === 'idle') return <div className={`skeleton ${props.heightClass ?? 'h-72'}`} aria-hidden="true" />;
  return <RouteMap phase={props.phase} progress={props.progress} label={props.label} />;
}