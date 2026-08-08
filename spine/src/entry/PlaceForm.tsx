import { useState } from 'react';
import { useTrip } from '../context/TripContext';
import { TimezoneSelect } from './TimezoneSelect';
import { newId } from '../lib/id';
import { parseCoordinates } from '../lib/coords';

export function PlaceForm({ placeId }: { placeId?: string }) {
  const { trip, updateTrip } = useTrip();
  const editing = trip?.places.find((p) => p.id === placeId);

  const [name, setName] = useState(editing?.name ?? '');
  const [timezone, setTimezone] = useState(editing?.timezone ?? trip?.homeTimezone ?? 'UTC');
  const [coordText, setCoordText] = useState(editing ? `${editing.lat}, ${editing.lng}` : '');
  const [addressLocal, setAddressLocal] = useState(editing?.addressLocal ?? '');
  const [error, setError] = useState('');

  if (!trip) return null;

  const submit = () => {
    const coords = parseCoordinates(coordText);
    if (!name.trim()) {
      setError('Name is required.');
      return;
    }
    if (!coords) {
      setError('Paste coordinates as "lat, lng", e.g. 13.7563, 100.5018.');
      return;
    }
    setError('');

    updateTrip((t) => {
      const place = {
        id: editing?.id ?? newId('place'),
        name: name.trim(),
        lat: coords.lat,
        lng: coords.lng,
        timezone,
        addressLocal: addressLocal.trim() || undefined,
      };
      const places = editing
        ? t.places.map((p) => (p.id === editing.id ? place : p))
        : [...t.places, place];
      return { ...t, places };
    });
    window.location.hash = '/setup';
  };

  const remove = () => {
    if (!editing) return;
    updateTrip((t) => ({ ...t, places: t.places.filter((p) => p.id !== editing.id) }));
    window.location.hash = '/setup';
  };

  return (
    <div className="app-view">
      <h1>{editing ? 'Edit place' : 'Add place'}</h1>
      <div className="field">
        <label htmlFor="place-name">Name</label>
        <input id="place-name" value={name} onChange={(e) => setName(e.target.value)} placeholder="Koh Samui" />
      </div>
      <div className="field">
        <label htmlFor="place-coords">Coordinates</label>
        <input
          id="place-coords"
          value={coordText}
          onChange={(e) => setCoordText(e.target.value)}
          placeholder="13.7563, 100.5018"
          className="mono"
        />
        <span className="label">Paste directly from a map app.</span>
      </div>
      <div className="field">
        <label htmlFor="place-tz">Timezone</label>
        <TimezoneSelect id="place-tz" value={timezone} onChange={setTimezone} />
      </div>
      <div className="field">
        <label htmlFor="place-address">Local-script address (optional)</label>
        <textarea
          id="place-address"
          value={addressLocal}
          onChange={(e) => setAddressLocal(e.target.value)}
          rows={3}
          placeholder="For showing a driver"
        />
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
