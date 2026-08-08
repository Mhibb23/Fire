import type { Trip } from './types';
import { sortedSegments } from './selectors';

export function currentPlaceId(trip: Trip, now: Date = new Date()): string | null {
  const segs = sortedSegments(trip);
  const t = now.getTime();

  const inProgress = segs.find((s) => t >= Date.parse(s.start) && t < Date.parse(s.end));
  if (inProgress) return inProgress.placeId;

  const past = segs.filter((s) => Date.parse(s.end) <= t);
  if (past.length) return past[past.length - 1].placeId;

  return segs[0]?.placeId ?? null;
}
