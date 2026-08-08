import { useState } from 'react';
import { useTrip } from '../context/TripContext';
import { newId } from '../lib/id';
import { datetimeLocalToISO, isoToDatetimeLocal } from '../lib/time';
import { DEFAULT_MIN_TRANSFER } from '../lib/types';
import type { Leg, LegMode } from '../lib/types';

const MODES: LegMode[] = ['air', 'sea', 'rail', 'road'];

function blankLeg(fromPlace: string, tz: string): Leg {
  return {
    id: newId('leg'),
    mode: 'air',
    from: fromPlace,
    to: '',
    scheduledDep: datetimeLocalToISO(isoToDatetimeLocal(new Date().toISOString(), tz), tz),
    durationMin: 60,
    minTransferMin: DEFAULT_MIN_TRANSFER.air,
    flex: false,
    contractGroup: null,
    bookingId: null,
  };
}

export function ChainForm({ chainId }: { chainId?: string }) {
  const { trip, updateTrip } = useTrip();
  const editing = trip?.chains.find((c) => c.id === chainId);

  const [title, setTitle] = useState(editing?.title ?? '');
  const [legs, setLegs] = useState<Leg[]>(editing?.legs ?? []);

  if (!trip) return null;

  const addLeg = () => {
    const lastTo = legs[legs.length - 1]?.to ?? trip.places[0]?.id ?? '';
    setLegs([...legs, blankLeg(lastTo, trip.homeTimezone)]);
  };

  const updateLeg = (id: string, patch: Partial<Leg>) => {
    setLegs(legs.map((l) => (l.id === id ? { ...l, ...patch } : l)));
  };

  const removeLeg = (id: string) => setLegs(legs.filter((l) => l.id !== id));

  const submit = () => {
    if (!title.trim() || legs.length === 0) return;
    updateTrip((t) => {
      const chain = { id: editing?.id ?? newId('chain'), title: title.trim(), legs };
      const chains = editing ? t.chains.map((c) => (c.id === editing.id ? chain : c)) : [...t.chains, chain];
      return { ...t, chains };
    });
    window.location.hash = '/setup';
  };

  const remove = () => {
    if (!editing) return;
    updateTrip((t) => ({ ...t, chains: t.chains.filter((c) => c.id !== editing.id) }));
    window.location.hash = '/setup';
  };

  return (
    <div className="app-view">
      <h1>{editing ? 'Edit chain' : 'Build chain'}</h1>
      <div className="field">
        <label htmlFor="chain-title">Title</label>
        <input id="chain-title" value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Bangkok → Koh Samui transfer" />
      </div>

      {legs.map((leg, i) => {
        const fromTz = trip.places.find((p) => p.id === leg.from)?.timezone ?? trip.homeTimezone;
        return (
          <div key={leg.id} className="card">
            <div className="label">Leg {i + 1}</div>
            <div className="row">
              <div className="field">
                <label htmlFor={`leg-mode-${leg.id}`}>Mode</label>
                <select
                  id={`leg-mode-${leg.id}`}
                  value={leg.mode}
                  onChange={(e) => {
                    const mode = e.target.value as LegMode;
                    updateLeg(leg.id, { mode, minTransferMin: DEFAULT_MIN_TRANSFER[mode] });
                  }}
                >
                  {MODES.map((m) => (
                    <option key={m} value={m}>
                      {m}
                    </option>
                  ))}
                </select>
              </div>
              <div className="field">
                <label>
                  <input
                    type="checkbox"
                    checked={leg.flex}
                    onChange={(e) => updateLeg(leg.id, { flex: e.target.checked })}
                  />{' '}
                  Flex (departs when ready)
                </label>
              </div>
            </div>
            <div className="row">
              <div className="field">
                <label htmlFor={`leg-from-${leg.id}`}>From</label>
                <select id={`leg-from-${leg.id}`} value={leg.from} onChange={(e) => updateLeg(leg.id, { from: e.target.value })}>
                  <option value="">Select place</option>
                  {trip.places.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.name}
                    </option>
                  ))}
                </select>
              </div>
              <div className="field">
                <label htmlFor={`leg-to-${leg.id}`}>To</label>
                <select id={`leg-to-${leg.id}`} value={leg.to} onChange={(e) => updateLeg(leg.id, { to: e.target.value })}>
                  <option value="">Select place</option>
                  {trip.places.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.name}
                    </option>
                  ))}
                </select>
              </div>
            </div>
            <div className="row">
              <div className="field">
                <label htmlFor={`leg-dep-${leg.id}`}>Scheduled departure</label>
                <input
                  id={`leg-dep-${leg.id}`}
                  type="datetime-local"
                  value={isoToDatetimeLocal(leg.scheduledDep, fromTz)}
                  onChange={(e) => updateLeg(leg.id, { scheduledDep: datetimeLocalToISO(e.target.value, fromTz) })}
                />
              </div>
              <div className="field">
                <label htmlFor={`leg-duration-${leg.id}`}>Duration (min)</label>
                <input
                  id={`leg-duration-${leg.id}`}
                  type="number"
                  value={leg.durationMin}
                  onChange={(e) => updateLeg(leg.id, { durationMin: Number(e.target.value) })}
                />
              </div>
            </div>
            <div className="row">
              <div className="field">
                <label htmlFor={`leg-transfer-${leg.id}`}>Min transfer (min)</label>
                <input
                  id={`leg-transfer-${leg.id}`}
                  type="number"
                  value={leg.minTransferMin}
                  onChange={(e) => updateLeg(leg.id, { minTransferMin: Number(e.target.value) })}
                />
              </div>
              <div className="field">
                <label htmlFor={`leg-contract-${leg.id}`}>Contract group</label>
                <input
                  id={`leg-contract-${leg.id}`}
                  value={leg.contractGroup ?? ''}
                  onChange={(e) => updateLeg(leg.id, { contractGroup: e.target.value || null })}
                />
              </div>
            </div>
            <button type="button" onClick={() => removeLeg(leg.id)}>
              Remove leg
            </button>
          </div>
        );
      })}

      <button type="button" onClick={addLeg}>
        Add leg
      </button>

      <div style={{ display: 'flex', gap: 10, marginTop: 16 }}>
        <button type="button" onClick={submit}>
          Save
        </button>
        {editing && (
          <button type="button" onClick={remove}>
            Delete chain
          </button>
        )}
        <button type="button" onClick={() => (window.location.hash = '/setup')}>
          Cancel
        </button>
      </div>
    </div>
  );
}
