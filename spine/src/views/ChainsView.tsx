import { useMemo, useState } from 'react';
import { useTrip } from '../context/TripContext';
import { evaluateChain } from '../lib/chainEvaluator';
import { placeById } from '../lib/selectors';
import { formatDateFull, formatTimeMs, minutesToHoursMinutes } from '../lib/time';
import type { Chain, Trip } from '../lib/types';

type SliderState = { shiftMin: number; delayMin: number };

function slackClass(slack: number | null): string {
  if (slack === null) return '';
  if (slack < 0) return 'status-broken';
  if (slack < 30) return 'status-attention';
  return 'status-fine';
}

export function ChainsView() {
  const { trip } = useTrip();
  const [sliders, setSliders] = useState<Record<string, SliderState>>({});

  if (!trip) return null;

  if (trip.chains.length === 0) {
    return (
      <div className="app-view">
        <h1>Chains</h1>
        <p>No transfer chains yet.</p>
      </div>
    );
  }

  const sorted = [...trip.chains].sort(
    (a, b) => Date.parse(a.legs[0]?.scheduledDep ?? '') - Date.parse(b.legs[0]?.scheduledDep ?? ''),
  );

  return (
    <div className="app-view">
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline' }}>
        <h1>Chains</h1>
        <a href="#/setup" style={{ fontSize: 14 }}>
          Manage trip
        </a>
      </div>
      {sorted.map((chain) => (
        <ChainCard
          key={chain.id}
          trip={trip}
          chain={chain}
          state={sliders[chain.id]}
          onChange={(s) => setSliders((prev) => ({ ...prev, [chain.id]: s }))}
        />
      ))}
    </div>
  );
}

function placeName(trip: Trip, idOrLabel: string): string {
  return placeById(trip, idOrLabel)?.name ?? idOrLabel;
}

function placeTz(trip: Trip, idOrLabel: string): string {
  return placeById(trip, idOrLabel)?.timezone ?? trip.homeTimezone;
}

function ChainCard({
  trip,
  chain,
  state,
  onChange,
}: {
  trip: Trip;
  chain: Chain;
  state: SliderState | undefined;
  onChange: (s: SliderState) => void;
}) {
  const s = state ?? { shiftMin: 0, delayMin: 0 };
  const anchorIdx = chain.legs.length >= 2 ? 1 : 0;
  const precedingIdx = anchorIdx - 1;
  const anchorLeg = chain.legs[anchorIdx];
  const precedingLeg = precedingIdx >= 0 ? chain.legs[precedingIdx] : null;

  const overrides = useMemo(() => {
    const list = [] as { legId: string; shiftMin?: number; delayMin?: number }[];
    if (anchorLeg && s.shiftMin) list.push({ legId: anchorLeg.id, shiftMin: s.shiftMin });
    if (precedingLeg && s.delayMin) list.push({ legId: precedingLeg.id, delayMin: s.delayMin });
    return list;
  }, [anchorLeg, precedingLeg, s.shiftMin, s.delayMin]);

  const result = useMemo(() => evaluateChain(chain, overrides), [chain, overrides]);
  const firstDep = chain.legs[0]?.scheduledDep;
  const firstDepTz = chain.legs[0] ? placeTz(trip, chain.legs[0].from) : trip.homeTimezone;

  return (
    <div className="card">
      <div style={{ display: 'flex', justifyContent: 'space-between', gap: 8 }}>
        <strong>{chain.title}</strong>
        <span className={result.broken ? 'pill status-broken' : 'pill status-fine'}>
          {result.broken ? 'Broken' : 'Holds'}
        </span>
      </div>
      {firstDep && <div className="label">{formatDateFull(firstDep, firstDepTz)}</div>}

      <div style={{ marginTop: 12 }}>
        {result.legs.map((leg, i) => (
          <div key={leg.id} style={{ marginBottom: 10 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between' }}>
              <span>
                {placeName(trip, leg.from)} → {placeName(trip, leg.to)}{' '}
                <span className="label">
                  ({leg.mode}
                  {leg.flex ? ', flex' : ''})
                </span>
              </span>
              <span className="mono">
                {formatTimeMs(leg.actualDep, placeTz(trip, leg.from))}–
                {formatTimeMs(leg.arrival, placeTz(trip, leg.to))}
              </span>
            </div>
            {i > 0 && (
              <div className={`mono ${slackClass(leg.slack)}`} style={{ fontSize: 13, marginTop: 2 }}>
                {leg.slack === null
                  ? 'no fixed connection — departs when you arrive'
                  : `${leg.slack < 0 ? '−' : '+'}${minutesToHoursMinutes(leg.slack)} slack${
                      leg.slack < 0 ? ' — connection missed' : ''
                    }`}
              </div>
            )}
          </div>
        ))}
      </div>

      <div className="card" style={{ background: 'var(--color-surface-raised)' }}>
        <div className="label">Last safe departure</div>
        <div className="mono" style={{ fontSize: 20 }}>
          {formatTimeMs(result.lastSafeDeparture, firstDepTz)}
        </div>
        <div style={{ marginTop: 8, display: 'flex', gap: 10, flexWrap: 'wrap', fontSize: 13 }}>
          <span className="label">
            Thinnest link: {result.thinnestSlack === Infinity ? 'n/a' : minutesToHoursMinutes(result.thinnestSlack)}
          </span>
          <span className={`label ${result.throughProtected ? '' : 'status-attention'}`}>
            {result.contractCount} contract{result.contractCount === 1 ? '' : 's'}
            {!result.throughProtected && ' — no through-protection'}
          </span>
        </div>
      </div>

      {anchorLeg && (
        <div className="field" style={{ marginTop: 14 }}>
          <label htmlFor={`shift-${chain.id}`}>
            Reschedule {placeName(trip, anchorLeg.from)} → {placeName(trip, anchorLeg.to)} by{' '}
            {s.shiftMin >= 0 ? '+' : ''}
            {s.shiftMin}min
          </label>
          <input
            id={`shift-${chain.id}`}
            type="range"
            min={-120}
            max={120}
            step={5}
            value={s.shiftMin}
            onChange={(e) => onChange({ ...s, shiftMin: Number(e.target.value) })}
          />
        </div>
      )}

      {precedingLeg && (
        <div className="field">
          <label htmlFor={`delay-${chain.id}`}>
            Delay {placeName(trip, precedingLeg.from)} → {placeName(trip, precedingLeg.to)} by {s.delayMin}min
          </label>
          <input
            id={`delay-${chain.id}`}
            type="range"
            min={0}
            max={120}
            step={5}
            value={s.delayMin}
            onChange={(e) => onChange({ ...s, delayMin: Number(e.target.value) })}
          />
        </div>
      )}
    </div>
  );
}
