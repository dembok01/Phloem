// A clinician records that their own meeting was held (0062), so their consultation
// form opens without waiting for the coordinator. The date rules live here so the
// date field, the server action and record_meeting_held agree on them.
import { currentConsult } from "./current-consult";

/** The furthest back a clinician may date a meeting — the window submit_clinical_form
 * already uses for the doctor's program start (0046). */
export const HELD_ON_MAX_DAYS_BACK = 14;

const ISO_DAY = /^\d{4}-\d{2}-\d{2}$/;

function isDay(s: string): boolean {
  if (!ISO_DAY.test(s)) return false;
  const t = new Date(`${s}T00:00:00Z`);
  // 2026-02-30 parses as 2 Mar: a real day survives the round trip.
  return !Number.isNaN(t.getTime()) && t.toISOString().slice(0, 10) === s;
}

function addDays(day: string, n: number): string {
  const t = new Date(`${day}T00:00:00Z`);
  t.setUTCDate(t.getUTCDate() + n);
  return t.toISOString().slice(0, 10);
}

/** The dates the meeting may carry, for the date field's min/max. `today` is IST. */
export function heldOnBounds(today: string): { min: string; max: string } {
  return { min: addDays(today, -HELD_ON_MAX_DAYS_BACK), max: today };
}

/** Why this date can't be used, in the clinician's words, or null when it's fine. */
export function checkHeldOn(heldOn: string, today: string): string | null {
  if (!isDay(heldOn)) return "Choose the date of the meeting.";
  const { min, max } = heldOnBounds(today);
  if (heldOn > max) return "The meeting can't be in the future.";
  if (heldOn < min) {
    return `Record a meeting from the last ${HELD_ON_MAX_DAYS_BACK} days. For an older one, ask the coordinator.`;
  }
  return null;
}

/** The consultation the clinician can record as held: the current one (see
 * currentConsult), while it is not yet held and its report is still pending. */
export function recordableConsult<
  T extends { report_status: string; meeting_status: string; created_at: string },
>(consults: readonly T[]): T | undefined {
  const c = currentConsult(consults);
  if (!c || c.report_status !== "pending") return undefined;
  return c.meeting_status === "to_schedule" || c.meeting_status === "scheduled" ? c : undefined;
}
