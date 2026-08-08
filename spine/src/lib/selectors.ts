import type { Booking, Place, Segment, Trip } from './types';

export function placeById(trip: Trip, id: string): Place | undefined {
  return trip.places.find((p) => p.id === id);
}

export function bookingById(trip: Trip, id: string): Booking | undefined {
  return trip.bookings.find((b) => b.id === id);
}

export function sortedSegments(trip: Trip): Segment[] {
  return [...trip.segments].sort((a, b) => Date.parse(a.start) - Date.parse(b.start));
}

export function segmentsByDay(trip: Trip): { dayKey: string; segments: Segment[] }[] {
  const segs = sortedSegments(trip);
  const map = new Map<string, Segment[]>();
  for (const seg of segs) {
    const place = placeById(trip, seg.placeId);
    const tz = place?.timezone ?? trip.homeTimezone;
    const dayKey = new Intl.DateTimeFormat('en-CA', { timeZone: tz }).format(new Date(seg.start));
    const list = map.get(dayKey) ?? [];
    list.push(seg);
    map.set(dayKey, list);
  }
  return [...map.entries()]
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([dayKey, segments]) => ({ dayKey, segments }));
}

export function currentAndNextSegment(
  trip: Trip,
  now: Date = new Date(),
): { current: Segment | null; next: Segment | null } {
  const segs = sortedSegments(trip);
  const t = now.getTime();
  let current: Segment | null = null;
  let next: Segment | null = null;
  for (const seg of segs) {
    const start = Date.parse(seg.start);
    const end = Date.parse(seg.end);
    if (t >= start && t < end) current = seg;
    if (t < start && (next === null || start < Date.parse(next.start))) {
      next = seg;
    }
  }
  return { current, next };
}

export function bookingsForSegment(trip: Trip, segment: Segment): Booking[] {
  return segment.bookingIds.map((id) => bookingById(trip, id)).filter((b): b is Booking => !!b);
}
