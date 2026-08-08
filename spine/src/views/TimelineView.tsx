import { useState } from 'react';
import { useTrip } from '../context/TripContext';
import { bookingsForSegment, placeById, segmentsByDay } from '../lib/selectors';
import { formatDateFull, formatTime, minutesToHoursMinutes } from '../lib/time';
import type { Segment } from '../lib/types';

const KIND_ICON: Record<Segment['kind'], string> = {
  flight: '✈',
  stay: '🛏',
  transfer: '⇄',
  activity: '◆',
};

export function TimelineView() {
  const { trip } = useTrip();
  const [openId, setOpenId] = useState<string | null>(null);

  if (!trip) return null;
  const days = segmentsByDay(trip);

  if (days.length === 0) {
    return (
      <div className="app-view">
        <h1>Timeline</h1>
        <p>No segments yet. Add bookings to build the timeline.</p>
      </div>
    );
  }

  return (
    <div className="app-view">
      <h1>Timeline</h1>
      {days.map((day, dayIdx) => {
        const prevDay = days[dayIdx - 1];
        const prevSeg = prevDay?.segments[prevDay.segments.length - 1];
        return (
          <section key={day.dayKey} style={{ marginBottom: 20 }}>
            <h2 style={{ fontSize: 16 }}>{formatDateFull(day.segments[0].start, tzFor(trip, day.segments[0]))}</h2>
            <div style={{ position: 'relative', paddingLeft: 20 }}>
              {day.segments.map((seg, i) => {
                const prior = i === 0 ? prevSeg ?? null : day.segments[i - 1];
                const gapMin = prior ? (Date.parse(seg.start) - Date.parse(prior.end)) / 60_000 : 0;
                return (
                  <div key={seg.id}>
                    {i === 0 && prior === null ? null : (
                      <RailConnector coveredMs={gapMin <= 0 ? 1 : 0} gapMin={gapMin} />
                    )}
                    <SegmentRow
                      trip={trip}
                      segment={seg}
                      open={openId === seg.id}
                      onToggle={() => setOpenId(openId === seg.id ? null : seg.id)}
                    />
                  </div>
                );
              })}
            </div>
          </section>
        );
      })}
    </div>
  );
}

function tzFor(trip: ReturnType<typeof useTrip>['trip'], seg: Segment): string {
  if (!trip) return 'UTC';
  return placeById(trip, seg.placeId)?.timezone ?? trip.homeTimezone;
}

function RailConnector({ coveredMs, gapMin }: { coveredMs: number; gapMin: number }) {
  const broken = gapMin > 0;
  return (
    <div style={{ display: 'flex', alignItems: 'center', margin: '2px 0 2px -20px', paddingLeft: 6 }}>
      <div
        style={{
          width: 2,
          height: broken ? 22 : 14,
          background: broken ? 'transparent' : 'var(--color-border)',
          borderLeft: broken ? '2px dashed var(--color-text-faint)' : 'none',
          marginLeft: 3,
        }}
        aria-hidden="true"
      />
      {broken && gapMin > 60 && (
        <span className="label" style={{ marginLeft: 8 }}>
          {minutesToHoursMinutes(gapMin)} uncovered
        </span>
      )}
      {coveredMs ? null : null}
    </div>
  );
}

function SegmentRow({
  trip,
  segment,
  open,
  onToggle,
}: {
  trip: NonNullable<ReturnType<typeof useTrip>['trip']>;
  segment: Segment;
  open: boolean;
  onToggle: () => void;
}) {
  const place = placeById(trip, segment.placeId);
  const tz = place?.timezone ?? trip.homeTimezone;
  const bookings = bookingsForSegment(trip, segment);

  return (
    <div style={{ display: 'flex', gap: 10, marginLeft: -20 }}>
      <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', width: 20 }}>
        <div
          style={{
            width: 10,
            height: 10,
            borderRadius: '50%',
            background: 'var(--color-text)',
            marginTop: 6,
          }}
          aria-hidden="true"
        />
        <div style={{ flex: 1, width: 2, background: 'var(--color-border)' }} aria-hidden="true" />
      </div>
      <button
        type="button"
        onClick={onToggle}
        className="card"
        style={{ flex: 1, textAlign: 'left', display: 'block' }}
      >
        <div style={{ display: 'flex', justifyContent: 'space-between', gap: 8 }}>
          <div>
            <span aria-hidden="true">{KIND_ICON[segment.kind]}</span> <strong>{segment.title}</strong>
          </div>
          <span className="mono">
            {formatTime(segment.start, tz)}–{formatTime(segment.end, tz)}
          </span>
        </div>
        <div className="label">{place?.name ?? 'Unknown place'}</div>
        {open && (
          <div style={{ marginTop: 10, fontSize: 14 }}>
            {bookings.map((b) => (
              <div key={b.id} style={{ marginBottom: 6 }}>
                <span className={b.status === 'cancelled' ? 'strike' : ''}>{b.title}</span>{' '}
                <span className="mono">{b.reference}</span>
              </div>
            ))}
            {segment.subEvents?.map((se, i) => (
              <div key={i} className="label" style={{ marginTop: 4 }}>
                {formatTime(se.at, tz)} — {se.label}
              </div>
            ))}
          </div>
        )}
      </button>
    </div>
  );
}
