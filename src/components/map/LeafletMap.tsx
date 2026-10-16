'use client';

import 'leaflet/dist/leaflet.css';
import L from 'leaflet';
import { useEffect, useMemo, useRef, useState } from 'react';
import {
  carPosition,
  showsDriver,
  startPointFor,
  type LatLng,
} from '@/lib/geo';
import { fetchRoute } from '@/lib/routing';
import type { Phase } from '@/lib/tracking';
import type { Place } from '@/types/booking';

export interface LeafletMapProps {
  pickup: Place;
  destination: Place;
  phase: Phase;
  /** 0 to 1 progress within the current phase */
  progress: number;
  /** Seeds the driver's starting point so it stays the same for a given ride */
  routeKey?: string;
  label?: string;
  heightClass?: string;
}

const dot = (fill: string, size = 20) =>
  L.divIcon({
    className: '',
    iconSize: [size, size],
    iconAnchor: [size / 2, size / 2],
    html: `<span style="display:block;width:${size}px;height:${size}px;border-radius:50%;background:${fill};border:4px solid #f5b544;box-shadow:0 0 0 2px rgba(11,20,36,.85)"></span>`,
  });

const carIcon = L.divIcon({
  className: '',
  iconSize: [34, 34],
  iconAnchor: [17, 17],
  html: '<span style="display:flex;align-items:center;justify-content:center;width:34px;height:34px;border-radius:50%;background:#dce5f2;border:2px solid #0b1424;font-size:18px;box-shadow:0 2px 8px rgba(0,0,0,.5)">🚗</span>',
});

/** An OpenStreetMap view of the trip. Loaded on demand by LiveMap, so Leaflet stays out of the main bundle. */
export default function LeafletMap({
  pickup,
  destination,
  phase,
  progress,
  routeKey,
  label,
  heightClass = 'h-72',
}: LeafletMapProps) {
  const el = useRef<HTMLDivElement>(null);
  const mapRef = useRef<L.Map | null>(null);
  const layersRef = useRef<L.LayerGroup | null>(null);
  const carRef = useRef<L.Marker | null>(null);

  // Store the fetched route together with the coordinates it belongs to.
  const [routeResult, setRouteResult] = useState<{
    key: string;
    path: LatLng[];
  } | null>(null);

  const from = useMemo<LatLng>(
    () => [pickup.lat, pickup.lon],
    [pickup.lat, pickup.lon],
  );

  const to = useMemo<LatLng>(
    () => [destination.lat, destination.lon],
    [destination.lat, destination.lon],
  );

  const requestKey = `${from[0]},${from[1]}:${to[0]},${to[1]}`;

  // Keep the existing driver starting-point logic.
  const start = useMemo(
    () => startPointFor(routeKey ?? `${from[0]},${from[1]}`, from),
    [routeKey, from],
  );

  // Use the fetched route only when it matches the current pickup and destination.
  const path = useMemo(
    () =>
      routeResult?.key === requestKey
        ? routeResult.path
        : [from, to],
    [routeResult, requestKey, from, to],
  );

  // Keep the existing driver visibility logic.
  const driverVisible = showsDriver(phase);

  // Create the map once, and clean it up on unmount.
  useEffect(() => {
    if (!el.current) return;

    const map = L.map(el.current, {
      scrollWheelZoom: false,
    }).setView(from, 13);

    L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {
      maxZoom: 19,
      attribution:
        '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors',
    }).addTo(map);

    layersRef.current = L.layerGroup().addTo(map);
    mapRef.current = map;

    // Keep Leaflet's dimensions current when the layout changes.
    const ro =
      typeof ResizeObserver === 'undefined'
        ? null
        : new ResizeObserver(() => map.invalidateSize());

    ro?.observe(el.current);

    return () => {
      ro?.disconnect();
      map.remove();
      mapRef.current = null;
      layersRef.current = null;
      carRef.current = null;
    };

    // `from` only centres the map at creation; the layers effect handles later changes.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Fetch road geometry for the current pickup and destination.
  useEffect(() => {
    const ctrl = new AbortController();

    fetchRoute(from, to, ctrl.signal)
      .then((result) => {
        if (!ctrl.signal.aborted) {
          setRouteResult({
            key: requestKey,
            path: result,
          });
        }
      })
      .catch((error: unknown) => {
        if (
          !ctrl.signal.aborted &&
          error instanceof Error &&
          error.name !== 'AbortError'
        ) {
          console.error('Failed to fetch route:', error);
        }
      });

    return () => ctrl.abort();
  }, [from, to, requestKey]);

  // Draw the route and markers, and frame them.
  useEffect(() => {
    const map = mapRef.current;
    const layers = layersRef.current;

    if (!map || !layers) return;

    layers.clearLayers();

    if (driverVisible) {
      L.polyline([start, from], {
        color: '#8fa1bf',
        weight: 3,
        dashArray: '4 8',
      }).addTo(layers);
    }

    L.polyline(path, {
      color: '#f5b544',
      weight: 5,
      opacity: 0.9,
    }).addTo(layers);

    L.marker(from, {
      icon: dot('#f5b544'),
      title: 'Pickup',
      keyboard: false,
    }).addTo(layers);

    L.marker(to, {
      icon: dot('#0b1424'),
      title: 'Destination',
      keyboard: false,
    }).addTo(layers);

    const points = driverVisible ? [start, ...path] : path;

    map.fitBounds(L.latLngBounds(points), {
      padding: [28, 28],
      maxZoom: 16,
      animate: false,
    });
  }, [path, from, to, start, driverVisible]);

  // Move the car without recreating the marker unnecessarily.
  useEffect(() => {
    const map = mapRef.current;

    if (!map) return;

    const pos = carPosition(phase, progress, start, from, path);

    if (!pos) {
      carRef.current?.remove();
      carRef.current = null;
      return;
    }

    if (!carRef.current) {
      carRef.current = L.marker(pos, {
        icon: carIcon,
        interactive: false,
        keyboard: false,
        zIndexOffset: 1000,
      }).addTo(map);
    } else {
      carRef.current.setLatLng(pos);
    }
  }, [phase, progress, start, from, path]);

  return (
    <div
      ref={el}
      role="region"
      aria-label={
        label ??
        `Map of the route from ${pickup.label} to ${destination.label}`
      }
      className={`dark-map ${heightClass} w-full overflow-hidden rounded-xl`}
    />
  );
}

