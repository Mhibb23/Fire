// Timezone-aware formatting using native Intl only — no date library.

export function tzOffsetMinutes(date: Date, timeZone: string): number {
  const dtf = new Intl.DateTimeFormat('en-US', {
    timeZone,
    hourCycle: 'h23',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
  });
  const parts: Record<string, string> = {};
  for (const p of dtf.formatToParts(date)) parts[p.type] = p.value;
  const asUTC = Date.UTC(
    Number(parts.year),
    Number(parts.month) - 1,
    Number(parts.day),
    Number(parts.hour),
    Number(parts.minute),
    Number(parts.second),
  );
  return (asUTC - date.getTime()) / 60_000;
}

export function formatTime(iso: string, timeZone: string): string {
  return new Intl.DateTimeFormat('en-GB', {
    timeZone,
    hour: '2-digit',
    minute: '2-digit',
    hourCycle: 'h23',
  }).format(new Date(iso));
}

export function formatTimeMs(ms: number, timeZone: string): string {
  return new Intl.DateTimeFormat('en-GB', {
    timeZone,
    hour: '2-digit',
    minute: '2-digit',
    hourCycle: 'h23',
  }).format(new Date(ms));
}

export function formatDateLong(iso: string, timeZone: string): string {
  return new Intl.DateTimeFormat('en-GB', {
    timeZone,
    weekday: 'short',
    day: '2-digit',
    month: 'short',
  }).format(new Date(iso));
}

export function formatDateFull(iso: string, timeZone: string): string {
  return new Intl.DateTimeFormat('en-GB', {
    timeZone,
    weekday: 'long',
    day: '2-digit',
    month: 'long',
    year: 'numeric',
  }).format(new Date(iso));
}

export function offsetWords(homeTz: string, placeTz: string, at: Date = new Date()): string {
  const diffMin = Math.round(tzOffsetMinutes(at, placeTz) - tzOffsetMinutes(at, homeTz));
  if (diffMin === 0) return 'same time as home';
  const ahead = diffMin > 0;
  const abs = Math.abs(diffMin);
  const hours = Math.floor(abs / 60);
  const mins = abs % 60;
  const parts: string[] = [];
  if (hours) parts.push(`${hours} hour${hours === 1 ? '' : 's'}`);
  if (mins) parts.push(`${mins} minute${mins === 1 ? '' : 's'}`);
  return `${parts.join(' ')} ${ahead ? 'ahead of' : 'behind'} home`;
}

export function minutesToHoursMinutes(min: number): string {
  const abs = Math.round(Math.abs(min));
  const h = Math.floor(abs / 60);
  const m = abs % 60;
  if (h && m) return `${h}h ${m}m`;
  if (h) return `${h}h`;
  return `${m}m`;
}

export function isWithinHours(iso: string, hours: number, from: Date = new Date()): boolean {
  const target = new Date(iso).getTime();
  const diff = target - from.getTime();
  return diff >= 0 && diff <= hours * 60 * 60 * 1000;
}

// Converts a wall-clock date/time as experienced in `timeZone` into an absolute ISO instant.
export function wallTimeToISO(
  year: number,
  month: number,
  day: number,
  hour: number,
  minute: number,
  timeZone: string,
): string {
  const guess = Date.UTC(year, month - 1, day, hour, minute);
  const offsetMin = tzOffsetMinutes(new Date(guess), timeZone);
  return new Date(guess - offsetMin * 60_000).toISOString();
}

// Inverse of the datetime-local <-> ISO conversion: renders the wall-clock value
// an <input type="datetime-local"> expects for a given instant in a given timezone.
export function isoToDatetimeLocal(iso: string, timeZone: string): string {
  const dtf = new Intl.DateTimeFormat('en-CA', {
    timeZone,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    hourCycle: 'h23',
  });
  const parts: Record<string, string> = {};
  for (const p of dtf.formatToParts(new Date(iso))) parts[p.type] = p.value;
  return `${parts.year}-${parts.month}-${parts.day}T${parts.hour}:${parts.minute}`;
}

// Parses a datetime-local input value ("YYYY-MM-DDTHH:mm") as wall-clock time in `timeZone`.
export function datetimeLocalToISO(value: string, timeZone: string): string {
  const [datePart, timePart] = value.split('T');
  const [year, month, day] = datePart.split('-').map(Number);
  const [hour, minute] = (timePart ?? '00:00').split(':').map(Number);
  return wallTimeToISO(year, month, day, hour, minute, timeZone);
}
