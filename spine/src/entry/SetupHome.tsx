import { useTrip } from '../context/TripContext';
import { generateSampleTrip } from '../lib/sampleTrip';

export function SetupHome() {
  const { trip, clear, setTrip } = useTrip();
  if (!trip) return null;

  return (
    <div className="app-view">
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline' }}>
        <h1>Manage trip</h1>
        <a href="#/now">Done</a>
      </div>

      {trip.isSample && (
        <div className="card status-attention" style={{ borderColor: 'var(--color-attention)' }}>
          This is sample data.{' '}
          <button
            type="button"
            onClick={() => {
              if (confirm('Clear the sample trip? This removes all sample data.')) clear();
            }}
          >
            Clear sample trip
          </button>
        </div>
      )}

      <Section title="Trip">
        <RowLink href="#/setup/new-trip" label={trip.title} sub={trip.homeTimezone} />
      </Section>

      <Section title="Places" onAdd="#/setup/place">
        {trip.places.map((p) => (
          <RowLink key={p.id} href={`#/setup/place/${p.id}`} label={p.name} sub={p.timezone} />
        ))}
        {trip.places.length === 0 && <p className="label">None yet.</p>}
      </Section>

      <Section title="Bookings" onAdd="#/setup/booking">
        {trip.bookings.map((b) => (
          <RowLink
            key={b.id}
            href={`#/setup/booking/${b.id}`}
            label={b.title}
            sub={`${b.type} · ${b.status}`}
            struck={b.status === 'cancelled'}
          />
        ))}
        {trip.bookings.length === 0 && <p className="label">None yet.</p>}
      </Section>

      <Section title="Chains" onAdd="#/setup/chain">
        {trip.chains.map((c) => (
          <RowLink key={c.id} href={`#/setup/chain/${c.id}`} label={c.title} sub={`${c.legs.length} legs`} />
        ))}
        {trip.chains.length === 0 && <p className="label">None yet.</p>}
      </Section>

      <Section title="Musts" onAdd="#/setup/must">
        {trip.musts.map((m) => (
          <RowLink key={m.id} href={`#/setup/must/${m.id}`} label={m.title} sub={m.done ? 'Done' : 'Outstanding'} />
        ))}
        {trip.musts.length === 0 && <p className="label">None yet.</p>}
      </Section>

      {!trip.isSample && trip.places.length === 0 && trip.bookings.length === 0 && (
        <button type="button" onClick={() => setTrip(generateSampleTrip())} style={{ marginTop: 12 }}>
          Load sample trip instead
        </button>
      )}
    </div>
  );
}

function Section({ title, onAdd, children }: { title: string; onAdd?: string; children: React.ReactNode }) {
  return (
    <section style={{ marginTop: 22 }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <h2 style={{ fontSize: 16, margin: 0 }}>{title}</h2>
        {onAdd && (
          <a href={onAdd} style={{ fontSize: 14 }}>
            + Add
          </a>
        )}
      </div>
      <div style={{ marginTop: 8 }}>{children}</div>
    </section>
  );
}

function RowLink({ href, label, sub, struck }: { href: string; label: string; sub: string; struck?: boolean }) {
  return (
    <a href={href} className="card" style={{ display: 'block', textDecoration: 'none' }}>
      <div className={struck ? 'strike' : ''}>{label}</div>
      <div className="label">{sub}</div>
    </a>
  );
}
