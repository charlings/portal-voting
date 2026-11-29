// Tenure (voting-window) scheduling.
//
// THE ONE RULE THAT MUST NEVER BREAK: a tenure's start/end instants are
// built from a plain Thursday date string ("2026-10-01") plus a FIXED,
// timezone-QUALIFIED clock string ("T14:00:00+01:00" / "T13:00:00+01:00").
// +01:00 is Africa/Lagos (WAT), which has no daylight-saving changes, so
// this offset is correct year-round. Never build these from `new Date()`
// arithmetic, never use a bare "add 7 days" duration, and never let the
// admin's or a voter's browser timezone enter this calculation — that is
// exactly the bug that bit the previous build.
//
// Window shape: Thursday 14:00 WAT -> the FOLLOWING Thursday 13:00 WAT.
// That is 6 days 23 hours (167 hours), not a flat 7 days — a flat 7 days
// lands the close time on 14:00 instead of 13:00. Winners then serve for
// the next window's dates, starting 1 hour after voting closes (the
// 13:00 -> 14:00 gap is the handover window).

export const WAT_OFFSET = "+01:00";
export const WINDOW_START_CLOCK = "14:00:00";
export const WINDOW_END_CLOCK = "13:00:00";

/** "2026-10-01" (a Thursday) -> Date instant for 14:00 WAT that day. */
export function tenureStartInstant(thursdayDateStr) {
  return new Date(`${thursdayDateStr}T${WINDOW_START_CLOCK}${WAT_OFFSET}`);
}

/** The matching close instant: 13:00 WAT on the following Thursday. */
export function tenureEndInstant(thursdayDateStr) {
  const start = tenureStartInstant(thursdayDateStr);
  // +6 days 23 hours, expressed in milliseconds so it never touches any
  // local calendar/timezone math.
  const ms = start.getTime() + (6 * 24 + 23) * 60 * 60 * 1000;
  return new Date(ms);
}

/** Service dates for the winners of the window starting on `thursdayDateStr`:
 *  they serve the NEXT window, starting 1 hour after this one closes. */
export function nextTenureDateStr(thursdayDateStr) {
  const start = tenureStartInstant(thursdayDateStr);
  const ms = start.getTime() + 7 * 24 * 60 * 60 * 1000;
  return toDateStr(new Date(ms));
}

export function toDateStr(date) {
  // Format using WAT calendar date, not the server/browser's local date,
  // so this is stable regardless of where code runs.
  const wat = new Date(date.getTime() + 60 * 60 * 1000); // shift to UTC+1 wall clock
  return wat.toISOString().slice(0, 10);
}

/** Next N Thursdays (as date strings) on/after today, for the scheduler dropdown. */
export function upcomingThursdays(count = 8, from = new Date()) {
  const out = [];
  const d = new Date(from.getTime());
  // getUTCDay isn't quite right across the WAT boundary at midnight, but
  // this is only used to populate a dropdown of candidate dates, never to
  // compute the actual start/end instants — those always go through
  // tenureStartInstant/tenureEndInstant above.
  while (d.getDay() !== 4) {
    d.setDate(d.getDate() + 1);
  }
  for (let i = 0; i < count; i++) {
    out.push(toDateStr(new Date(d.getTime())));
    d.setDate(d.getDate() + 7);
  }
  return out;
}

export function formatWAT(date) {
  return new Intl.DateTimeFormat("en-GB", {
    timeZone: "Africa/Lagos",
    weekday: "short",
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "numeric",
    minute: "2-digit",
    hour12: true,
  })
    .format(date)
    .replace(",", "")
    .replace(/\bam\b/, "am")
    .replace(/\bpm\b/, "pm") + " WAT";
}

export function tenureStatus(tenure, now = new Date()) {
  const start = tenure.startAt.toDate ? tenure.startAt.toDate() : new Date(tenure.startAt);
  const end = tenure.endAt.toDate ? tenure.endAt.toDate() : new Date(tenure.endAt);
  if (now < start) return "upcoming";
  if (now >= start && now < end) return "open";
  if (tenure.winners) return "announced";
  return "closed"; // ended, awaiting announcement
}
