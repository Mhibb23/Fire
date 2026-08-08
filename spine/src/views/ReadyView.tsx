import { useTrip } from '../context/TripContext';
import { formatDateFull } from '../lib/time';

export function ReadyView() {
  const { trip, updateTrip } = useTrip();
  if (!trip) return null;

  const now = Date.now();
  const visible = trip.musts
    .filter((m) => !m.done)
    .filter((m) => !m.opensAt || Date.parse(m.opensAt) <= now)
    .sort((a, b) => Date.parse(a.dueAt) - Date.parse(b.dueAt));

  const toggleDone = (id: string) => {
    updateTrip((t) => ({
      ...t,
      musts: t.musts.map((m) => (m.id === id ? { ...m, done: true } : m)),
    }));
  };

  return (
    <div className="app-view">
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline' }}>
        <h1>Ready</h1>
        <a href="#/setup" style={{ fontSize: 14 }}>
          Manage trip
        </a>
      </div>

      {visible.length === 0 ? (
        <div style={{ textAlign: 'center', marginTop: 60 }}>
          <div style={{ fontSize: 40 }} aria-hidden="true">
            ✓
          </div>
          <h2>Nothing outstanding</h2>
          <p style={{ color: 'var(--color-text-dim)' }}>Everything on your list is done.</p>
        </div>
      ) : (
        visible.map((m) => (
          <label key={m.id} className="card" style={{ display: 'flex', gap: 12, alignItems: 'flex-start' }}>
            <input
              type="checkbox"
              checked={false}
              onChange={() => toggleDone(m.id)}
              style={{ marginTop: 4, minWidth: 20, minHeight: 20 }}
            />
            <div>
              <div style={{ fontSize: 17 }}>{m.title}</div>
              <div style={{ fontSize: 14, color: 'var(--color-text-dim)', marginTop: 4 }}>{m.detail}</div>
              <div className="label" style={{ marginTop: 6 }}>
                Due {formatDateFull(m.dueAt, trip.homeTimezone)}
              </div>
            </div>
          </label>
        ))
      )}
    </div>
  );
}
