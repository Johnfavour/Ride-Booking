import type { Place } from '@/types/booking';
import { shortLabel } from './format';

const BASE = 'https://nominatim.openstreetmap.org';

interface NominatimItem {
  display_name: string;
  lat: string;
  lon: string;
}

const toPlace = (d: NominatimItem): Place => ({
  label: shortLabel(d.display_name),
  address: d.display_name,
  lat: Number(d.lat),
  lon: Number(d.lon),
});

/** Free OSM geocoder. Keep calls debounced: the public instance allows ~1 request/second. */
export async function searchPlaces(query: string, signal?: AbortSignal): Promise<Place[]> {
  const res = await fetch(`${BASE}/search?format=jsonv2&limit=5&q=${encodeURIComponent(query)}`, { signal });
  if (!res.ok) throw new Error('Location search is unavailable right now.');
  return ((await res.json()) as NominatimItem[]).map(toPlace);
}

export async function reversePlace(lat: number, lon: number, signal?: AbortSignal): Promise<Place> {
  const res = await fetch(`${BASE}/reverse?format=jsonv2&lat=${lat}&lon=${lon}`, { signal });
  if (!res.ok) throw new Error('Could not find your address.');
  const data = (await res.json()) as NominatimItem;
  return { ...toPlace(data), lat, lon };
}
