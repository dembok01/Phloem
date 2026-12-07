# Clinicians Record Their Own Meetings — Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Any assigned care-team member records that their own meeting was held (with the date), so their consultation form opens without waiting for the coordinator.

**Architecture:** One new security-definer RPC (`record_meeting_held`) flips the consultation to `done` exactly as `mark_meeting_done` does, so every downstream rule (program start, 0053 round, uploads, hygiene) follows unchanged. `set_consultation_schedule` refuses a done meeting. The clinician's Consult-form tab gets a small date form; the coordinator page shows who recorded it.

**Tech Stack:** Postgres (Supabase hosted), Next.js App Router server actions, node:test unit tests, §16 SQL suite.

**Spec:** `docs/superpowers/specs/2026-12-07-clinician-records-meeting-design.md`

## Global Constraints

- Migration file `supabase/migrations/0062_clinician_records_meeting.sql`; reproduced functions are verbatim from their latest definition with the changed block marked `-- 0062`.
- Fail closed: first line of the RPC is `if auth_role() is null then raise exception 'not_allowed'; end if;`.
- Held-on window: `today_IST - 14 <= held_on <= today_IST` (IST = `Asia/Kolkata`).
- `completed_at` = `now()` when held today, else `(held_on + time '12:00') at time zone 'Asia/Kolkata'`.
- Error codes (exact): `not_allowed`, `not_found`, `meeting_not_open`, `bad_meeting_date`, `meeting_already_done`.
- TypeScript strict, no `any`; Zod on server action input. Every state change goes through the RPC.
- Do NOT apply 0062 to the hosted project or push without the owner's explicit go-ahead (the hosted DB serves real clients). Verify in a rolled-back transaction.

## Review Focus

1. Stale screens race: the coordinator marks done while the clinician's page still shows the record form (→ `meeting_not_open`, friendly copy, refresh shows the form) — and the reverse, a coordinator schedules a meeting the clinician already recorded (→ `meeting_already_done`, the meeting stays done). Task 2 SQL + Task 3 copy.
2. IST day boundary: after 18:30 UTC "today" is tomorrow's UTC date. Task 1 unit test.
3. Window edges: today and today−14 accepted; tomorrow and today−15 refused. Task 1 + Task 2.
4. Doctor's initial meeting recorded with a past date → the program starts the day after that date, not after the submit. Task 2 SQL.
5. Trainer records before the doctor's clearance → recording works, the submit is still refused `awaiting_doctor_clearance`. Task 2 SQL.

---

### Task 1: Held-on date rules + which consultation can be recorded

**Files:**
- Create: `lib/meeting-record.ts`, `lib/meeting-record.test.ts`
- Modify: `package.json` (`test:unit` list gets `lib/meeting-record.test.ts`)

**Interfaces:**
- Consumes: `todayIST(now?: number): string` from `lib/progress-period.ts`; `currentConsult` from `lib/current-consult.ts`.
- Produces:
  - `HELD_ON_MAX_DAYS_BACK = 14`
  - `heldOnBounds(today: string): { min: string; max: string }`
  - `checkHeldOn(heldOn: string, today: string): string | null` — clinician-facing copy or null
  - `recordableConsult<T extends { report_status: string; meeting_status: string; created_at: string }>(consults: readonly T[]): T | undefined` — `currentConsult(consults)` when it is `report_status === "pending"` and `meeting_status` is `to_schedule` or `scheduled`, else undefined.

- [ ] **Step 1: Write failing tests** (node:test, `assert/strict`):
  - `heldOnBounds("2026-12-07")` → `{ min: "2026-11-23", max: "2026-12-07" }`; across a month/year edge `heldOnBounds("2027-01-05").min === "2026-12-22"`.
  - `checkHeldOn`: `"2026-12-07"` and `"2026-11-23"` → null; `"2026-12-08"` → `"The meeting can't be in the future."`; `"2026-11-22"` → `"Record a meeting from the last 14 days. For an older one, ask the coordinator."`; `""` and `"2026-02-30"` → `"Choose the date of the meeting."`.
  - IST boundary: `todayIST(Date.parse("2026-12-07T19:00:00Z")) === "2026-12-08"` and `checkHeldOn("2026-12-08", todayIST(that)) === null`.
  - `recordableConsult`: picks the newest pending `to_schedule`/`scheduled`; returns undefined when the current one is `done`, `cancelled`, or submitted; ignores an older stale row when a newer pending one exists.
