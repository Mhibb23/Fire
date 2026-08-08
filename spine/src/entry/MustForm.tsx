import { useState } from 'react';
import { useTrip } from '../context/TripContext';
import { newId } from '../lib/id';
import { datetimeLocalToISO, isoToDatetimeLocal } from '../lib/time';

export function MustForm({ mustId }: { mustId?: string }) {
  const { trip, updateTrip } = useTrip();
  const editing = trip?.musts.find((m) => m.id === mustId);
  const tz = trip?.homeTimezone ?? 'UTC';

  const [title, setTitle] = useState(editing?.title ?? '');
  const [detail, setDetail] = useState(editing?.detail ?? '');
  const [dueAt, setDueAt] = useState(editing ? isoToDatetimeLocal(editing.dueAt, tz) : '');
  const [opensAt, setOpensAt] = useState(editing?.opensAt ? isoToDatetimeLocal(editing.opensAt, tz) : '');
  const [error, setError] = useState('');

  if (!trip) return null;

  const submit = () => {
    if (!title.trim() || !dueAt) {
      setError('Title and due date are required.');
      return;
    }
    setError('');
    updateTrip((t) => {
      const must = {
        id: editing?.id ?? newId('must'),
        title: title.trim(),
        detail: detail.trim(),
        dueAt: datetimeLocalToISO(dueAt, tz),
        opensAt: opensAt ? datetimeLocalToISO(opensAt, tz) : undefined,
        done: editing?.done ?? false,
      };
      const musts = editing ? t.musts.map((m) => (m.id === editing.id ? must : m)) : [...t.musts, must];
      return { ...t, musts };
    });
    window.location.hash = '/setup';
  };

  const remove = () => {
    if (!editing) return;
    updateTrip((t) => ({ ...t, musts: t.musts.filter((m) => m.id !== editing.id) }));
    window.location.hash = '/setup';
  };

  return (
    <div className="app-view">
      <h1>{editing ? 'Edit must' : 'Add must'}</h1>
      <div className="field">
        <label htmlFor="must-title">Title</label>
        <input id="must-title" value={title} onChange={(e) => setTitle(e.target.value)} />
      </div>
      <div className="field">
        <label htmlFor="must-detail">Detail</label>
        <textarea id="must-detail" value={detail} onChange={(e) => setDetail(e.target.value)} rows={2} />
      </div>
      <div className="row">
        <div className="field">
          <label htmlFor="must-opens">Opens at (optional)</label>
          <input id="must-opens" type="datetime-local" value={opensAt} onChange={(e) => setOpensAt(e.target.value)} />
        </div>
        <div className="field">
          <label htmlFor="must-due">Due at</label>
          <input id="must-due" type="datetime-local" value={dueAt} onChange={(e) => setDueAt(e.target.value)} />
        </div>
      </div>
      {error && <p className="status-broken">{error}</p>}
      <div style={{ display: 'flex', gap: 10 }}>
        <button type="button" onClick={submit}>
          Save
        </button>
        {editing && (
          <button type="button" onClick={remove}>
            Delete
          </button>
        )}
        <button type="button" onClick={() => (window.location.hash = '/setup')}>
          Cancel
        </button>
      </div>
    </div>
  );
}
