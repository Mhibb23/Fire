import { useEffect, useState } from 'react';
import { useTrip } from '../context/TripContext';
import { currentAndNextSegment, placeById } from '../lib/selectors';
import { currentPlaceId } from '../lib/nowPlace';
import { formatDateFull, formatTime, offsetWords } from '../lib/time';
import type { Segment } from '../lib/types';

export function NowView() {
  const { trip } = useTrip();
  const [now, setNow] = useState(() => new Date());

  useEffect(() => {
    const id = setInterval(() => setNow(new Date()), 30_000);
    return () => clearInterval(id);
  }, []);

  if (!trip) return null;

  const placeId = currentPlaceId(trip, now);
  const place = placeId ? placeById(trip, placeId) : undefined;
  const placeTz = place?.timezone ?? trip.homeTimezone;
  const { current, next } = currentAndNextSegment(trip, now);

  const urgentMust = trip.musts
    .filter((m) => !m.done)
    .filter((m) => !m.opensAt || Date.parse(m.opensAt) <= now.getTime())
    .filter((m) => {
      const diff = Date.parse(m.dueAt) - now.getTime();
      return diff >= -60 * 60_000 && diff <= 48 * 60 * 60_000;
    })
    .sort((a, b) => Date.parse(a.dueAt) - Date.parse(b.dueAt))[0];

  return (
    <div className="app-view">
      <h1 style={{ marginBottom: 4 }}>{trip.title}</h1>
      <p className="label">{formatDateFull(now.toISOString(), placeTz)}</p>

      <div className="card" style={{ marginTop: 16 }}>
        <div className="label">Right now</div>
        <div style={{ fontSize: 34, fontFamily: 'var(--font-display)', margin: '4px 0' }}>
          {place?.name ?? 'Home'}
        </div>
        <div className="row" style={{ marginTop: 10 }}>
          <div>
            <div className="label">Local time</div>
            <div className="mono" style={{ fontSize: 24 }}>
              {formatTime(now.toISOString(), placeTz)}
            </div>
          </div>
          <div>
            <div className="label">Home time</div>
            <div className="mono" style={{ fontSize: 24 }}>
              {formatTime(now.toISOString(), trip.homeTimezone)}
            </div>
          </div>
        </div>
        <div style={{ marginTop: 8, fontSize: 14, color: 'var(--color-text-dim)' }}>
          {offsetWords(trip.homeTimezone, placeTz, now)}
        </div>
      </div>

      <SegmentBlock label="Now" segment={current} placeTz={placeTz} trip={trip} />
      <SegmentBlock label="Next" segment={next} placeTz={placeTz} trip={trip} />

      {urgentMust && (
        <div className="card status-attention" style={{ borderColor: 'var(--color-attention)' }}>
          <span aria-hidden="true">⚠</span> {urgentMust.title} — due{' '}
          {formatTime(urgentMust.dueAt, placeTz)} {formatDateFull(urgentMust.dueAt, placeTz)}
        </div>
      )}
    </div>
  );
}

function SegmentBlock({
  label,
  segment,
  placeTz,
  trip,
}: {
  label: string;
  segment: Segment | null;
  placeTz: string;
  trip: NonNullable<ReturnType<typeof useTrip>['trip']>;
}) {
  if (!segment) return null;
  const segPlace = placeById(trip, segment.placeId);
  const tz = segPlace?.timezone ?? placeTz;
  return (
    <div className="card">
      <div className="label">{label}</div>
      <div style={{ fontSize: 18, marginTop: 4 }}>{segment.title}</div>
      <div className="mono" style={{ marginTop: 4 }}>
        {formatTime(segment.start, tz)}–{formatTime(segment.end, tz)}
      </div>
    </div>
  );
}
