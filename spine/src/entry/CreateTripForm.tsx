import { useState } from 'react';
import { useTrip } from '../context/TripContext';
import { TimezoneSelect } from './TimezoneSelect';
import { newId } from '../lib/id';
import { datetimeLocalToISO, isoToDatetimeLocal } from '../lib/time';

export function CreateTripForm() {
  const { trip, setTrip, updateTrip } = useTrip();
  const editing = !!trip;

  const [title, setTitle] = useState(trip?.title ?? '');
  const [homeTimezone, setHomeTimezone] = useState(trip?.homeTimezone ?? 'UTC');
  const [startDate, setStartDate] = useState(
    trip ? isoToDatetimeLocal(trip.startDate, trip.homeTimezone).slice(0, 10) : '',
  );
  const [endDate, setEndDate] = useState(
    trip ? isoToDatetimeLocal(trip.endDate, trip.homeTimezone).slice(0, 10) : '',
  );

  const submit = () => {
    if (!title.trim() || !homeTimezone) return;
    const startISO = datetimeLocalToISO(`${startDate || '2026-01-01'}T00:00`, homeTimezone);
    const endISO = datetimeLocalToISO(`${endDate || startDate || '2026-01-01'}T23:59`, homeTimezone);

    if (editing) {
      updateTrip((t) => ({ ...t, title, homeTimezone, startDate: startISO, endDate: endISO }));
    } else {
      setTrip({
        id: newId('trip'),
        title,
        homeTimezone,
        startDate: startISO,
        endDate: endISO,
        places: [],
        bookings: [],
        segments: [],
        chains: [],
        musts: [],
      });
    }
    window.location.hash = '/setup';
  };

  return (
    <div className="app-view">
      <h1>{editing ? 'Trip details' : 'Create trip'}</h1>
      <div className="field">
        <label htmlFor="trip-title">Title</label>
        <input id="trip-title" value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Thailand 2026" />
      </div>
      <div className="field">
        <label htmlFor="trip-tz">Home timezone</label>
        <TimezoneSelect id="trip-tz" value={homeTimezone} onChange={setHomeTimezone} />
      </div>
      <div className="row">
        <div className="field">
          <label htmlFor="trip-start">Start date</label>
          <input id="trip-start" type="date" value={startDate} onChange={(e) => setStartDate(e.target.value)} />
        </div>
        <div className="field">
          <label htmlFor="trip-end">End date</label>
          <input id="trip-end" type="date" value={endDate} onChange={(e) => setEndDate(e.target.value)} />
        </div>
      </div>
      <div style={{ display: 'flex', gap: 10 }}>
        <button type="button" onClick={submit}>
          {editing ? 'Save' : 'Create trip'}
        </button>
        {editing && (
          <button type="button" onClick={() => (window.location.hash = '/setup')}>
            Cancel
          </button>
        )}
      </div>
    </div>
  );
}