- [ ] **Step 2: Run** `npx tsx --tsconfig tsconfig.test.json --test lib/meeting-record.test.ts` → FAIL (module missing).
- [ ] **Step 3: Implement** `lib/meeting-record.ts` (date arithmetic on `YYYY-MM-DD` via UTC `Date`, same validity check style as `progress-period.ts`'s `isDay`).
- [ ] **Step 4: Run** the same command → PASS. Add the file to `test:unit`.
- [ ] **Step 5: Commit** `feat(meetings): held-on date rules for clinician-recorded meetings`.

### Task 2: Migration 0062 + §16 block + error registry + types

**Files:**
- Create: `supabase/migrations/0062_clinician_records_meeting.sql`
- Modify: `supabase/tests/rls.test.sql` (new block before the final `select line from results;`), `lib/rpc-errors.ts`, `lib/supabase/database.types.ts`

**Interfaces:**
- Produces: `record_meeting_held(p_cons uuid, p_held_on date) returns void`, granted to `authenticated`, revoked from `public, anon`. TS: `Functions.record_meeting_held: { Args: { p_cons: string; p_held_on: string }; Returns: undefined }`.

- [ ] **Step 1: Write the §16 block `-- ============ 0062: a clinician records their own meeting ============`** with throwaway users (prefix `0f0f0000-0000-4000-8000-0000000062`, pattern of the 0059 block): coordinator c1, doctors d1 (assigned) + d2 (not), nutritionist b1, trainer e1, psychologist f1; member m1 with a `not_started` package and initial consultations for all four roles (`to_schedule`). Assertions (`pg_temp.*_try` returns `'ok'` or SQLERRM):
  - coordinator → `not_allowed`; nutritionist on the doctor's row → `not_allowed`; d2 → `not_allowed`.
  - d1 with `today + 1` → `bad_meeting_date`; `today - 15` → `bad_meeting_date`.
  - d1 with `today - 3` → `ok`; row is `done`, IST date of `completed_at` = today−3, `marked_done_by` = d1, `scheduled_at` not null.
  - d1 again → `meeting_not_open`; coordinator `mark_meeting_done` → `not_scheduled`; coordinator `set_consultation_schedule` on it → `meeting_already_done` and the row is still `done`.
  - c1 has a `meeting_recorded` notification; one `consultation.done` audit row with `details->>'recorded_by_role' = 'doctor'`.
  - d1 `submit_clinical_form` with `{"clearance":"cleared"}` passes the gate → the package is `active` with `start_date = today - 2`.
  - trainer e1 records `today` → `ok` (submit order: run this BEFORE the doctor's submit and assert `submit_clinical_form` → `awaiting_doctor_clearance`).
  - psychologist f1 records `today - 14` → `ok`.
  - coordinator `set_consultation_schedule` on the nutritionist's `to_schedule` row → `ok` (the guard doesn't block normal scheduling).
- [ ] **Step 2: Run it against the hosted project WITHOUT the migration** — file = suite header (lines 1–37 of `rls.test.sql`) + block + `select line from results; rollback;`, via `supabase db query --linked -f <file>` → FAIL (`function record_meeting_held does not exist`).
- [ ] **Step 3: Write the migration:** header comment (why / what / unchanged, owner request 2026-12-07); `record_meeting_held` per Global Constraints (`select … for update`; role = type and `is_assigned_to`; status `to_schedule|scheduled` and report `pending` else `meeting_not_open`; window else `bad_meeting_date`; update `meeting_status, completed_at, marked_done_by, scheduled_at = coalesce(scheduled_at, v_at)`; `_notify_roles(array['coordinator'], 'meeting_recorded', 'Meeting recorded', '<Role label> recorded the <role> meeting with <name> — held <DD Mon>.', '/coordinator/members/<id>', 'meetrec:' || p_cons)`; `_audit(auth.uid(), 'consultation.done', 'consultation', p_cons, jsonb_build_object('recorded_by_role', type, 'held_on', p_held_on))`); `set_consultation_schedule` reproduced from 0017 with `and meeting_status <> 'done'` in the update and, when no row updated, `meeting_already_done` if the row exists else `not_found`; grants.
- [ ] **Step 4: Run** header + migration + block + rollback → every line `PASS`. Also re-run the 0046/0048/0054 blocks in the same way to confirm the reproduced `set_consultation_schedule` broke nothing they use.
- [ ] **Step 5: Register** `meeting_not_open`, `bad_meeting_date`, `meeting_already_done` in `RPC_ERROR_CODES` + `RPC_ERROR_COPY` (comment `// 0062 …`); change `meeting_not_done` copy to `"This meeting hasn't been marked done yet."`. Hand-add the function to `database.types.ts` (alphabetical). Run `npx tsx --tsconfig tsconfig.test.json --test lib/rpc-errors.test.ts` → PASS.
- [ ] **Step 6: Commit** `feat(db): 0062 clinicians record their own meetings (+ §16 block)`.

### Task 3: Clinician screens

**Files:**
- Modify: `app/(app)/clinician/clients/[id]/actions.ts`, `app/(app)/clinician/clients/[id]/page.tsx` (FormPanel "not submittable" branch ~L837–861; OverviewPanel callouts ~L416)
- Create: `components/clinician/record-meeting-form.tsx`

**Interfaces:**
- Consumes: Task 1 helpers; Task 2 RPC.
- Produces: `recordMeetingHeld(input: { member_id: string; consultation_id: string; held_on: string }): Promise<ActionResult>`; `<RecordMeetingForm memberId consultationId today scheduledAt />`.

- [ ] **Step 1: Server action** — Zod (`uuid`, `uuid`, `held_on` `YYYY-MM-DD`), `checkHeldOn` server-side too, RPC, `revalidatePath('/clinician/clients/<id>')`. Copy overrides: `meeting_not_open` → `"This meeting is already marked done — refresh to open the form."`, `bad_meeting_date` → the Task 1 window copy, `not_allowed` → `"You are not assigned to this member for this consultation."`. Clinician `RPC_MESSAGES.meeting_not_done` → `"Record the meeting first — the form opens once it's marked held."`.
- [ ] **Step 2: `RecordMeetingForm`** (client; `useTransition` + toast + `router.refresh()`, as `components/safety/ask-family-button.tsx`): native `<input type="date">` labelled "Date of the meeting", `min`/`max` from `heldOnBounds(today)`, default `today`; button "Record meeting & open form". Lead text: scheduled → `Booked for {formatDateTimeIST(scheduledAt)}. Held it? Record it and your form opens.`; else → `Not booked in the dashboard yet. Already met them? Record the meeting and your form opens.`
- [ ] **Step 3: FormPanel** — when `recordableConsult(consults)` exists, render `RecordMeetingForm` instead of the two "coordinator marks the meeting done" messages (the admin desk never renders this tab). Keep the other messages.
- [ ] **Step 4: OverviewPanel** — when not `readOnly`, not `formDue`, and a recordable consult exists: `Callout` "Met them already? Record your meeting to open the form." with action `{ href: '?tab=form', label: "Record the meeting" }` (needs `created_at` in its select).
- [ ] **Step 5: Verify** `npx tsc --noEmit > $SCRATCH/tsc.txt 2>&1; echo EXIT=$?` → `EXIT=0`; `npm run test:unit` → all pass.
- [ ] **Step 6: Commit** `feat(clinician): record your own meeting to open the form`.

### Task 4: Coordinator page reflects it

**Files:**
- Modify: `app/(app)/coordinator/members/[id]/page.tsx` (consult select ~L134, row ~L455), `app/(app)/coordinator/members/[id]/actions.ts` (schedule error)

- [ ] **Step 1:** Select `marked_done_by`; on a done row where `marked_done_by === assignedByRole.get(c.type)`, show a muted line `Held {formatDateIST(completed_at)} · recorded by the {role label lowercase}`.
- [ ] **Step 2:** `scheduleConsultation` maps `meeting_already_done` to its own flash code with copy `"That meeting was already recorded as held — nothing to schedule."` (follow the page's existing `?error=` copy map).
- [ ] **Step 3:** Typecheck → `EXIT=0`. Commit `feat(coordinator): show meetings recorded by the clinician`.

### Task 5: Records + final verification

**Files:**
- Modify: `CLAUDE.md` (matrix row "Assign care team / schedule / mark meeting done": clinicians 🔸 "record own meeting held (0062)"; new owner-decision paragraph), `PROGRESS.md` (new section: built, verification output, assumptions: 14-day window, noon-IST for past dates, coordinators notified, family not).
- Memory: `phloem-clinician-records-meeting.md` + index line.

- [ ] **Step 1:** Write the docs.
- [ ] **Step 2:** Full checks: typecheck, `npm run test:unit`, lint on changed files (fallback `npx tsc --noEmit --noUnusedLocals --noUnusedParameters` if eslint hangs), §16 run from Task 2 Step 4 pasted into PROGRESS.md.
- [ ] **Step 3:** Commit `docs: clinician-recorded meetings (0062)`.
- [ ] **Step 4 (owner go-ahead required):** apply 0062 to hosted, merge to main, push; then a live check with throwaway `@example.test` users (memory: report-uploads E2E pattern).
