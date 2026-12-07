# CLAUDE.md — PHLOEM Chronic-Care Dashboard

**`PHLOEM-BUILD-SPEC.md` is the single source of truth.** Read the relevant § before building anything. This file is only an orientation summary — if it ever disagrees with the spec, the spec wins.

## What this is

Role-based healthcare dashboard for chronic care of elderly members. Caregivers enroll parents; a coordinator assigns a care team (doctor, nutritionist, trainer, psychologist); 30-day program cycles generate clinical forms and immutable PDF reports. Permissions are **database-enforced** (Postgres RLS + security-definer RPCs) — UI checks are cosmetic mirrors, never the boundary.

## Environment Overrides (user-mandated 2026-07-07 — supersede §2 and anything local/Docker in the spec)

1. **No Docker, no `supabase start`, no local Supabase.** All database work targets the **hosted Supabase dev project** (the one `.mcp.json` points at).
2. **Supabase MCP tools are the primary DB interface**: `apply_migration` for migrations, `execute_sql` for queries/inspection/§16 RLS tests, `get_project_url`/`get_publishable_keys` for client config. Never ask the user for URL/keys — fetch via MCP.
3. **Migration discipline:** every schema change exists as a numbered SQL file in `supabase/migrations/` in the repo FIRST, then is applied to the hosted project via MCP `apply_migration`. Never make ad-hoc schema changes through `execute_sql` that aren't captured in a migration file — the repo must always be able to rebuild the database from scratch.
4. **Seeding (§14):** no `supabase db reset` on hosted — the seed is an idempotent `scripts/seed.ts` (safe to re-run; upsert / on-conflict), using the service-role key from `.env.local` for auth users; MCP `execute_sql` available for data rows/verification.
5. **npm, not pnpm**, for everything (`npm run test:rls`, `npm run cron:dev`, …).
6. **`.env.local` is filled in** (Supabase URL/anon/service-role + §2 vars). Never print the service-role key, never commit `.env.local`, never import it in client code.
7. **§16 RLS suite runs via MCP `execute_sql`** against the hosted project; paste results into PROGRESS.md at the phases the spec requires (end of Phases 1, 4, 6, 7).
8. Company logo: `Phloem logo-05.png` at repo root (copied to `public/` for use in UI + PDF branding).

## Stack (§2)

- **Next.js 15+ (App Router) + TypeScript strict** — no `any`, Zod-validate all server action inputs
- **Supabase** (hosted dev project via MCP — see Environment Overrides) — DB / Auth / Storage
- **Tailwind CSS + shadcn/ui**, **npm** (override; spec said pnpm)
- Email: Resend (dev fallback: console-log payload + always write in-app notification row)
- PDF: `puppeteer-core` + `@sparticuz/chromium` (dev fallback: local `puppeteer`)
- Charts (Phase 8): recharts. Timezone: Asia/Kolkata everywhere (`date-fns-tz`)

## Execution rules (§0 — follow always)

1. **Build in phases (§15), strictly in order.** A phase starts only after the previous phase's acceptance checklist passes. Never skip ahead.
2. **Maintain `PROGRESS.md`**: per phase — status, what was built, verification results, assumptions.
3. **Do not invent scope.** Ambiguity → simplest interpretation consistent with the spec, logged in PROGRESS.md under "Assumptions". Do not ask; do not silently invent.
4. **Security non-negotiables:**
   - Service-role key **never** reaches client code — server-only (`lib/supabase/admin.ts`).
   - Enforcement lives in Postgres RLS + security-definer RPCs (§5–§6).
   - Every workflow state transition goes through a §6 RPC — no raw table updates from server actions.
5. TypeScript strict, no `any`; Zod on all server action inputs.
6. **Commit at every milestone** with clear messages (`phase-3: onboarding autosave + red flags`).
7. **Verification is part of the work**: each phase ends by running its §15 acceptance checks and the §16 RLS suite (where applicable), recording results in PROGRESS.md.
8. Spec SQL/JSON is verbatim (fix only genuine syntax errors, logged). Prose tables → translate faithfully.

## Permission matrix (§3 — the law of the system)

Legend: ✅ full · 👁 view · 🔸 partial · ❌ none. "Assigned" = active assignment to that member.

