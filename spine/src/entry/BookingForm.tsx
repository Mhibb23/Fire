import { useState } from 'react';
import { useTrip } from '../context/TripContext';
import { newId } from '../lib/id';
import { mergeSegmentForBooking, removeBookingFromSegments } from '../lib/segments';
import { datetimeLocalToISO } from '../lib/time';
import type { Booking, BookingStatus, BookingType, SegmentKind } from '../lib/types';

const TYPES: BookingType[] = ['flight', 'stay', 'transfer', 'activity', 'insurance', 'other'];
const SEGMENT_KIND_FOR_TYPE: Partial<Record<BookingType, SegmentKind>> = {
  flight: 'flight',
  stay: 'stay',
  transfer: 'transfer',
  activity: 'activity',
};

export function BookingForm({ bookingId }: { bookingId?: string }) {
  const { trip, updateTrip } = useTrip();
  const editing = trip?.bookings.find((b) => b.id === bookingId);

  const [type, setType] = useState<BookingType>(editing?.type ?? 'flight');
  const [title, setTitle] = useState(editing?.title ?? '');
  const [provider, setProvider] = useState(editing?.provider ?? '');
  const [reference, setReference] = useState(editing?.reference ?? '');
  const [status, setStatus] = useState<BookingStatus>(editing?.status ?? 'confirmed');
  const [contractGroup, setContractGroup] = useState(editing?.contractGroup ?? '');
  const [travellers, setTravellers] = useState(editing?.travellers ?? 1);
  const [amount, setAmount] = useState(editing?.cost?.amount?.toString() ?? '');
  const [currency, setCurrency] = useState(editing?.cost?.currency ?? '');
  const [phone, setPhone] = useState(editing?.phone ?? '');
  const [notes, setNotes] = useState(editing?.notes ?? '');

  const [placeId, setPlaceId] = useState('');
  const [start, setStart] = useState('');
  const [end, setEnd] = useState('');
  const [error, setError] = useState('');

  if (!trip) return null;

  const submit = () => {
    if (!title.trim()) {
      setError('Title is required.');
      return;
    }
    setError('');

    const booking: Booking = {
      id: editing?.id ?? newId('booking'),
      type,
      title: title.trim(),
      provider: provider.trim(),
      reference: reference.trim(),
      status,
      contractGroup: contractGroup.trim(),
      travellers: Number(travellers) || 1,
      cost: amount ? { amount: Number(amount), currency: currency.trim() || 'GBP' } : undefined,
      phone: phone.trim() || undefined,
      notes: notes.trim() || undefined,
    };

    updateTrip((t) => {
      const bookings = editing
        ? t.bookings.map((b) => (b.id === editing.id ? booking : b))
        : [...t.bookings, booking];

      let segments = t.segments;
      const segKind = SEGMENT_KIND_FOR_TYPE[type];
      if (segKind && placeId && start && end) {
        const place = t.places.find((p) => p.id === placeId);
        const tz = place?.timezone ?? t.homeTimezone;
        segments = mergeSegmentForBooking({ ...t, segments }, booking, {
          kind: segKind,
          placeId,
          start: datetimeLocalToISO(start, tz),
          end: datetimeLocalToISO(end, tz),
          title: title.trim(),
        });
      }

      return { ...t, bookings, segments };
    });
    window.location.hash = '/setup';
  };

  const remove = () => {
    if (!editing) return;
    updateTrip((t) => ({
      ...t,
      bookings: t.bookings.filter((b) => b.id !== editing.id),
      segments: removeBookingFromSegments(t, editing.id),
    }));
    window.location.hash = '/setup';
  };

  return (
    <div className="app-view">
      <h1>{editing ? 'Edit booking' : 'Add booking'}</h1>
      <div className="field">
        <label htmlFor="bk-type">Type</label>
        <select id="bk-type" value={type} onChange={(e) => setType(e.target.value as BookingType)}>
          {TYPES.map((t) => (
            <option key={t} value={t}>
              {t}
            </option>
          ))}
        </select>
      </div>
      <div className="field">
        <label htmlFor="bk-title">Title</label>
        <input id="bk-title" value={title} onChange={(e) => setTitle(e.target.value)} />
      </div>
      <div className="row">
        <div className="field">
          <label htmlFor="bk-provider">Provider</label>
          <input id="bk-provider" value={provider} onChange={(e) => setProvider(e.target.value)} />
        </div>
        <div className="field">
          <label htmlFor="bk-reference">Reference</label>
          <input id="bk-reference" value={reference} onChange={(e) => setReference(e.target.value)} className="mono" />
        </div>
      </div>
      <div className="row">
        <div className="field">
          <label htmlFor="bk-status">Status</label>
          <select id="bk-status" value={status} onChange={(e) => setStatus(e.target.value as BookingStatus)}>
            <option value="confirmed">Confirmed</option>
            <option value="pending">Pending</option>
            <option value="cancelled">Cancelled</option>
          </select>
        </div>
        <div className="field">
          <label htmlFor="bk-contract">Contract group</label>
          <input id="bk-contract" value={contractGroup} onChange={(e) => setContractGroup(e.target.value)} />
        </div>
      </div>
      <div className="row">
        <div className="field">
          <label htmlFor="bk-amount">Cost amount</label>
          <input id="bk-amount" type="number" value={amount} onChange={(e) => setAmount(e.target.value)} />
        </div>
        <div className="field">
          <label htmlFor="bk-currency">Currency</label>
          <input id="bk-currency" value={currency} onChange={(e) => setCurrency(e.target.value)} placeholder="GBP" />
        </div>
        <div className="field">
          <label htmlFor="bk-travellers">Travellers</label>
          <input
            id="bk-travellers"
            type="number"
            min={1}
            value={travellers}
            onChange={(e) => setTravellers(Number(e.target.value))}
          />
        </div>
      </div>
      <div className="field">
        <label htmlFor="bk-phone">Phone</label>
        <input id="bk-phone" value={phone} onChange={(e) => setPhone(e.target.value)} placeholder="+66 2 234 5678" />
      </div>
      <div className="field">
        <label htmlFor="bk-notes">Notes</label>
        <textarea id="bk-notes" value={notes} onChange={(e) => setNotes(e.target.value)} rows={2} />
      </div>

      {SEGMENT_KIND_FOR_TYPE[type] && (
        <>
          <h2 style={{ fontSize: 15, marginTop: 20 }}>Timeline placement (optional)</h2>
          <div className="field">
            <label htmlFor="bk-place">Place</label>
            <select id="bk-place" value={placeId} onChange={(e) => setPlaceId(e.target.value)}>
              <option value="">Not placed on the timeline</option>
              {trip.places.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.name}
                </option>
              ))}
            </select>
          </div>
          <div className="row">
            <div className="field">
              <label htmlFor="bk-start">Start</label>
              <input id="bk-start" type="datetime-local" value={start} onChange={(e) => setStart(e.target.value)} />
            </div>
            <div className="field">
              <label htmlFor="bk-end">End</label>
              <input id="bk-end" type="datetime-local" value={end} onChange={(e) => setEnd(e.target.value)} />
            </div>
          </div>
        </>
      )}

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
