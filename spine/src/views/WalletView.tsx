import { useTrip } from '../context/TripContext';
import type { Booking, BookingType } from '../lib/types';

const TYPE_LABEL: Record<BookingType, string> = {
  flight: 'Flights',
  stay: 'Stays',
  transfer: 'Transfers',
  activity: 'Activities',
  insurance: 'Insurance',
  other: 'Other',
};

const TYPE_ORDER: BookingType[] = ['flight', 'stay', 'transfer', 'activity', 'insurance', 'other'];

export function WalletView() {
  const { trip } = useTrip();
  if (!trip) return null;

  const grouped = new Map<BookingType, Booking[]>();
  for (const b of trip.bookings) {
    const list = grouped.get(b.type) ?? [];
    list.push(b);
    grouped.set(b.type, list);
  }

  return (
    <div className="app-view">
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline' }}>
        <h1>Wallet</h1>
        <a href="#/setup" style={{ fontSize: 14 }}>
          Manage trip
        </a>
      </div>

      {TYPE_ORDER.filter((t) => grouped.has(t)).map((type) => (
        <section key={type} style={{ marginBottom: 20 }}>
          <h2 style={{ fontSize: 16 }}>{TYPE_LABEL[type]}</h2>
          {grouped.get(type)!.map((b) => (
            <BookingCard key={b.id} booking={b} />
          ))}
        </section>
      ))}

      {trip.bookings.length === 0 && <p>No bookings yet.</p>}

      <section>
        <h2 style={{ fontSize: 16 }}>Places</h2>
        {Date.now() < Date.parse(trip.startDate) && (
          <div className="card">
            While you still have signal, download your destination areas in your map app.
            Offline map data only gives driving directions — everything else here works without it.
          </div>
        )}
        {trip.places.map((place) => (
          <div key={place.id} className="card">
            <strong className={place.name ? '' : 'strike'}>{place.name}</strong>
            <div className="label">{place.timezone}</div>
            <div style={{ marginTop: 8 }}>
              <a
                href={`https://maps.google.com/?q=${place.lat},${place.lng}`}
                target="_blank"
                rel="noreferrer"
              >
                Open in Maps
              </a>
            </div>
            {place.addressLocal && (
              <div className="mono" style={{ marginTop: 8, whiteSpace: 'pre-wrap', userSelect: 'all' }}>
                {place.addressLocal}
              </div>
            )}
          </div>
        ))}
        {trip.places.length === 0 && <p>No places yet.</p>}
      </section>
    </div>
  );
}

function BookingCard({ booking }: { booking: Booking }) {
  const cancelled = booking.status === 'cancelled';
  return (
    <div className="card">
      <div style={{ display: 'flex', justifyContent: 'space-between', gap: 8 }}>
        <strong className={cancelled ? 'strike' : ''}>{booking.title}</strong>
        {cancelled && <span className="pill status-broken">Cancelled</span>}
        {!cancelled && booking.status === 'pending' && <span className="pill status-attention">Pending</span>}
      </div>
      <div className={cancelled ? 'strike' : ''} style={{ marginTop: 4 }}>
        {booking.provider}
      </div>
      <div className="mono" style={{ marginTop: 4 }}>
        {booking.reference || '—'}
      </div>
      <div style={{ display: 'flex', gap: 10, marginTop: 8, flexWrap: 'wrap', fontSize: 13 }}>
        <span className="label">{booking.contractGroup}</span>
        {booking.cost && (
          <span className="mono">
            {booking.cost.amount} {booking.cost.currency}
          </span>
        )}
        <span className="label">
          {booking.travellers} traveller{booking.travellers === 1 ? '' : 's'}
        </span>
      </div>
      {booking.phone && (
        <div style={{ marginTop: 8 }}>
          <a href={`tel:${booking.phone.replace(/[^+\d]/g, '')}`} className="mono">
            {booking.phone}
          </a>
        </div>
      )}
      {booking.notes && (
        <div style={{ marginTop: 8, fontSize: 14, color: 'var(--color-text-dim)' }}>{booking.notes}</div>
      )}
    </div>
  );
}
