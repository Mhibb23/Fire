// Core data model. Three layers, kept separate: Booking (raw record),
// Segment (derived block of time/place), Chain (ordered transfer legs).

export type BookingType =
  | 'flight'
  | 'stay'
  | 'transfer'
  | 'activity'
  | 'insurance'
  | 'other';

export type BookingStatus = 'confirmed' | 'cancelled' | 'pending';

export type Booking = {
  id: string;
  type: BookingType;
  provider: string;
  reference: string;
  status: BookingStatus;
  cost?: { amount: number; currency: string };
  contractGroup: string;
  travellers: number;
  notes?: string;
  title: string;
  phone?: string;
};

export type SegmentKind = 'flight' | 'stay' | 'transfer' | 'activity';

export type Segment = {
  id: string;
  bookingIds: string[];
  kind: SegmentKind;
  placeId: string;
  start: string; // ISO 8601 with offset
  end: string; // ISO 8601 with offset
  title: string;
  subEvents?: { at: string; label: string }[];
};

export type LegMode = 'road' | 'rail' | 'sea' | 'air';

export type Leg = {
  id: string;
  mode: LegMode;
  from: string;
  to: string;
  scheduledDep: string; // ISO 8601 with offset
  durationMin: number;
  minTransferMin: number;
  flex: boolean;
  contractGroup: string | null;
  bookingId: string | null;
};

export type Chain = {
  id: string;
  title: string;
  legs: Leg[];
  arriveBy?: string;
};

export type Place = {
  id: string;
  name: string;
  lat: number;
  lng: number;
  timezone: string; // IANA
  addressLocal?: string;
};

export type Must = {
  id: string;
  title: string;
  detail: string;
  opensAt?: string;
  dueAt: string;
  done: boolean;
};

export type Trip = {
  id: string;
  title: string;
  homeTimezone: string;
  startDate: string; // ISO date, trip start
  endDate: string; // ISO date, trip end
  places: Place[];
  bookings: Booking[];
  segments: Segment[];
  chains: Chain[];
  musts: Must[];
  isSample?: boolean;
};

export const DEFAULT_MIN_TRANSFER: Record<LegMode, number> = {
  air: 45,
  sea: 30,
  rail: 30,
  road: 10,
};
