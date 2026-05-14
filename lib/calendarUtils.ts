export function eventDateTimeToIso(dt?: {
  dateTime?: string | null;
  date?: string | null;
} | null) {
  if (!dt) return null;
  if (dt.dateTime) return dt.dateTime;
  if (dt.date) return `${dt.date}T00:00:00`;
  return null;
}
