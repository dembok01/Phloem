# Clinicians record their own meetings — design (short)

Owner request 2026-12-07. Approved in conversation ("Recording only is fine, go ahead").

## Why

A clinician's consultation form opens only after the coordinator (1) schedules the meeting
and (2) marks it done. Coordinators are often busy or forget — the doctor and the family
have met, but the report stays locked and the program (which starts the day after the
doctor's first meeting) is delayed. The care team must be able to carry on without the
coordinator, whether the coordinator did nothing or scheduled but never marked done.

## What

Every assigned care-team role (doctor, nutritionist, trainer, psychologist) can **record that
their own meeting was held**, from their own member page. The form opens at once.

- Works from `to_schedule` or `scheduled`, report still pending. Not for cancelled or done.
- The clinician states the date it was held: default today, never in the future, at most
  14 days back (the window `submit_clinical_form` already uses for the program start).
- The coordinator's Schedule / Mark done buttons keep working. Whoever acts first counts;
  scheduling a meeting that is already done is refused (stale coordinator page).
- Coordinators get an in-app notice ("Dr. X recorded the meeting with Y — held 3 Dec").
  The family is not notified (mark_meeting_done does not notify them either).
- Everything downstream follows unchanged, because it keys off `meeting_status = 'done'`:
  the doctor's initial report starts the program from the day after the **recorded date**;
  a month-2+ doctor meeting opens the other roles' reviews (0053 trigger); report-overdue
  hygiene; the nutritionist's PDF upload.

## Non-goals

- Clinicians do **not** book upcoming meetings (no family schedule notice, no clash with
  coordinator bookings). Owner choice.
- Assigning the care team stays coordinator/admin — a clinician cannot see a member before.
- The trainer's doctor-clearance gate and the month-2+ "round follows the doctor" rule stay.
- Admin's borrowed desks stay read-only (the form tab is not rendered there).

## Approaches considered

1. **Record a held meeting, then the form opens** (chosen). One explicit step that states a
   date; the 0053 round opens at the meeting, not at the report.
2. Record + book upcoming meetings. Rejected by the owner: extra screen, double-booking risk,
   and booking is not what blocks reports.
3. Form always open; submitting it marks the meeting done. Fewer clicks, but the meeting
   date would be the submit date (wrong program start), the next roles' month-2 reviews
   would wait for the doctor's report rather than the meeting, and the nutritionist's PDF
   upload would need its own implicit path.

## Build (decided)

- Migration `0062_clinician_records_meeting.sql`:
  - `record_meeting_held(p_cons uuid, p_held_on date)` — security definer; caller's role must
    equal the consultation type and be assigned (same check as `submit_clinical_form`);
    fail-closed on a null role. Sets `done`, `completed_at` (now() if today, else noon IST on
    the date), `marked_done_by = auth.uid()`, `scheduled_at` = the held time when empty or later (so
    every done meeting keeps a time and none reads as upcoming — the family's schedule page
    lists by it). Notifies
    coordinators, audits `consultation.done` with `{recorded_by_role, held_on}`.
    Errors: `not_allowed`, `not_found`, `meeting_not_open`, `bad_meeting_date`.
  - `set_consultation_schedule` reproduced from 0017 + refuses a done meeting
    (`meeting_already_done`).
- Clinician Consult-form tab: "Held this meeting? Record it" with a date field, in place of
  "The form opens after the coordinator marks the meeting done". Overview tab: a callout
  pointing there when a meeting is pending.
- Coordinator member page: a done consultation shows "Held 3 Dec · recorded by the doctor"
  when the assigned clinician recorded it.
- Docs: CLAUDE.md permission matrix + an owner-decision paragraph; PROGRESS.md; §16 block.

## Left to the builder

Exact copy, component placement, the coordinator notice wording.
