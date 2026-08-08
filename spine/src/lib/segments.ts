import { newId } from './id';
import type { Booking, Segment, SegmentKind, Trip } from './types';

function overlapsOrAdjacent(aStart: number, aEnd: number, bStart: number, bEnd: number): boolean {
  return aStart <= bEnd && bStart <= aEnd;
}

export type SegmentInput = {
  kind: SegmentKind;
  placeId: string;
  start: string;
  end: string;
  title: string;
};

// Consecutive stays at the same property merge into one segment with a sub-event
// marking the reference change, rather than showing as two overlapping cards.
export function mergeSegmentForBooking(trip: Trip, booking: Booking, input: SegmentInput): Segment[] {
  if (input.kind === 'stay') {
    const newStart = Date.parse(input.start);
    const newEnd = Date.parse(input.end);
    const idx = trip.segments.findIndex(
      (s) =>
        s.kind === 'stay' &&
        s.placeId === input.placeId &&
        overlapsOrAdjacent(Date.parse(s.start), Date.parse(s.end), newStart, newEnd),
    );
    if (idx !== -1) {
      const existing = trip.segments[idx];
      const mergedStart = Math.min(Date.parse(existing.start), newStart);
      const mergedEnd = Math.max(Date.parse(existing.end), newEnd);
      const boundary = newStart >= Date.parse(existing.start) ? input.start : existing.start;
      const subEvents = [...(existing.subEvents ?? [])];
      subEvents.push({ at: boundary, label: `Reference changed to ${booking.reference || booking.provider}` });
      subEvents.sort((a, b) => Date.parse(a.at) - Date.parse(b.at));
      const merged: Segment = {
        ...existing,
        start: new Date(mergedStart).toISOString(),
        end: new Date(mergedEnd).toISOString(),
        bookingIds: [...existing.bookingIds, booking.id],
        subEvents,
      };
      const next = [...trip.segments];
      next[idx] = merged;
      return next;
    }
  }

  const newSegment: Segment = {
    id: newId('seg'),
    bookingIds: [booking.id],
    kind: input.kind,
    placeId: input.placeId,
    start: input.start,
    end: input.end,
    title: input.title,
  };
  return [...trip.segments, newSegment];
}

export function removeBookingFromSegments(trip: Trip, bookingId: string): Segment[] {
  return trip.segments
    .map((s) => ({ ...s, bookingIds: s.bookingIds.filter((id) => id !== bookingId) }))
    .filter((s) => s.bookingIds.length > 0);
}