| Data / Action | Admin | Coordinator | Doctor | Nutritionist | Trainer | Psychologist | Caregiver |
|---|---|---|---|---|---|---|---|
| Member contact identifiers (phone, WhatsApp, email, address, PIN, emergency contact) | ✅ | ✅ edit (0057) | ❌ | ❌ | ❌ | ❌ | ✅ own |
| Member demographics (name, age, gender, language, occupation, city) | ✅ | ✅ edit (0057) | 👁 assigned | 👁 assigned | 👁 assigned | 🔸 minimal via RPC | ✅ own |
| Onboarding health answers | ✅ | ❌ | 👁 assigned (full) | 🔸 diet-scoped RPC | 🔸 activity-scoped RPC | 🔸 minimal RPC | ✅ own |
| Onboarding Summary report | ✅ | ❌ | 👁 | 👁 | 👁 | ❌ | ✅ |
| Doctor reports (initial/review) | ✅ | ❌ status only | ✅ own clients | 👁 | 👁 | ❌ | 🔸 if `share_with_caregiver` |
| Nutrition plan/review reports | ✅ | ❌ status only | 👁 | ✅ own clients | 👁 | ❌ | ✅ |
| Training plan/review reports | ✅ | ❌ status only | 👁 | ❌ | ✅ own clients | ❌ | ✅ |
| Wellbeing report + psych form responses | ✅ | ❌ | ❌ | ❌ | ❌ | ✅ own clients | ❌ |
| Performance report (monthly) | ✅ | ❌ status only | 👁 | 👁 | 👁 | ❌ | 🔸 if `share_with_caregiver` |
| Consultation schedule & statuses | ✅ | ✅ all | 👁 own type | 👁 own type | 👁 own type | 👁 own type | 👁 own member |
| Care team contact details | ✅ | ✅ | ❌ | ❌ | ❌ | ❌ | 🔸 names+roles only |
| Assign care team / schedule / mark meeting done | ✅ | ✅ | 🔸 record own meeting held (0062) | 🔸 record own meeting held (0062) | 🔸 record own meeting held (0062) | 🔸 record own meeting held (0062) | ❌ |
| Program trigger / pause / resume / package duration | ✅ | ✅ | ❌ | ❌ | ❌ | ❌ | ❌ |
| Deactivate/reactivate member, suspend accounts, audit log, invites | ✅ | 🔸 client invites only | ❌ | ❌ | ❌ | ❌ | ❌ |
| Emergency & Safety record + session log (0059) | ✅ | ✅ edit, ask family | 👁 assigned + clear hold | ❌ | 👁 assigned + report | ❌ | ✅ own fill/edit |
| Progress report for a chosen period (0061) | ✅ create | ❌ | 👁 assigned | 👁 assigned | 👁 assigned | ❌ | ✅ own |

Anyone who cannot see the wellbeing report sees only *"Wellbeing check-in completed — {date}"* (from the consultation row). Clinicians never see contact identifiers (mechanism: `member_contacts` is a separate table their RLS policies do not cover).

**Admin desks (god mode, 2026-08-21).** Admin may browse `/admin`, `/coordinator` and
`/clinician` (`allowedPrefixes()` in `lib/permissions.ts`), and can borrow a doctor /
nutritionist / trainer desk to see that clinician's caseload as they see it
(`lib/lens.ts`). This granted **no new permission** — the matrix above already gave
admin everything those shells read, and every coordinator RPC already accepted
`'admin'`. There is no migration behind it. Borrowed desks are **read-only**:
`submit_clinical_form` and `submit_feedback` still refuse an admin, and the two write
tabs are not rendered. `/portal` and the psychologist shell are deliberately not
borrowable.

**Program start (user-mandated 2026-09-22, migration 0046 — overrides the §1 core loop
and the §6 `activate_program` gate).** The program starts when the **doctor submits the
initial report**, from the day after that consultation — inside `submit_clinical_form`,
so doctors gain no permission. Nutritionist, trainer and psychologist no longer gate it.
The coordinator's Start button is the fallback; backdating a start
(`activate_program(member, start)`) is admin-only.

**Monthly round follows the doctor (owner decision 2026-10-02, migration 0053).** A cycle
from month 2 opens with the doctor's review only. When that doctor consultation is
marked done (any path — a trigger on `consultations`), the nutritionist's, trainer's and
psychologist's reviews for the month open for every *assigned* role, whatever happened
to their first meeting or report. "Part of this month" (`_role_in_cycle`, used for the
day-27 feedback and the performance report) = has this month's review; month 1 keeps
the old meaning (initial report in, `_role_started`).

