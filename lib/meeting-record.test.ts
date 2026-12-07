import test from "node:test";
import assert from "node:assert/strict";
import { checkHeldOn, heldOnBounds, HELD_ON_MAX_DAYS_BACK, recordableConsult } from "./meeting-record";
import { todayIST } from "./progress-period";

test("the window runs from 14 days back to today", () => {
  assert.equal(HELD_ON_MAX_DAYS_BACK, 14);
  assert.deepEqual(heldOnBounds("2026-12-07"), { min: "2026-11-23", max: "2026-12-07" });
  assert.equal(heldOnBounds("2027-01-05").min, "2026-12-22", "across a month and a year");
});

test("today and the 14th day back are accepted", () => {
  assert.equal(checkHeldOn("2026-12-07", "2026-12-07"), null);
  assert.equal(checkHeldOn("2026-11-23", "2026-12-07"), null);
});

test("a future date is refused", () => {
  assert.equal(checkHeldOn("2026-12-08", "2026-12-07"), "The meeting can't be in the future.");
});

test("a date before the window is sent to the coordinator", () => {
  assert.equal(
    checkHeldOn("2026-11-22", "2026-12-07"),
    "Record a meeting from the last 14 days. For an older one, ask the coordinator.",
  );
});

test("an empty or impossible date asks for a date", () => {
  assert.equal(checkHeldOn("", "2026-12-07"), "Choose the date of the meeting.");
  assert.equal(checkHeldOn("2026-02-30", "2026-12-07"), "Choose the date of the meeting.");
  assert.equal(checkHeldOn("7 Dec", "2026-12-07"), "Choose the date of the meeting.");
});

test("after 18:30 UTC it is already tomorrow in India, and that day is allowed", () => {
  const today = todayIST(Date.parse("2026-12-07T19:00:00Z"));
  assert.equal(today, "2026-12-08");
  assert.equal(checkHeldOn("2026-12-08", today), null);
});

const row = (id: string, meeting: string, report: string, created: string) => ({
  id, meeting_status: meeting, report_status: report, created_at: created,
});

test("the newest pending, unheld consultation is the one to record", () => {
  const intake = row("intake", "done", "submitted", "2026-08-01T00:00:00Z");
  assert.equal(recordableConsult([intake, row("rev", "to_schedule", "pending", "2026-09-01T00:00:00Z")])?.id, "rev");
  assert.equal(recordableConsult([row("rev", "scheduled", "pending", "2026-09-01T00:00:00Z"), intake])?.id, "rev");
});

test("an older stale row loses to a newer pending one", () => {
  const stale = row("old", "to_schedule", "pending", "2026-08-01T00:00:00Z");
  const fresh = row("new", "scheduled", "pending", "2026-09-01T00:00:00Z");
  assert.equal(recordableConsult([stale, fresh])?.id, "new");
});

test("nothing to record once the meeting is done, cancelled, or the report is in", () => {
  assert.equal(recordableConsult([row("a", "done", "pending", "2026-09-01T00:00:00Z")]), undefined);
  assert.equal(recordableConsult([row("a", "cancelled", "pending", "2026-09-01T00:00:00Z")]), undefined);
  assert.equal(recordableConsult([row("a", "done", "submitted", "2026-09-01T00:00:00Z")]), undefined);
  assert.equal(recordableConsult([row("a", "to_schedule", "closed", "2026-09-01T00:00:00Z")]), undefined);
  assert.equal(recordableConsult([]), undefined);
});