**Report uploads (owner decisions 2026-10-09/10/13, migrations 0054–0056, 0058).** Admin
and coordinator may upload ANY clinician's report as a file (PDF/JPG/PNG) when it was sent
outside the dashboard — doctor's included (0058); the assigned nutritionist may upload their
own. For a doctor's report the uploader states the exercise clearance it gives (stored as
`content.clearance`, so the trainer gate works); an uploaded doctor's initial report starts
the program like the form does; health matters are not seeded from a file. An upload is
a real `reports` row of the type the form would have written, so the `rep_*` policies
decide who reads it. Diet reviews are one upload per review meeting — two a
month — attached to the cycle. **One exception to "status only":** a coordinator reads the
reports they uploaded themselves (`rep_coord_upload`), and only the uploader or admin can
remove an upload. `list_diet_reviews` shows coordinators when each review happened, not its
content; `list_member_cycles` (0056) gives assigned clinicians the cycle dates their
`cyc_read` policy never actually reached.

**Record correction + coordinator edits (merged 2026-10-10; migrations 0035–0044 from
`feature/record-correction`, 0057).** Admin and coordinator correct a member's details and
contact information (`update_member`, `update_member_contacts`); the family corrects its own
soft fields; every role has `/account`. Professional profiles, sign-in addresses, caregiver
transfer and onboarding amendment stay admin-only. 0041 (`accept_invite` status guard) is
still committed-not-applied. Coordinators also enrol members from `/coordinator/members/new`
— `create_member_with_invite` always accepted them; only the screen was admin-only.

**Emergency & Safety (client items 3–6, owner decisions 2026-10-21/28, migrations 0059–0060).**
`member_safety` (nearby contact, hospital, ambulance — 108 pre-filled, editable for clients
abroad — two yes/no answers, consent source) and `safety_events` ("no session today",
incidents). The assigned trainer and doctor read the record plus the address and family
emergency contact through `emergency_card` — `member_contacts` keeps its policies, so the
member's own phone/WhatsApp/email still reach no clinician; nutritionist and psychologist see
none of it. The family fills it in onboarding (v2, section s6 — the one sanctioned exception to
frozen questions) or on their dashboard; the coordinator asks them (`request_safety_details`)
or fills it on a call. An incident holds sessions until the assigned doctor clears it with a
note; the note is not granted to the coordinator (doctor content). 0060 is applied only after
the code that renders it is live (the old card flow would hide s6 and block every submit).

**Clinicians record their own meetings (owner request 2026-12-07, migration 0062).** The
coordinator is no longer on the critical path to a report. The assigned clinician of a
consultation's type records it as held — `record_meeting_held(cons, held_on)`, from
`to_schedule` or `scheduled`, today back to 14 days — and their form opens. It is the same row
change `mark_meeting_done` makes, so the doctor's initial report starts the program from the
day after the *recorded* date and a month-2+ doctor meeting opens the round (0053). Coordinators
are notified; the family is not. Clinicians do not book meetings (owner: recording only).
`set_consultation_schedule` refuses a meeting already done (`meeting_already_done`), so a stale
coordinator page cannot lock the form again. Assigning the care team stays coordinator/admin.

**Progress report on request (owner request 2026-10-30, migration 0061).** When a family asks
how things have gone, the admin picks a period on the member page (everything so far, a cycle,
or two dates) and `record_progress_report` files a `progress_summary` — the same family-safe
document as the monthly one (no psych content, wellbeing only acknowledged), narrowed to the
period, with `content.period`. Created shared and the family is notified; the PDF downloads from
the card for WhatsApp. Admin only: the coordinator was ruled out because §3 gives them no
clinical content. `record_progress_summary` ignores period reports when looking for a cycle's
(or the all-time) summary.

## Current phase

**All 8 phases complete** (see `PROGRESS.md` for the per-phase record). Phases (§15): 1 Scaffold & DB → 2 Invites & Admin → 3 DynamicForm & Onboarding → 4 Reports & PDF → 5 Coordinator & Consultations → 6 Clinician Shell & Clinical Forms → 7 Cycle Engine → 8 Portal & Polish — all ✅.

## Dev commands

- `npm run dev` — app on http://localhost:3000
- `npm run seed` — idempotent seed against the hosted project (§14)
- `npm run test:rls` — §16 security test suite against the hosted project (run at end of Phases 1, 4, 6, 7)
- `npm run cron:dev [YYYY-MM-DD]` — fire the §9 daily cron locally (Bearer CRON_SECRET); optional date = dev-only time-travel (`?today=`)
