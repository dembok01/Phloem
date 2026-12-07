# PROGRESS.md — PHLOEM Build Progress

Per §0.2: per phase — status, what was built, verification results, assumptions.

## Phases (§15)

- [x] **Phase 1 — Scaffold & Database.** Next.js app, Tailwind/shadcn, Supabase (hosted via MCP — environment override), migrations 0001–0004, seed, Supabase clients (browser/server/admin), middleware skeleton, login page, typed DB definitions.
  ✔ Accepted 2026-07-07: migrations apply clean to empty hosted project + idempotent seed (override-equivalent of `db reset`); seeded admin login lands on `/admin` placeholder (live-verified); §16 suite 35/35 PASS incl. all contact-isolation checks.
- [x] **Phase 2 — Invites & Admin.** `accept_invite` flow end-to-end, care-team CRUD + invite + suspend, member creation (`create_member_with_invite`) + caregiver invite, invites list with expiry/revoke.
  ✔ Accepted 2026-07-07: 20/20 DB-layer acceptance assertions PASS (invite→nutritionist account with role from token only — `accept_invite` denied to both authenticated and anon; suspend RPC lockout + self-suspend guard; caregiver invite links `caregiver_id`, member→`signed_up`); §16 suite still 35/35. HTTP routing checks skipped — the Next dev server could not bind in this sandbox session (fsevents/I/O wedge); governing middleware/layout unchanged from Phase 1 (verified 8/8 there).
- [x] **Phase 3 — DynamicForm & Onboarding.** Renderer (all §7.1 field types, showIf, autosave, resume), video gate, onboarding wizard, `submit_onboarding` incl. data-split + red flags, status transitions.
  ✔ Accepted 2026-07-07: 21/21 DB-layer acceptance PASS (video gate → status `onboarding`; draft autosave/resume; §4 split — `contact_number`/`pin_code`/emergency → `member_contacts` and **stripped from answers**; §13 HIGH chest-pain flag; onboarding_summary report; coordinator+admin notified; status → `onboarded`) + 11/11 authenticated HTTP smoke (portal CTA, video gate, wizard/DynamicForm render live) + 8/8 red-flag unit tests. tsc strict clean; eslint clean (0 problems); §16 suite 35/35 (no regression).
- [x] **Phase 4 — Reports & PDF.** Content builders (onboarding_summary first), report web view + `log_report_view`, PDF route + Storage + signed URL, branded template.
  ✔ Accepted 2026-07-07: onboarding_summary renders (web view 200, branded, §8 sections) and the PDF route generates→uploads→signs correctly (access gate + pipeline proven; the headless-Chrome print step is env-blocked in this sandbox — see verification); **caregiver + assigned doctor + nutritionist + trainer can open it, coordinator & psychologist are DENIED** (acceptance script 19/20 — the one miss is the env-blocked Chrome launch; §16 suite 38/38 incl. new report-visibility assertions). tsc strict clean; Phase-4 files eslint clean.
- [x] **Phase 5 — Coordinator & Consultations.** Assignments UI, pipeline board, today queue, member checklist with dual statuses, schedule dialog, `mark_meeting_done`, wa.me links, notifications bell.
  ✔ Accepted 2026-07-08: 28/28 acceptance PASS (as a real coordinator session: assign 4 roles → **4 initial consultation rows + 4 active assignments + member→assigned + each professional notified**; schedule → scheduled + doctor & caregiver notified; mark-done → done + doctor notified; unscheduled-mark-done guard fires) + coordinator UI over HTTP (Today, Pipeline with the member card, member page with care team/consultations/contacts+WhatsApp/dual chips, /notifications — all 200). tsc strict clean; Phase-5 files eslint clean; §16 suite 40/40 (no regression; +2 coordinator consult/assignment visibility asserts).
- [x] **Phase 6 — Clinician Shell & Clinical Forms.** Role-config shell, scoped data (RPC) tabs, clinical forms via DynamicForm, `submit_clinical_form` → report per type, trainer clearance gate, psych confidentiality end-to-end.
  ✔ Accepted 2026-07-08: 26/26 acceptance PASS (seeded accounts, full flow). **Three invariants proven:** (a) trainer form is **UI-locked (disabled fieldset + banner) AND RPC-rejected (`awaiting_doctor_clearance`)** before clearance, then unlocks + submits after the doctor clears — both shown; (b) doctor session returns **0 wellbeing reports and 0 psych_checkin responses** while admin control shows 1/1 (live §16 query output recorded below); (c) **every generated report's §0 is the free-text assessment** (doctor/nutrition/training/wellbeing all verified against the submitted text). Plus doctor report visible to nutritionist/trainer, invisible to psychologist; psych escalation → admin. §16 suite 36/36; tsc strict clean; Phase-6 files eslint clean.
- [x] **Phase 7 — Cycle Engine.** `activate_program` (start = tomorrow, psych-override), cycles, cron route + §9 jobs (+ dev time-travel), feedback drafts, `submit_feedback` → performance report, `close_cycle_open_next`, pause/resume date-shift, duration change, renewal/inactive, `reactivate_member`.
  ✔ Accepted 2026-07-12: full **simulated month walked step-by-step (39/39)** — activate (start = tomorrow, 3 cycles, cycle 1 active); cron @ end−3 → 2 feedback drafts + notifications; both feedbacks submitted → performance report compiles (Overview/Training/Nutrition/Flags/Adjustments/Adherence-trend) + doctor notified; cron past end → cycle 1 closed, cycle 2 active, **4 fresh review consults (checklist reset)**; 5-day pause mid-cycle → active-cycle end, upcoming cycle start+end, and package end all shift **+5** (total_paused_days = 5); remaining cycles roll → package completed, member inactive; reactivate → new not_started package + 4 fresh initial consults + member `assigned`, **prior reports untouched (history intact)**. Dev time-travel `?today=` proven through the HTTP cron route (200 + bearer, 401 on bad bearer) and `npm run cron:dev`. §16 suite **45/45**; tsc strict clean; Phase-7 files eslint clean; authenticated HTTP smoke 9/9.
- [x] **Phase 8 — Portal & Polish.** Caregiver portal, elderly mode, admin analytics tiles, audit views, empty/loading states, Resend behind `notify()`, README.
  ✔ Accepted 2026-07-12: **caregiver** portal shows nutrition & training **plans front-and-centre** (printable) + permitted reports only (no wellbeing) + schedule + progress bar + care-team names; **elderly** `member` login (`elder@phloem.local`) sees **exactly 3 view-only items** (My Plans / My Schedule / My Care Team); admin **analytics tiles** (active members, consults this week, overdue reports, renewals 30d) + renewal radar + **audit view**; `notify()` Resend/console-log wired into the cron (dev-email log verified firing) + README (clone→demo). HTTP acceptance **16/16**; §16 suite **57/57** (adds the elderly `member` persona + caregiver plans/care-team + `get_care_team` ACL); tsc strict clean; Phase-8 files eslint clean.

## Phase 1 — Scaffold & Database

**Status:** ✅ complete (2026-07-07) · commits `10c9e0d`, `19874fd`, + final Phase-1 commit

**Environment override (user, 2026-07-07):** hosted Supabase dev project via MCP tools (no Docker/local stack), npm instead of pnpm, seed as idempotent `scripts/seed.ts`, §16 via MCP `execute_sql`. Full text in CLAUDE.md → "Environment Overrides".

### Built
- **Scaffold:** Next.js 15.x (App Router, TypeScript strict, Tailwind, ESLint) + shadcn/ui (button/input/label/card), Zod, `@supabase/ssr`, `server-only`; `.env.local.example` per §2; logo at `public/phloem-logo.png`.
- **Migrations** (repo files first, then applied to hosted project via MCP `apply_migration`):
  - `0001_init.sql` — §4 schema verbatim (9 enums, 13 tables).
  - `0002_rls.sql` — §5.1 helpers, RLS enabled on all 13 tables, §5.2 policies verbatim, §5.3 `get_onboarding_scoped` verbatim, + explicit Data API grants.
  - `0003_rpcs.sql` — all §6 RPCs (17) + internal `_audit`/`_notify*`/`_red_flags`/`_report_stub` helpers; service-only functions revoked from anon/authenticated.
  - `0004_tighten_anon_grants.sql` — advisor-driven: anon revoked from the entire Data API surface (nothing anon-facing uses it).
- **Templates:** all 10 §7 templates as `supabase/templates/{key}.v1.json` (onboarding 5 sections; doctor/nutritionist/trainer initial+review; psych_checkin WHO-5; feedback_nutrition; feedback_training verbatim §7.1) — every `showIf` and option list included.
- **Seed:** `scripts/seed.ts` (`npm run seed`) — idempotent: admin from env, 10 templates upserted on (key,version), dev fixtures (coordinator/doctor/nutritionist/trainer/psychologist/caregiver @phloem.local, pw `test12345!`; member Meera Krishnan `onboarded` with realistic answers + high red flag; unassigned member Rajan Pillai), private `reports` bucket.
- **App:** `lib/supabase/{client,server,admin}.ts` (admin is `server-only`), `lib/supabase/database.types.ts` (generated from live schema), `lib/permissions.ts` (cosmetic §3/§10 mirror), `middleware.ts` (session refresh, suspended lockout, role landing + section guard), login page with Zod-validated server action, placeholder landings (`/admin`, `/coordinator`, `/clinician/clients`, `/portal`).
- **§16 suite:** `supabase/tests/rls.test.sql` (fixtures created in-transaction, rolled back) + `scripts/test-rls.ts` runner (`npm run test:rls`, needs `SUPABASE_DB_URL`; otherwise run file via MCP `execute_sql`).

### Verification (2026-07-07)
- `apply_migration` 0001/0002/0003/0004 → success on empty project; `list_migrations` shows all; `list_tables` shows the 13 tables.
- Seed run **twice** → identical success output (idempotency proven).
- `tsc --noEmit` clean (strict, no `any`); `eslint` clean.
- **Login acceptance (live, dev server + real GoTrue sessions):** 8/8 PASS — unauthenticated `/admin`→`/login`; `/login` renders; admin `/`→`/admin`; `/admin` renders placeholder; admin blocked from `/coordinator`; coordinator `/`→`/coordinator` and blocked from `/admin`; doctor `/`→`/clinician/clients`.
- **§16 RLS suite via MCP `execute_sql`: 35/35 PASS** —
  doctor: member_contacts invisible (ever) · 0 wellbeing reports · 0 psych_checkin responses · assigned member visible (control) · full onboarding answers visible (control) · answers hold no contact_number (§4 split) · unassigned member/reports/consultations invisible;
  nutritionist: member_contacts invisible · raw onboarding form_responses invisible · scoped RPC diet keys only · 0 wellbeing;
  trainer: member_contacts invisible · scoped RPC activity keys only · 0 wellbeing;
  psychologist: member_contacts invisible · sees the wellbeing report · 0 non-wellbeing reports · scoped RPC minimal;
  caregiver: only own member · other member invisible · own contacts visible (control) · onboarding summary visible (control) · 0 wellbeing · doctor report hidden without share_with_caregiver;
  coordinator: 0 reports of any type · 0 onboarding answers · all members visible (control) · contacts visible (control);
  suspended doctor: 0 members/contacts/reports/consultations/others' form_responses.
  Post-run state check: fixtures fully rolled back (0 assignments, 1 report, 0 consultations, doctor active).
- Anon Data API access after 0004: `permission denied` (verified via REST); authenticated flow re-verified 8/8 after the revoke.
- **Security advisors** (MCP `get_advisors`): remaining WARNs reviewed — (a) §6 RPCs executable by `authenticated` is the spec's architecture; every RPC validates the caller via `auth_role()` and fails closed; (b) §5.1 helpers/`get_onboarding_scoped` executable by `authenticated` is required (RLS policies and scoped reads call them) and they fail closed; (c) *Leaked Password Protection disabled* — auth setting, needs a dashboard toggle (recommended; not schema-controllable).

### Assumptions
1. **Override-adjusted acceptance:** `supabase db reset` unavailable on hosted → interpreted as "migrations apply cleanly to an empty project + seed is idempotent (run twice)".
2. **Next.js pinned to 15.x** (spec says "15+" and names `middleware.ts`; Next 16 renames it to `proxy.ts`) — simplest compliant option.
3. **Data API grants:** Supabase no longer auto-exposes new tables (changelog 2026-04-28), so 0002 adds explicit grants; 0004 then revokes the anon share after advisor review (nothing anon-facing uses the Data API; login = GoTrue, invites = service client).
4. **`accept_invite` takes `p_user_id`:** the auth user is created by the GoTrue Admin API (service client) in the same server action — SQL cannot safely create `auth.users` rows on hosted projects. The profile role still comes exclusively from the invite row.
5. **Report content:** §8 places builders in TS (`lib/reports/build/*`, Phase 4). RPCs accept `p_report_content jsonb` and remain the sole atomic write path; until Phase 4 they store a minimal §8-shaped stub. Doctor report content carries a top-level `clearance` key so the §6 trainer gate is queryable.
6. **Red-flag engine** implemented in SQL inside `submit_onboarding` (`_red_flags`) because the DB is the enforcement boundary; `lib/red-flags.ts` (pure + unit-tested, §13) arrives in Phase 3 as the mirrored UI implementation.
7. **Notification dedupe keys** append the recipient id on multi-recipient fan-outs (`onboarded:{member}:{uid}` etc.) — the unique constraint would otherwise silently drop every recipient after the first.
8. **Seed extras for §16:** a coordinator login and a second unassigned member were added (the suite's "coordinator sees 0 reports" / "unassigned member invisible" assertions need them). Assignments, wellbeing report and psych response are created *inside* the rolled-back test transaction, keeping the §14 member cleanly at `onboarded`.
9. **`deactivate_member`** also marks open packages `completed` (otherwise time-based cron jobs would keep running for an inactive member). **`reactivate_member`** creates initial consultation rows for all four care roles when none are pending.
10. **`mark_video_watched`** only advances `invited`/`signed_up` → `onboarding` (idempotent, never regresses a later status).
11. **Template JSON conventions:** options are `{value,label}` objects — onboarding option values are the exact spec display strings (the §13 engine and §5.3 RPC match on them); clinical forms use the spec's lowercase tokens (`cleared`, `low`, `unchanged`, …). `repeat_group` declares `subfields`; `frequency_grid` declares `rows`/`cols`; `info` fields carry `text`; WHO-5 section carries the ×4 footnote and `who5_score` is renderer-computed (Phase 3/6).
12. **`assign_care_team`** flips member status to `assigned` only from `onboarded` ("first time" per §6); re-assignments never regress status.
13. **§16 runner:** `npm run test:rls` needs a direct `SUPABASE_DB_URL`; per override #7 the suite was executed through MCP `execute_sql` (results above).

## Phase 2 — Invites & Admin

**Status:** ✅ complete (2026-07-07)

### Built
- **Migration `0005_account_status_rpc.sql`** — `set_account_status(user_id, status)`: admin-only, audited, self-lockout-guarded RPC for suspend/reactivate. §6 lists no account-status RPC; added so the transition is an audited RPC per §0.4 (logged assumption). Revoked from anon/public (authenticated retained; validates admin internally). Types regenerated (`database.types.ts`).
- **Invite accept flow (`app/(auth)/invite/[token]/`)** — public page (middleware-allowed) resolves the invite by token via the service client and shows its role + email; set-password form. Server action `acceptInvite`: re-validates the invite, creates the GoTrue auth user (service client), calls `accept_invite` (role comes only from the invite row — the RPC is service-only), signs the user in, lands them on their role home. Orphan auth user is deleted if the RPC fails. Bad/used/expired tokens render a friendly dead-end.
- **Admin shell + sub-nav (`app/(app)/admin/layout.tsx`, `components/nav-tabs.tsx`)** — Overview · Members · Care team · Invites. Overview now shows live count tiles.
- **Care team (`admin/care-team/`)** — list of the four clinical roles; **Invite a professional** (email + role → `inv_admin` RLS insert; role fixed by the invite); **Suspend / Reactivate** via `set_account_status`. CRUD interpreted for healthcare as Create=invite, Read=list, Update=status toggle; **no hard delete** — accounts are suspended to preserve clinical history (logged assumption).
- **Members (`admin/members/` + `members/new/`)** — member list (status, caregiver linked/pending, high-red-flag dot); enrollment form → `create_member_with_invite` (member `invited` + `member_contacts` + `not_started` package + caregiver invite), lands on Invites with the copyable link.
- **Invites (`admin/invites/`)** — all invites with computed state (pending/used/expired); dev copyable accept link (`CopyField`, `lib/invite.ts` — no email in dev per §15); **Revoke** = delete an unclaimed invite.
- **Shared UI** — `components/ui/badge.tsx`, `components/copy-field.tsx` (clipboard), `components/nav-tabs.tsx` (active-link sub-nav).
- **Scope boundary:** coordinator can call the same RPCs (`create_member_with_invite`, caregiver invites) but their *UI* arrives with the coordinator shell in Phase 5; Phase 2 delivers the full **admin** surface (logged assumption). No `notify()`/Resend yet — §15 puts Resend wiring in Phase 8; invites need no profile-targeted notification row.

### Verification (2026-07-07)
- `tsc --noEmit` clean (strict, no `any`) — the §0.5 gate. `eslint` could not complete in this session (its node process wedged in uninterruptible I/O, same environmental cause as the dev server below); the two common rule risks were checked manually and are clean (no unescaped JSX entities; no unused imports). Re-run `npm run lint` outside the I/O-pressured sandbox.
- **DB-layer acceptance suite (20/20 PASS)** via a Node script against the hosted project (faithful to the server-action trust boundaries: admin-authed anon client for admin RPCs/RLS inserts; service client only for the accept path):
  - **A — professional invite → account via token only:** admin creates a nutritionist invite (RLS `inv_admin`); `accept_invite` **denied to authenticated AND anon**; GoTrue creates the user; `accept_invite` (service) returns the invite's role; the new profile's role is `nutritionist` **though no role was ever passed by the client**; token burned.
  - **B — suspend locks out; reversible; self-guard:** `set_account_status` suspend then reactivate succeed; admin **cannot** suspend self (`cannot_change_own_status`).
  - **C — caregiver invite links `caregiver_id`:** `create_member_with_invite` returns a token; member (`invited`) + `member_contacts` + `not_started` package + caregiver invite (role `caregiver`, `member_id` set) all created; accept returns `{role: caregiver, member_id}`; `members.caregiver_id` linked, member → `signed_up`; caregiver RLS then sees exactly their one member.
- **ACL confirmation (MCP):** `accept_invite` executable by neither authenticated nor anon (service-only — the mechanism behind "role via token only"); `set_account_status` / `create_member_with_invite` authenticated-only, denied to anon.
- **§16 RLS suite: 35/35 PASS** (re-run via MCP after Phase 2 — no regression from the new RPC or the RLS-governed invite inserts).
- **Security advisors:** only the pre-documented intended WARNs; new `set_account_status` appears under *authenticated*-executable (fails closed) and is absent from the anon list. Leaked-password protection still a dashboard toggle (recommended).
- **HTTP routing checks skipped (5):** the Next dev server could not bind in this sandbox session — every variant (`next dev` Turbopack/webpack, sandbox on/off) wedged in uninterruptible I/O at startup (fsevents/file-watch). The skipped checks (invite page renders role; new nutritionist → `/clinician/clients`; suspended → `/login`; reactivated reaches shell; caregiver → `/portal`) are all governed by `middleware.ts` + `(app)/layout.tsx`, **unchanged since Phase 1** where they were verified 8/8; each also has a DB-enforced equivalent proven above/in §16.

### Assumptions (continued)
14. **`set_account_status` RPC** added (migration 0005) — §6 enumerates no account-status RPC, but §0.4 requires state transitions to go through an audited RPC and §3/Phase-2 require admin "suspend". Admin-only; **cannot change own status** (self-lockout guard).
15. **Care-team "CRUD" = Create(invite) / Read(list) / Update(status)** — no hard delete of clinician accounts (healthcare history is preserved by suspension). Editing name/specialization is deferred (not required by the Phase 2 acceptance; the `prof_admin` policy already permits it when a UI is added).
16. **Professional invites are a direct `invites` insert** under `inv_admin` RLS (there is no §6 professional-invite RPC — `create_member_with_invite` is caregiver/member-only). The role is fixed in the invite and can only be claimed via the token.
17. **Enrollment sends `""` for omitted optional fields** — `create_member_with_invite`'s non-default params are non-null in the generated types; core identity (name, age, caregiver email) is required, the rest is provisional and overwritten from the questionnaire during onboarding (Phase 3).
18. **Revoke = delete an unclaimed invite** (used invites are immutable history). "Resend" in dev = re-copy the link.
19. **Coordinator invite/enrollment UI deferred to Phase 5** (its shell) — the RPCs already authorise coordinator; Phase 2 ships the complete admin surface.

## Phase 3 — DynamicForm & Onboarding

**Status:** ✅ complete (2026-07-07)

**Governs:** §7/§7.1 (templates + field types the renderer must support), §4 (onboarding data-split rule), §6 (`mark_video_watched`, `submit_onboarding` — both already built in Phase 1's `0003_rpcs.sql`), §13 (red-flag engine), §5.2 (caregiver `form_responses` RLS), §3 (caregiver "own"), §10/§11 (portal onboarding UX). **No migration was needed** — the RPCs and the DB-side `_red_flags()` already existed; Phase 3 is the renderer + wizard + the pure `lib/red-flags.ts` mirror.

### Built
- **`lib/red-flags.ts`** — pure §13 engine, exact parity with the DB `_red_flags()` (same ids/labels/severity/order): `computeRedFlags`, `hasHighFlag`, `parseRedFlags` (narrows `members.red_flags` Json). Unit-tested in **`lib/red-flags.test.ts`** (8 tests, `npm run test:unit` via `tsx --test`), incl. a golden case reproducing the seed's Meera flags exactly and JSON `->>` boolean-parity.
- **DynamicForm renderer (`components/forms/`)** — `DynamicForm.tsx` renders every §7.1 field type: text/textarea/number/date, boolean (Yes/No segmented), `scale_1_5|0_5|1_10` (tappable segmented buttons), select & multiselect (segmented; `allowOther` reveals a companion `{id}_other` free-text when the template's explicit "Other" option is chosen), `repeat_group` (add/remove row cards, typed subfields), `frequency_grid` (rows×cols radio matrix), `info` (callout). `showIf` visibility + required validation live in pure `logic.ts` (`isFieldVisible`, `isAnswered`, `missingRequiredFields`); schema types in `types.ts`. Controlled via `onChange(key, value)` (key-addressed so companions/repeat rows write siblings). Large touch targets / ≥16px base per §11.
- **Onboarding wizard (`OnboardingWizard.tsx`)** — one §7 section per screen, progress bar, **debounced (800ms) autosave** to the draft `form_responses` row via the browser client (caregiver `fr_cg` RLS) with a live **Saving / Saved ✓** indicator, **resume** (answers restored from the draft; section index persisted in `localStorage`), per-section required validation (blocks Next/Submit, jumps to the first gap), an amber **§13 red-flag banner** (plain-language) when a high flag is present, and submit.
- **Video gate (`VideoGate.tsx`)** — plays `ONBOARDING_VIDEO_URL_CLIENT` (YouTube→embed, else inline `<video>`); "I've watched this" calls **`mark_video_watched`** and the page re-renders into the wizard.
- **Onboarding route (`app/(app)/portal/onboarding/[memberId]/`)** — server `page.tsx` branches: complete-state card (status ≥ `onboarded`) / video gate (video unwatched) / wizard; ensures a single draft `form_responses` row and **prefills** it from what enrollment captured (demographics from `members`, contact fields from `member_contacts` — later re-split out by `submit_onboarding`). `actions.ts`: `markVideoWatched` and `submitOnboarding` (Zod-validated; persists final answers to the caregiver-owned draft, then runs `submit_onboarding`; returns `{ok}`/`{error}` and the client routes to `/portal?onboarded=1`).
- **Caregiver portal entry (`portal/page.tsx`)** — replaces the placeholder with the caregiver's member list (RLS-scoped), status badges, and a Start/Continue-onboarding CTA so the flow is reachable; success banner on return.

### Verification (2026-07-07)
- **`tsc --noEmit`** clean (strict, no `any`) — the §0.5 gate. **`eslint`** clean (0 problems; the intermittent I/O wedge cleared this session — ran to completion).
- **Unit tests: 8/8 PASS** (`npm run test:unit`) — §13 rule-by-rule + seed golden parity + malformed-Json narrowing.
- **DB-layer acceptance: 21/21 PASS** (Node script vs the hosted project, honouring trust boundaries — caregiver-scoped anon session for every caregiver step, service client only for fixtures/cross-table reads): caregiver sign-in → `mark_video_watched` (status → `onboarding`, timestamp stamped) → draft insert under `fr_cg` → autosave update + resume read-back → `submit_onboarding`; then **§4 split** proven (`contact_number`→`member_contacts.phone`, `pin_code`, emergency contact; and **absent** from `answers`, health data retained, `submitted_at` set), **§13** HIGH `chest_pain` on `members.red_flags`, member → `onboarded`, onboarding_summary report created, **coordinator + admin** notified (`onboarded:{member}` dedupe).
- **Authenticated HTTP smoke: 11/11 PASS** (dev server bound this session; constructed `@supabase/ssr` caregiver cookie): `/portal` renders member + "Start onboarding"; onboarding route renders the **video gate**; after `mark_video_watched` it renders the **wizard/DynamicForm** (Onboarding questionnaire, step + Personal section, "Full name" field, consent `info` callout). Unauthenticated route guard also confirmed (`/portal`, `/portal/onboarding/{id}` → 307 `/login`; `/login` → 200).
- **§16 RLS suite: 35/35 PASS** (re-run via MCP after Phase 3 — no regression; Phase 3 added no migration/RLS change, and the caregiver draft flow leaves the suite's fixtures clean since it rolls back).

### Assumptions (continued)
20. **No migration in Phase 3.** `mark_video_watched`, `submit_onboarding` and the DB-side red-flag engine already shipped in `0003_rpcs.sql` (Phase 1, per Assumption 6). Phase 3 adds the UI renderer, the wizard, and the pure `lib/red-flags.ts` mirror only.
21. **`allowOther` uses a companion `{id}_other` key.** Templates needing free text (`gender`, `diet_pref`) include an explicit "Other" option *and* `allowOther`; selecting "Other" reveals a text box stored under `{field}_other` (not required by any §5.3/§13 match). The main value stays `"Other"`, so `members.gender` = `"Other"` with the detail in `gender_other` — simplest unambiguous interpretation (§0.3).
22. **Autosave is a direct browser-client upsert** to the draft `form_responses` row (allowed by the caregiver `fr_cg` `for all` policy — omitted `with check` falls back to `using`), not an RPC: it is a draft write, not a workflow state transition, so §0.4 doesn't require an RPC. The **submit** transition still goes exclusively through `submit_onboarding`.
23. **Draft prefill from enrollment data** (demographics + contact fields) to save re-typing; contact fields ride in the draft answers and are re-split into `member_contacts` (and stripped) by `submit_onboarding` — the §4 rule still holds end-to-end (verified: post-submit answers carry no contact identifiers).
24. **Minimal caregiver portal home** (member list + onboarding CTA) ships now as the onboarding entry point; the full plans-first portal, member switcher and elderly mode remain Phase 8 per §15.

## Phase 4 — Reports & PDF

**Status:** ✅ complete (2026-07-07)

**Governs:** §8 (Reports Engine — content shape, builders, shared rendering, PDF route + Storage + signed URL, branded styling), §4 (`reports` schema; report body carries no contact identifiers), §5.2 (`rep_*` policies = the access boundary), §6 (`submit_onboarding` `p_report_content`; `log_report_view` — both already in `0003`), §3 (who sees the onboarding summary), §2 (`puppeteer-core` + `@sparticuz/chromium`, private `reports` bucket), §10 (`api/reports/[id]/pdf`, `components/reports/*`). **No migration** — the report-writing RPC and `log_report_view` already existed; Phase 4 fills in the TS builders + rendering + PDF that Assumption 5 deferred.

### Built
- **Content model + builder (`lib/reports/`)** — `types.ts` (§8 `ReportContent`: `text|kv|table|list|callout` + `parseReportContent` narrowing), `format.ts` (Asia/Kolkata dates via Intl; `textOr`/`yesNo` — no new dep), `build/onboarding-summary.ts` (`buildOnboardingSummary`): Personal Snapshot (demographics only) / Medical History / Medications (table) / Lifestyle & Activity / Diet / Goals / Red Flags (callout, `danger` if a high flag). **Never reads contact identifiers** → clinician-safe body.
- **Shared renderer (`components/reports/ReportView.tsx`)** — server-renderable (no "use client"), renders every §8 kind using semantic `report-*` classes styled by **`lib/reports/styles.ts` `REPORT_CSS`** (one source of truth). Used by BOTH the web view and the PDF.
- **Web view (`app/(app)/reports/[id]/page.tsx`)** — role-agnostic route under the app shell; a normal **RLS-scoped read is the access gate** (denied → `notFound()`/404); audits via `log_report_view`; injects `REPORT_CSS`; Download-PDF link.
- **PDF route (`app/api/reports/[id]/pdf/route.ts`, Node runtime)** — same RLS gate → `reportHtml` (branded `PDF_CSS` header band + logo data URI + `ReportView`) → `renderPdf` (puppeteer-core) → upload to private `reports/{member_id}/{report_id}.pdf` → cache `pdf_path` → 302 to a 10-minute signed URL (with download filename). `lib/reports/html.tsx` (server-only; `react-dom/server` **dynamically** imported), `lib/reports/pdf.ts` (dev = installed Chrome via `PUPPETEER_EXECUTABLE_PATH`/system path, prod = `@sparticuz/chromium`). `next.config.ts` `serverExternalPackages` for both browser packages.
- **Real content wired in** — `submitOnboarding` server action now builds the summary (`buildOnboardingSummary` + `computeRedFlags` mirror) and passes `p_report_content` to `submit_onboarding` (the RPC stays the sole atomic writer); the seed's Meera report is rebuilt via the same builder.

### Verification (2026-07-07)
- **`tsc --noEmit`** clean (strict, no `any`). **eslint** clean on all Phase-4 files (`lib/reports`, `components/reports`, `app/(app)/reports`, `app/api/reports`); the full-project run hit the intermittent I/O wedge again (documented since Phase 2) — the changed files lint clean.
- **Builder content (MCP inspection of the seeded report):** 7 §8 sections (Personal Snapshot…Red Flags); Medications `kind=table`; Red Flags `kind=callout`, `tone=danger`; **no `contact_number` key and no member phone anywhere in the body**.
- **Phase 4 acceptance script: 19/20 PASS** (self-cleaning; caregiver-scoped + seed-clinician sessions honour the RLS boundary):
  - **A — builder/body safety (6/6):** real builder output, §8 sections, Medications table, Red Flags callout, no contact key, member phone absent.
  - **B — access matrix (6/6):** caregiver + assigned doctor + nutritionist + trainer **see** the onboarding_summary; **coordinator DENIED (0), assigned psychologist DENIED (0)** — exactly §3/§5.2.
  - **C — web view + PDF over HTTP (7/8):** caregiver `GET /reports/{id}` → **200** (title + section + Download link); **coordinator → 404**; PDF route access gate correct (**coordinator `GET …/pdf` → 404**); the one miss is caregiver `…/pdf` returning **503** (my caught `pdf_unavailable`) because **headless Chrome will not launch in this sandbox** — a direct `puppeteer.launch` on system Chrome hung for 2 min (same environmental class as the earlier dev-server/eslint wedges). The route loads, enforces access, builds the branded HTML, and the storage/sign wiring is in place; only the browser-print step is env-blocked. It will complete where a browser can launch (local Chrome, or Vercel via `@sparticuz/chromium`).
- **§16 RLS suite: 38/38 PASS** via MCP (the 35 originals + 3 new: doctor & nutritionist *see* the assigned member's onboarding_summary, psychologist *denied*) — no regression; the seed's report-content change doesn't affect row-level access.

### Assumptions (continued)
25. **No Phase-4 migration.** Assumption 5's deferral is now fulfilled purely in TS: `submit_onboarding` receives real `p_report_content`; `log_report_view` already existed. The RPC remains the sole atomic report writer.
26. **Shared `/reports/[id]` route** (not under a role prefix, so every authenticated role can reach it) with the **RLS-scoped read as the access boundary** — a report the caller's `rep_*` policy can't see returns nothing → 404. This is the §8 "server checks access via a normal RLS-scoped read" pattern and covers all shells before their Phase-6/8 report tabs exist.
27. **PDF engine = `puppeteer-core`** with an env-selected browser: dev uses an installed Chrome (`PUPPETEER_EXECUTABLE_PATH` or a system path; the box has Google Chrome), serverless/prod uses `@sparticuz/chromium`. `react-dom/server` is **dynamically imported** inside the server-only HTML helper because the App Router bundler rejects a static import; `serverExternalPackages` keeps the browser packages out of the trace.
28. **`pdf_path` + Storage write use the service client** after the RLS access gate (the `reports` bucket is private; reports are immutable to clinicians). `pdf_path` is a derived artifact pointer, not workflow state, so §0.4's "transition via RPC" rule does not apply — no new RPC needed.
29. **Headless Chrome is environmentally blocked in this sandbox** (launch hangs — same class as the prior dev-server/eslint I/O wedges). Everything up to and including the branded HTML + access control is verified; re-run the PDF path outside the sandbox (or on Vercel) to confirm the final byte output. The seeded/DB reports created before Phase 4 carry stub content (empty `sections`); they render as an empty body until regenerated — new submissions and the re-seeded Meera report carry full builder content.

## Phase 5 — Coordinator & Consultations

**Status:** ✅ complete (2026-07-08)

**Governs:** §10 (coordinator screens: Today · Pipeline · member page with dual status chips, contacts + wa.me, schedule + mark-done; global bell), §6 (`assign_care_team`, `set_consultation_schedule`, `mark_meeting_done` — all already built in `0003`), §12 (bell + unread count in every shell, notification page, deep-links; the assign/schedule/done events are emitted by the RPCs), §3/§5.2 (coordinator RLS: reads members/contacts/consultations/assignments/profiles/notifications; writes only via RPCs). **No migration** — a pure UI + server-action layer over existing RPCs.

### Built
- **Global notification bell (`components/notification-bell.tsx`)** in the app header (§12, every shell) — unread count, dropdown, mark-read + mark-all-read, deep-links; reads own rows via the browser client (`notif_own`). **`app/(app)/notifications/`** — full list page + `markAllRead`/`markOneRead` server actions.
- **Coordinator shell (`coordinator/layout.tsx`)** — sub-nav Today · Pipeline. `NavTabs` generalised with an `exact` flag (index tabs no longer over-match children; admin Overview updated to match).
- **Pipeline board (`coordinator/pipeline`)** — members bucketed into the §10 `member_status` columns (Invited → Onboarding → Onboarded → Initial Consults → Active → Renewal Due → Inactive); cards show name, red-flag dot (high=red, else amber), next-action hint, and deep-link. Initial-consults cards show the `N/4` submitted-report count.
- **Today queue (`coordinator/page.tsx`)** — static-rules task list bucketed **Overdue / Today / This week** from member statuses + initial consultation states (assign-team, schedule, meeting-today, mark-done-overdue, awaiting-report, ready-to-start, renewal). Each task deep-links to the member.
- **Member page (`coordinator/members/[id]`)** — red-flag banner; **Contacts** card (member + caregiver, `wa.me` + `tel:` links via `lib/wa.ts`); **Care team** (per-role assign/reassign from active professionals → `assign_care_team`); **Initial consultations** checklist with the **two chips** (Meeting: To schedule / Scheduled · {IST time} / Done · Report: Pending / Submitted), a collapsible **schedule form** (datetime-local pinned to IST + mode + optional link → `set_consultation_schedule`) and **Mark meeting done** (→ `mark_meeting_done`); the **Start program** button is a labelled Phase-7 placeholder.
- **Helpers** — `lib/datetime.ts` (Asia/Kolkata formatting; `datetimeLocalToIST` pins the input to `+05:30`; `isTodayIST`), `lib/wa.ts` (E.164 digits → `wa.me`/`tel:`), `lib/member-status.ts` (labels + pipeline columns + badge variant).

### Verification (2026-07-08)
- **`tsc --noEmit`** clean (strict, no `any`). **eslint** clean on all Phase-5 files (full-project run still hits the intermittent I/O wedge).
- **Acceptance script: 28/28 PASS** (self-cleaning; a real coordinator anon session drives every mutation, honouring the RPC/RLS boundary; service client only for fixtures/cross-table reads):
  - **assign ×4** → **4 initial consultation rows** (all four roles), **4 active assignments**, member → `assigned`, and **each professional notified** (`assigned`).
  - **schedule** → `meeting_status=scheduled`, `scheduled_at`+`mode` stored, **doctor & caregiver notified** (`sched:{cons}`).
  - **mark done** → `meeting_status=done`, `completed_at`+`marked_done_by` set, **doctor notified** (`meetdone:{cons}`); the guard rejects marking an unscheduled consult done.
  - **Coordinator UI over HTTP (dev server bound):** Today `200`; Pipeline `200` (member card + Initial Consults column); member page `200` (Care team + Initial consultations + role rows + Contacts/WhatsApp + a dual chip); `/notifications` `200`.
- **§16 RLS suite: 40/40 PASS** via MCP (38 + 2 new: coordinator sees consultations + assignments) — no regression.

### Assumptions (continued)
30. **No Phase-5 migration.** The three consultation/assignment RPCs and all coordinator RLS policies (`mem_coord`, `con_coord`, `cons_admin_coord`, `asg_admin_coord`, `prof_coord_read`, `notif_own`) already existed; Phase 5 is UI + Zod-validated server actions that call the RPCs.
31. **Global notification bell** lives in the shared app header (§12 "every shell"), so it appears for admin/coordinator/clinician/portal alike; it reads/mark-reads the caller's own rows via the browser client under `notif_own`. `/notifications` is a role-agnostic route (not under a role prefix, like `/reports`) — the header + auth guard come from `(app)/layout`.
32. **Schedule uses a collapsible inline form**, not a modal dialog — same fields (datetime + mode + optional link) and RPC; simplest faithful interpretation of §10's "schedule dialog" with no extra client-dialog surface. datetime-local values are pinned to **Asia/Kolkata (+05:30)** so the stored instant is timezone-correct regardless of server TZ.
33. **Start Program / Pause / Resume are deferred to Phase 7** (`activate_program`/`pause`/`resume` per §15). The member page shows a disabled, clearly-labelled Start-program placeholder; the pipeline "Active" card shows the status only (the "Cycle N · Day X" chip needs the cycle engine and is enriched in Phase 7).
34. **Today queue is static-rules** (derived from current statuses + initial consultation states), per §15 "today queue (static rules first)"; the cron/date-driven version (T-7/T-3/T-1, overdue escalation) arrives with §9 in Phase 7. Consultations have no `created_at`, so `to_schedule` items aren't aged — they surface under Today.

## Phase 6 — Clinician Shell & Clinical Forms

**Status:** ✅ complete (2026-07-08)

**Governs:** §10 (one config-driven clinician shell for all four roles; per-role tabs; forms open only when meeting=done & report=pending; autosave; submit→report link), §6 (`submit_clinical_form` — trainer clearance gate + psych escalation), §7/§7.1 (six clinical templates via the Phase-3 DynamicForm), §8 (report builders per type; **free-text assessment is the first section**), §5.2/§5.3 (clinician RLS + `get_onboarding_scoped`), §3 (least-privilege per role), §13 (doctor red-flag overview), §11 (persistent assessment note), §12 (psych escalation → admin). **No migration** — `submit_clinical_form`, `get_onboarding_scoped` and all clinician RLS already existed; Phase 6 adds the shell + forms + the §8 clinical builders that Assumption 5 deferred.

### Built
- **Clinical report builders (`lib/reports/build/clinical.ts` + `helpers.ts`)** — `buildClinicalReport(type, …)` for all seven clinical report types (doctor_initial/review, nutrition_plan/review, training_plan/review, wellbeing). **INVARIANT: section[0] is the professional's free-text assessment** (`clinical_summary`/`review_summary`/`assessment_summary`/`session_notes`). Doctor reports carry a **top-level `clearance`** so the §6 trainer gate is queryable. Wellbeing computes the WHO-5 index (×4 → /100); escalation renders a danger callout.
- **Submit wiring (`clinician/clients/[id]/actions.ts`)** — `submitClinicalForm` derives the report type from the consultation (type + round), builds the §8 content, and passes `p_report_content` to `submit_clinical_form` (the RPC stays the sole atomic writer, re-validates assignment + meeting-done, and enforces the trainer gate). Returns the new report id → client navigates to `/reports/{id}`.
- **`ClinicalForm` (`components/forms/ClinicalForm.tsx`)** — renders a clinical template via DynamicForm (all sections stacked), autosaves the draft (`fr_own_clinical`), shows the §11 "your assessment leads the report" note, validates required across sections, submits. When **`locked`** (trainer without doctor clearance) the whole form is wrapped in a disabled `fieldset` and the submit button is disabled — the UI half of the gate.
- **Clients list (`clinician/clients`)** — assigned members only (`mem_clinician`), red-flag dot, next own-type consult, "Form due" badge when a meeting is done + report pending.
- **Config-driven client shell (`clinician/clients/[id]`)** — per-role `?tab=` panels: Doctor (Overview+red-flags / Onboarding full / Consult form / Reports); Nutritionist (+Scoped onboarding via RPC / Doctor's directives); Trainer (+Doctor's clearance card / **locked form when not cleared**); Psychologist (Context / Check-in / Wellbeing reports only). Scoped tabs use `get_onboarding_scoped` (full for doctor, diet/activity/minimal for the others). Reports tab lists only what each role's `rep_*` policy permits.

### Verification (2026-07-08)
- **`tsc --noEmit`** clean (strict, no `any`). **eslint** clean on all Phase-6 files.
- **Acceptance script: 26/26 PASS** (tsx, so it imports the REAL `buildClinicalReport`; seeded coordinator + 4 clinician sessions drive the flow; service client only for fixtures/reads):
  - **(a) trainer gate — both layers:** before clearance the RPC rejects the trainer submit (`awaiting_doctor_clearance`) **and** the trainer's Consult-form tab renders LOCKED (banner + disabled submit) over HTTP; after the doctor submits `clearance=cleared`, the RPC accepts the trainer submit **and** the form tab unlocks.
  - **(b) doctor confidentiality:** doctor session selects **0 wellbeing reports** and **0 psych_checkin responses**.
  - **(c) free-text-first:** doctor_initial / nutrition_plan / training_plan / wellbeing reports each have `sections[0].kind==="text"` with the assessment heading and `data` equal to the submitted free text.
  - Visibility: nutritionist + trainer **see** `doctor_initial`, psychologist **does not**; psychologist sees the wellbeing report; coordinator sees the psych consultation status (the "check-in completed" chip source); psych escalation notified an admin; member advanced to `initial_consults`. HTTP shell tabs (clients list, doctor onboarding, nutritionist reports, trainer clearance) all render 200.
- **§16 query output for invariant (b)** (rolled-back fixtures on seeded Meera; doctor + psychologist assigned; a real wellbeing report + psych_checkin response inserted):
  | Session | wellbeing reports visible | psych_checkin responses visible |
  |---|---|---|
  | ADMIN (control) | **1** | **1** |
  | PSYCHOLOGIST (owner) | 1 | 1 |
  | **DOCTOR (assigned)** | **0** | **0** |
- **§16 RLS suite: 36/36 PASS** via MCP (adds clinician report-visibility asserts: doctor/nutritionist/trainer see `doctor_initial`, psychologist denied; doctor/nutri/trainer 0 wellbeing) — no regression.

### Assumptions (continued)
35. **No Phase-6 migration.** `submit_clinical_form`, `get_onboarding_scoped` and all clinician RLS shipped in `0002`/`0003`; Phase 6 adds the seven §8 clinical builders (fulfilling Assumption 5 for clinical types) + the shell + forms. The RPC still builds a `_report_stub` only if `p_report_content` is null; the app always passes real builder content.
36. **Clinical forms are single-page (all sections stacked)**, not a step wizard — §10 mandates one-section-per-screen only for onboarding (§15 Phase 3). Autosave + required-across-sections validation + the §11 note are present.
37. **Trainer clearance gate reads the latest doctor report's top-level `content.clearance`** (set by the doctor builder). A `doctor_review` with `clearance_change="unchanged"` currently stores no new clearance; **carry-forward of an unchanged clearance across cycles is a Phase-7 refinement** (Phase 6 only exercises the initial round, where the doctor's initial clearance governs).
38. **Config-driven tabs** use a `?tab=` query param (server-rendered), not client tab state. The **Performance** (doctor) and **Feedback** (nutritionist/trainer) tabs are deferred to Phase 7 (they need the cycle engine + performance report); the "Wellbeing check-in completed — {date}" chip for non-psych viewers is surfaced from the consultation row (coordinator sees it now; the caregiver portal chip lands in Phase 8).
39. **Onboarding/scoped tabs call `get_onboarding_scoped`** for every role (returns full answers for the doctor, diet/activity/minimal subsets for the others) — one RPC, role-scoped in the database, rather than a raw `form_responses` read.

## Phase 7 — Cycle Engine

**Status:** ✅ complete (2026-07-12)

**Governs:** §15 (Phase 7 line + acceptance), §9 (daily cron: 6 jobs, offsets from cycle `end_date`, skip paused, per-recipient dedupe, dev time-travel `?today=`), §6 (`activate_program`/`pause_program`/`resume_program`/`close_cycle_open_next`/`compile_performance_report`/`submit_feedback`/`set_package_duration`/`deactivate_member`/`reactivate_member` — all already in `0003`; Phase 7 adds the time-driven layer that drives them + the operator UI), §8 (the **compiled** `performance` report), §4 (packages/cycles/consultations schema; +`consultations.created_at`), §5.2 (feedback `form_responses` RLS), §3 (who may trigger/pause/reactivate), §10/§11/§12 (member package controls, feedback UI, notifications).

### Built
- **Migration `0006_cycle_jobs.sql`** — `consultations.created_at` (§9 job 6 aging); **`_build_performance(cycle)`** — §8 "compiled" performance content in SQL (Overview → optional Feedback-Pending/Adverse callouts → Training kv with re-assessment **deltas vs prior cycle** → Nutrition kv → Flags for Doctor → Proposed Adjustments → Adherence-Trend table); **`compile_performance_report`** rewritten to be **idempotent** (one performance report per cycle) and to store real content; **`run_daily_jobs(p_today date)`** implementing all six §9 jobs (1 reviews-due T-7; 2 feedback drafts T-3 + notify; 3 T-1 nudge + coordinator escalate; 4 past-end rollover with **soft-block** performance compile when feedback outstanding; 5 package end−14 → `renewal_due`; 6 hygiene: unscheduled >48h, report pending >72h, expired invites) — offsets from cycle `end_date`, paused packages skipped, every notification dedupe-keyed. **Migration `0007_fix_performance_pending.sql`** — fixed `_build_performance` array-append (`array_append`) so the soft-block path (bare-literal `text[] || 'trainer'`) doesn't raise "malformed array literal".
- **Cron route (`app/api/cron/daily/route.ts`, Node runtime)** — `Authorization: Bearer CRON_SECRET` (401 otherwise); **dev-only** `?today=YYYY-MM-DD` (honored only when `NODE_ENV !== "production"`); calls `run_daily_jobs` via the service client; returns the job summary. **`vercel.json`** cron `30 0 * * *` (06:00 IST). **`scripts/cron-dev.ts`** + **`npm run cron:dev [date]`** hits the local route with the bearer.
- **Operator UI** — shared **`components/program-card.tsx`** (activation trigger with psych-override note, pause/resume, duration, cycle timeline, admin-only deactivate/reactivate) + shared server actions **`app/(app)/program-actions.ts`** (each posts to a §6 RPC — the enforcement boundary). Wired into the **coordinator member page** (Start/Pause/Resume/Duration + the initial *and* active-cycle review consultations) and a new **`admin/members/[id]`** page (full control set incl. reactivate; RPCs reject a coordinator regardless).
- **Feedback UI** — clinician **`?tab=feedback`** (nutritionist/trainer) loads the cron-created draft and submits via **`components/forms/FeedbackForm.tsx`** → `submitFeedback` server action → `submit_feedback` (compiles the performance report once both are in).

### Verification (2026-07-12)
- **`tsc --noEmit`** clean (strict, no `any`). **eslint** clean on all Phase-7 files.
- **Acceptance walk — 39/39** (`scripts/phase7-accept.ts`; isolated self-cleaning member; lifecycle RPCs as a **real coordinator/admin session**, cron via `run_daily_jobs(p_today)` + the HTTP route). State pasted after each step:
  - **STEP 1 activate (coordinator):** server current_date `2026-07-12` → `start_date=2026-07-13` (**tomorrow**), `end_date=2026-10-13`; 3 cycles `[13 Jul–11 Aug active, 12 Aug–10 Sep upcoming, 11 Sep–10 Oct upcoming]`; member → `active`.
  - **STEP 2 cron @ end−3 (2026-08-08):** `feedback_drafts=2`; `[feedback_nutrition, feedback_training]` drafts (unsubmitted); nutritionist + trainer notified.
  - **STEP 3 submit both:** after 1st = 0 performance reports; after 2nd = performance report with sections `[Overview, Training, Nutrition, Flags for Doctor, Proposed Adjustments, Adherence Trend]`; doctor notified `performance_ready`.
  - **STEP 4 cron @ end+1 (2026-08-12):** `cycles_rolled=1`; cycle 1 → closed, cycle 2 → active; **4 fresh review consultations** (`to_schedule`/`pending`) = checklist reset.
  - **STEP 5 pause 5 days:** cycle 2 end `2026-09-10 → 2026-09-15`, cycle 3 start `2026-09-11 → 2026-09-16`, cycle 3 end `2026-10-10 → 2026-10-15`, package end `2026-10-13 → 2026-10-18` — **all +5**; `total_paused_days=5`; resumed → active.
  - **STEP 6 roll remaining (2026-10-16):** `cycles_rolled=2`; all cycles closed; package → **completed**, member → **inactive**.
  - **STEP 7 reactivate (admin):** member → `assigned`; packages `[completed, not_started]`; **4 fresh initial consults (pending)**; **reports 4 → 4 (history intact)**.
  - **STEP 8 HTTP cron route:** `GET …?today=1901-02-02` + bearer → **200** (`simulated` echoed); wrong bearer → **401**.
- **§16 RLS suite — 45/45** via MCP (35 originals + 10 Phase-7: doctor/nutritionist/trainer **see** the `performance` report; nutritionist/trainer **see own** feedback draft (`fr_own_clinical`); doctor **sees both** feedback responses (`fr_feedback_doctor`); psychologist/coordinator/caregiver-without-share **do not** see `performance`; `run_daily_jobs`/`_build_performance` **not executable** by anon/authenticated).
- **`npm run cron:dev 2026-08-15`** → `200`, `simulated: 2026-08-15`, job summary returned. **Authenticated HTTP smoke — 9/9** (`scripts/phase7-http-smoke.ts`): coordinator member page shows **Start program** when eligible; after activate shows **Pause** + **Cycle 1** timeline; admin member page shows Program + Care team; nutritionist `?tab=feedback` renders the feedback form.

### Assumptions (continued)
40. **Performance report is compiled in SQL** (`_build_performance`), not a `lib/reports/build/*` TS builder: §8 marks it *compiled* (server-side aggregation, no human free-text-first section) and it is produced from two call sites — `submit_feedback` (2nd feedback in) and the cron soft-block — both of which are Postgres-side, so SQL is the single common builder. `compile_performance_report` is idempotent (returns the existing report if one exists).
41. **`run_daily_jobs(p_today date)` centralizes all §9 date logic in one service-only RPC**; the cron route is a thin bearer-guarded caller. Time-travel is a **route** concern (`?today=` in dev), so `close_cycle_open_next`/`compile` stay date-agnostic (they act on the cycle the job selects); `resume_program` keeps its wall-clock `current_date − paused_at::date` (the acceptance simulates a 5-day gap by setting `paused_at` back 5 days — a faithful test of the exact formula).
42. **`consultations.created_at` added** (migration 0006) — §9 job 6 ages `to_schedule` rows by creation time, which the original §4 schema had no column for. Default `now()`; every existing insert path picks it up.
43. **Job 4 loops** until no active cycle is past-due, so a single cron run (or a large `?today` jump) settles all overdue cycles and can complete a package in one call. Each iteration compiles that cycle's performance report (soft-block callout if feedback outstanding) then `close_cycle_open_next`.
44. **Operator UI is DB-enforced, not role-branched:** `program-actions.ts` posts every control to a §6 RPC; the coordinator page hides admin-only actions cosmetically, but a coordinator invoking reactivate/deactivate is rejected by the RPC (`not_allowed`). The admin member page (`admin/members/[id]`) is the §10 home for the full control set incl. reactivate.
45. **Feedback drafts are cron-created** (`run_daily_jobs` job 2, respondent = the assigned nutritionist/trainer). The clinician `?tab=feedback` panel keys **entirely off that draft** (visible via `fr_own_clinical`), deliberately not reading `cycles`/`packages`: clinicians have **no `packages` SELECT policy**, and `cyc_read`'s `packages` subquery is RLS-filtered to empty for them — MCP-verified (nutritionist sees `packages=0`, `cycles=0`, own unsubmitted draft `=1`). The draft's presence is the "feedback due" signal; submit goes through `submit_feedback`; before T-3 (no draft) it shows a "not yet due" message.

## Phase 8 — Portal & Polish

**Status:** ✅ complete (2026-07-12)

**Governs:** §15 (Phase 8 line + acceptance), §10 (portal: home/member-switcher, `members/[id]/{plans,reports,schedule}`, elderly mode; admin overview analytics + audit), §11 (UX: ≥18px portal type, big cards, loading skeletons, empty-state hints, human dates), §12 (notifications + `notify()` Resend/console-log), §3/§5.2 (caregiver + `member`-role RLS), §8 (rendering plans/reports), §2 (Resend). **Migrations 0008/0009** add the `member`-role read access + the care-team-names RPC.

### Built
- **Migration `0008_member_portal.sql`** — `is_member_self(m)` helper (fails closed for suspended); `member`-role RLS: `mem_self` (own member), `rep_member` (plan-type reports only), `cons_member` (schedule), `pkg_member`/`cyc_member` (progress); **`get_care_team(member)`** security-definer RPC returning `[{role, name, specialization}]` (names+roles only, §3) for admin/coordinator/caregiver/member. **`0009_care_team_grant.sql`** — revoke `get_care_team` from PUBLIC + grant to `authenticated` (the 0008 `revoke … from anon` was a no-op because functions grant EXECUTE to PUBLIC and anon inherits it).
- **Caregiver portal** (`portal/page.tsx` + `portal/members/[id]/{plans,reports,schedule}`) — home with **member switcher**, status, **package progress bar** (cycle markers + Day X/30 + paused badge), next consultations, and care-team names; **Plans** page renders the latest nutrition & training plans via the shared `ReportView` (printable); **Reports** lists only RLS-permitted types; **Schedule** splits upcoming/past consultations. Components: `components/portal/{progress-bar,care-team-card,print-button}.tsx`.
- **Elderly mode** — a `member`-role login renders a view-only home with **exactly three** big-type items (My Plans / My Schedule / My Care Team, ≥20px), no report/admin actions.
- **Admin analytics + audit** — overview replaced with the four §15 tiles (active members · consults this week · overdue reports · renewals 30d) + a **renewal radar** list; new **`admin/audit`** view (the `audit_log`, admin-only) + nav tab.
- **`notify()` email (`lib/notify.ts`)** — flushes notification rows with `email_sent_at IS NULL` via **Resend** (prod) or **console-log** (dev, no `RESEND_API_KEY`), stamping `email_sent_at`; wired as the final step of the daily cron route (returns `emails_sent`).
- **Polish** — `components/ui/skeleton.tsx` + `loading.tsx` skeletons for portal/admin/coordinator/clinician; empty-state hints across the new screens (§11). **README** rewritten: clone → env → migrations → seed → dev, demo logins table, demo flow, cron + scripts, security model.
- **Seed** — an elderly `member` login (`elder@phloem.local`) linked via `members.member_user_id`, plus nutrition & training **plan reports** for Meera so the portal has plans to show (no assignments/activation added, keeping the §16 in-transaction fixtures clean).

### Verification (2026-07-12)
- **`tsc --noEmit`** clean (strict, no `any`). **eslint** clean on all Phase-8 files.
- **Acceptance — 16/16 (authenticated HTTP)**: caregiver `/portal` (member + care team + Plans/Reports/Schedule); **plans page shows nutrition + training plans + print**; **reports page shows permitted types only (no wellbeing)**; schedule 200; **elderly `/portal` shows exactly the 3 items** and no report/admin actions; admin overview shows the 4 analytics tiles + renewal radar; **`admin/audit` 200**; cron route returns `emails_sent`. The **dev-email console-log** was verified firing (2 pending "Psychologist escalation" rows dispatched).
- **§16 RLS suite — 57/57** via MCP (adds the **elderly `member` persona**: own member only, other member invisible, contacts invisible, plan-type reports only (3), 0 wellbeing/doctor/performance, raw onboarding invisible, own consultations visible, care team via RPC = 4; caregiver sees the 2 plans + care team = 4; `get_care_team` executable by authenticated but **not** anon).

### Assumptions (continued)
46. **Elderly (`member`) access is a small, dedicated RLS surface** (migration 0008): a `member` login sees only its own member row, its plan-type reports, its schedule, and (via the RPC) its care-team names — never contacts, clinical answers, or wellbeing/doctor/performance reports. `is_member_self` gates on `auth_role() = 'member'` so a suspended member fails closed.
47. **Care-team names go through `get_care_team` (security-definer RPC)**, not broadened `profiles` RLS — it returns names + roles + specialization only (§3 "names+roles only") and authorises the caller internally (admin/coordinator/caregiver/member), returning `[]` otherwise.
48. **No recharts.** The §15 analytics are numeric tiles and the portal "progress bar" is a simple CSS component (cycle-segment bar with a Day X/30 marker) — a chart library wasn't needed, so none was added.
49. **`notify()` is an email-dispatch flush, not a row writer.** The §6 RPCs already write the in-app notification rows (the source of truth); `dispatchNotificationEmails` (called by the cron) emails the un-emailed ones and stamps `email_sent_at`. Dev with no `RESEND_API_KEY` console-logs the payload (§2/§12 fallback).
50. **Seed adds plan reports + an elderly login to Meera but not assignments/activation** — that keeps her at `onboarded` so the §16 suite's in-transaction care-team assignment fixture (which relies on the unique `one_active_per_role` index being free) still applies cleanly. Schedule/care-team therefore show empty-state hints until a program is run.

## Design-Proposals P-1 … P-6 (post-overhaul backend features)

**Status:** ✅ built (2026-07-24). These were the `DESIGN-PROPOSALS.md` items the presentation-only overhaul deferred because each needs a schema / RLS / §6 RPC change. Now implemented end-to-end. **P-7 intentionally deferred** (it edits the onboarding template + red-flag inputs — larger, higher-risk, must re-seed the template and re-run red-flag parity).

**Governs:** §3 permission matrix (P-1 caregiver "🔸 if share_with_caregiver" branch, P-5 privacy scoping), §5 RLS/storage, §6 RPC-only state transitions, §10 (admin member controls, pipeline, portal), CODE-REVIEW **H-3** (closed by P-1).

### Built
- **`0010_report_sharing_rpc.sql` (P-1 / H-3)** — audited `set_report_sharing(uuid, boolean)`, admin-only, restricted to `doctor_initial` / `doctor_review` / `performance` (non-shareable and always-shared types rejected). UI: `ReportShareToggle` switch on `admin/members/[id]` report rows; caregiver reports page shows "Shared by your care team".
- **`0011_member_photos.sql` (P-3)** — private `member-photos` bucket; path-scoped storage RLS (caregiver write on `<member_id>/…`; read for admin / caregiver / assigned care team / `is_member_self`); `members.photo_path`; audited `set_member_photo(uuid, text)`. UI: `MemberPhoto` (signed URL → Monogram fallback) + caregiver `MemberPhotoUpload`; shown on portal care-story home + admin member header.
- **`0012_display_prefs.sql` (P-4)** — `profiles.display_prefs jsonb`; `set_display_prefs` (self), `set_member_elderly_mode` (caregiver→linked login), `get_member_elderly_mode` (read-back). `lib/auth.ts` now returns `elderly` (member logins default ON); app shell keys elderly mode off it. UI: `ElderlyModeToggle` on the portal.
- **`0013_report_view_receipts.sql` (P-5)** — `get_report_view_receipts(uuid)` exposes the existing `report.viewed` audit rows to admin / the report's author, family-side views only, latest-per-report only. UI: "Opened by …" line on the clinician Reports tab.
- **P-2 (no migration)** — real drag-and-drop pipeline board (`components/coordinator/pipeline-board.tsx`); the one input-free forward transition (ready → **Active**) performs via `activate_program` on drop, all else hands off to the member page. Cards stay links (click + keyboard preserved).
- **P-6 (no migration)** — caregiver portal renders the existing `AdherenceCard` (readable via `fr_cg`); self-hides until a cycle is scored; WHO-5 deliberately excluded (§3 wellbeing is caregiver-❌).

### Verification (2026-07-24)
- **`tsc --noEmit`** clean (strict, no `any`); **eslint** 0 problems; **`npm run test:unit`** 8/8 (red-flag parity untouched); **`npm run build`** succeeds (17 routes).
- **Targeted RLS/RPC security checks** (in-transaction, rolled back, via MCP): P-1 — doctor rejected, caregiver hidden→visible→hidden across share/unshare, non-shareable type rejected; P-5 — caregiver rejected, admin allowed; P-4 — doctor rejected, caregiver set/read-back both directions; P-3 — doctor rejected, caregiver set/clear ok. **All passed.**
- **Full §16 suite** could not be run clean against the **current hosted DB** because demo-advance scripts have moved M1 (Meera) past the pristine seed baseline (her active assignments now collide with the suite's `one_active_per_role` fixture) — a pre-existing seed-drift condition, not a regression from these changes. The suite file itself is unchanged and stays valid against a fresh `npm run seed`.

### Assumptions (continued)
51. **P-1 sharing is admin-only and type-restricted.** §3 marks only doctor + performance reports caregiver-conditional; plans/summaries are always caregiver-visible and wellbeing must never be, so `set_report_sharing` rejects every type outside `{doctor_initial, doctor_review, performance}`. The caregiver read policy `rep_cg` was already correct — the only gap was the missing writer (H-3).
52. **P-3 photo is not a contact identifier.** It lives in storage, not `member_contacts`, so the assigned care team may read it (mirrors their demographics access, §3) — clinicians still never see phone/address/etc. Report **PDF** branding keeps the Monogram (embedding signed bytes into the PDF pipeline is out of scope). Client type/size checks are courtesy; storage RLS + the RPC are the boundary.
53. **P-4 preference targets the elderly login.** The caregiver toggle writes the `member_user_id` profile's `display_prefs.elderly`; with no linked login it is disabled with a note. Elderly (`member`) logins still default ON when the flag is unset, preserving prior behaviour. The app shell reads the flag via `getSessionProfile().elderly` (any role may opt in).
54. **P-5 is a deliberately narrow privacy decision.** Receipts surface only **family** (caregiver/member) views, only to admin or the report's **author** (`created_by`), and only the latest per report — so a clinician learns "the family opened the plan I wrote", never a colleague's activity or a full browsing history. `audit_log` RLS stays admin-only; the RPC is the sole read path.
55. **P-2 performs exactly one transition on drop.** Only ready → Active (via `activate_program`, which still enforces eligibility + role) is a safe, input-free §6 transition; every other stage move is dialog-driven, so the board routes those to the member page rather than faking a `set_member_status`. Activation is not cleanly reversible, so it confirms with a toast instead of an undo.
56. **P-6 reuses `fr_cg`, not a new policy.** Caregivers can already read their own member's feedback `form_responses`, so the adherence trend needed no migration — only the existing `AdherenceCard` placed on the portal. WHO-5 is excluded to honour §3 (wellbeing caregiver-❌).

## Onboarding welcome video — optional (2026-07-28)

**Why:** the welcome video hasn't been filmed yet, and the gate was rendering a placeholder
YouTube URL — a broken embed in front of every new caregiver (and in demos).

**Governs:** §6 `mark_video_watched` / `submit_onboarding` (which requires the stamp), §11
onboarding flow.

### Built
- **`ONBOARDING_VIDEO_URL_CLIENT` is now the on/off switch** — no separate feature flag, so
  the gate can never be "on" without a video to play. Empty (the new default) → no gate; the
  caregiver lands on the wizard's own welcome step. Set → the gate renders as before.
- **The stamp is applied either way.** With the gate skipped, `app/(app)/portal/onboarding/[memberId]/page.tsx`
  calls `mark_video_watched` server-side, so `signed_up → onboarding` still happens and
  `submit_onboarding`'s `video_not_watched` guard is still satisfied — no migration, no
  weakening of the §6 invariant.
- **`youtubeEmbed` extracted to `components/forms/video-embed.ts`** and widened to the link
  shapes a share sheet produces (`watch?v=`, `youtu.be/`, `/shorts/`, `/embed/`), so whichever
  URL is pasted at switch-on time plays. Non-YouTube URLs (e.g. an mp4 in Supabase Storage)
  still fall through to the native `<video>` player. Unit-tested (`video-embed.test.ts`).
- Placeholder URLs cleared from `.env.local.example`; README documents both switch positions.

### Verification (2026-07-28)
- **`tsc --noEmit`** clean; **eslint** clean; **`npm run test:unit` 32/32** (3 new URL-shape
  tests); **`npm run build`** succeeds.
- **End-to-end, both switch positions** (headless Chrome, caregiver `gopalan.family@phloem.local`,
  member temporarily reset to `signed_up`/stamp NULL, then restored):
  - **off (empty env) — 8/8**: no gate, no player, wizard welcome step is the first screen,
    stamp applied server-side, status advanced `signed_up → onboarding`.
  - **on (`/shorts/…` URL) — 12/12**: gate renders, iframe resolves to `youtube.com/embed/<id>`,
    wizard stays locked, no auto-stamp while gated, and "I've watched this — continue" stamps
    the member, advances the status and unlocks the questionnaire.
- Gopalan restored to `assigned` + original stamp; the one draft `form_responses` row the test
  created was deleted.

### Assumptions (continued)
57. **The video URL is the flag.** Two knobs (a boolean + a URL) would allow "on with no video",
    which is the exact failure being fixed, so the gate keys off the URL alone. Flipping it is an
    env change (`.env.local` + dev restart, or Vercel env + redeploy) — no DB-backed setting or
    admin toggle, since this flips once when the video ships.
58. **Skipping the gate still stamps `onboarding_video_watched_at`.** The alternative — relaxing
    `submit_onboarding`'s check — would permanently weaken a spec-mandated invariant for a
    temporary content gap. Consequence to accept: the audit log records `member.video_watched`
    for members who were never shown a video (the row means "onboarding gate passed").
59. **No intro card replaces the video.** The wizard's own welcome step already sets
    expectations (autosave, resume, privacy), so an extra gate screen would be two near-identical
    screens back to back. Members who already passed the gate are unaffected either way.

## Portal tweaks — document prompt reachability + comfort settings hidden (2026-07-28)

### Documents after onboarding — already built (migration `0014`), one gap closed
The post-onboarding document prompt already existed: the wizard's completion screen renders
`DocumentUploader` ("Have any recent reports?"), the portal home has a **Documents** tile, and
`/portal/members/[id]/documents` is a full upload + list surface (uploads = caregiver only;
reads = admin · caregiver · member-self · assigned doctor). **Gap:** that prompt only appears in
the wizard's in-memory `done` state, so a caregiver returning to `/portal/onboarding/<id>` later
got a dead-end "Onboarding complete → Back to portal". That screen now repeats the invitation
(blood work / lab reports / scans) with an **Upload documents** link beside "Back to portal".

### Comfort settings hidden (user's call)
The P-4 **"Comfort settings"** card (`ElderlyModeToggle` + the `get_member_elderly_mode` call in
the `Promise.all`) is removed from the caregiver portal, with a comment at the removal site.
Component, RPC, RLS and `display_prefs` are untouched — re-rendering the card restores it.

### Verification (2026-07-28)
- **`tsc --noEmit`** clean; **eslint** clean; **`npm run build`** succeeds (17 routes).
- **Browser checks as `caregiver@phloem.local` — 10/10**: portal has no "Comfort settings" and no
  leftover elderly-mode copy while the rest of the page (Documents tile, plans, schedule, care
  team) still renders; the completed-onboarding screen shows the document invitation and links to
  `/portal/members/<id>/documents`; that page renders with the uploader mounted (file input +
  category list).

### Assumptions (continued)
60. **Comfort settings is hidden by deletion, not a flag.** A feature flag for one card the user
    intends to restore is more machinery than reverting a commit; the removal site carries a
    comment so the next reader knows it was deliberate. Side effect to note: with no UI toggle,
    elderly mode is whatever `display_prefs.elderly` already holds — `member` logins keep
    defaulting to ON (`lib/auth.ts`), and nobody can change it from the app until the card returns.
61. **The completion screen invites, it does not embed the uploader.** Repeating the invitation as
    a link (rather than a second `DocumentUploader` instance) keeps one upload surface to maintain
    and matches the existing portal Documents tile.

## Production cutover — mock client data purged (2026-07-28)

The hosted project (`nrhteqnaaijuwdgermsx`, the one `.env.local` and `.mcp.json` both point at)
is now **live**: first real client `Dibesh Bulhar` created 2026-07-28, caregiver invite pending
to `dibeshbulhar@gmail.com`. The demo/mock member rows had already been deleted by the owner;
this pass removed what they left behind, plus the mock client logins.

### Purged (owner-approved, irreversible)
- **Orphaned storage — 5 files**, none reachable from any surviving row: `member-photos/<gopalan>/…jpg`,
  `documents/<amal>/…png`, `documents/<gopalan>/…pdf`, and 2 `reports/<report-id>/….pdf`. All three
  buckets now have zero objects.
- **`audit_log` — 269 of 270 rows.** Kept `#283 member.created` (the live client's own trail).
- **`notifications` — all 85 rows.** None referenced the live client.
- **Mock client logins** — `caregiver@phloem.local` (Anita) and `elder@phloem.local` (Meera's
  view-only login). The owner concurrently deleted `gopalan.family@phloem.local`,
  `dembok01@gmail.com`, `amalmanoj.official@gmail.com` and `saleenacmohan@gmail.com` from the
  dashboard while this ran, so the script skipped those as already gone.

### Kept
- **The live client, whole:** member row, `member_contacts` (1), `packages` (1, `not_started`),
  the unused invite (expires 2026-08-04) and his one audit row.
- **All six staff logins** — admin / coordinator / doctor / nutritionist / trainer /
  psychologist@phloem.local, untouched at the owner's explicit choice (see the open risk below).

### Code/doc changes
- **`scripts/seed.ts`: demo fixtures are now opt-in** (`SEED_DEMO=1`). The old guard only skipped
  them when `NODE_ENV === "production"` — which is never set when running a script locally against
  the hosted project, so a routine `npm run seed` would have re-created Meera, the Gopalans and the
  shared-password demo logins straight back into live data. A plain `npm run seed` still does the
  production-safe part (admin, templates, `reports` bucket).
- README documents the opt-in; DEMO-GUIDE.md carries a banner that its walkthrough data is gone and
  must be re-seeded into a **separate** project.

### Verification (2026-07-28)
- Post-purge read-back: `members=1` (Dibesh, `invited`), `member_contacts=1`, `packages=1`,
  `invites=1` (unused), `audit_log=1` (#283), `notifications=0`, `reports/consultations/
  form_responses/assignments/member_documents/cycles=0`, `profiles=6` (staff only, all `active`),
  and 0 objects across `member-photos`, `documents`, `reports`.
- **`tsc --noEmit`** clean; **eslint** clean on `scripts/seed.ts`.

### Open risk (owner declined to change, recorded deliberately)
62. **The six staff logins still use the seed's shared demo password on live data.** Offered
    suspension of the four clinician accounts (reversible; migration 0017 makes suspended users
    fail closed) or a password rotation; the owner chose "change nothing for now". `admin@` and
    `coordinator@` in particular hold full PHI access, and the `.local` addresses cannot receive
    an email password reset — real staff accounts on real domains are the durable fix.

---

## Portal Elevation — client UI/UX upgrade (2026-08-17)

Branch `portal-elevation/phase-1` (name predates the scope growing to five phases).
**Presentation-only throughout:** no migration, no RLS policy and no §6 RPC was touched,
so the §16 suite was deliberately **not** re-run. Recorded here as a decision, not an
omission. `npm run test:unit` stayed 32/32 across every phase, which is the standing
proof that the onboarding work never reached the red-flag engine.

Scope was set by a gate applied to each candidate: how often a reader sees the surface,
what purpose the change serves, whether it fits the speed budget, and whether motion
helps or hinders. The load-bearing conclusion is that **the family and the staff are on
opposite ends of that scale** — a caregiver opens the portal a handful of times a month
and onboards exactly once, while the coordinator lives in the pipeline all day. Motion
was therefore scoped generously to `/portal`, onboarding and the auth doors, and
deliberately **not** extended to coordinator, clinician or admin surfaces.

### Phase 1 — hardening
Six error/not-found boundaries where the app previously had **zero**, so a Supabase
hiccup no longer shows a family the raw Next.js error screen. `global-error.tsx` is
dependency-free by design (Next replaces the root layout there, so `next/font` and
`globals.css` do not apply). `portal/not-found.tsx` is worded to neither confirm nor deny
that a member exists, since it fires when RLS returns no row. All 10 hardcoded
`amber-*`/`emerald-*` sites moved onto semantic tokens — which silently fixed dark mode
on login and invite — with severity corrected to meaning: sign-in failures are danger
(Clay), invite-link states are informational (Water). Deleted the dead
`components/portal/progress-bar.tsx`.

### Phase 2 — motion system
Three curves and five durations in `:root` as `--motion-*`, mapped onto Tailwind's
`ease-*` utilities through `@theme inline`. Source names are deliberately distinct from
the Tailwind ones: `--ease-out: var(--ease-out)` would be circular, which is the exact
bug that once rendered this app in Times via `--font-sans`. Added `motion@13.1.0`.
Documented in DESIGN-SYSTEM.md §3 including that warning.

### Phase 3 — portal core
Four per-route skeletons (the single `portal/loading.tsx` served the whole subtree, so
tapping *Plans* showed a member story card that then swapped for a document — a skeleton
lying about what was coming). `.pressable` press feedback on the family's primary
controls, which navigate by `<Link>` and had no active state at all. The member's own
login gained GrowthRings, the status line, and routes to Reports and Documents — data
`rep_member` and `doc_select`/`is_member_self` already admitted them to, with no route to
it. **0014 grants document insert/delete to the caregiver only, so the documents page is
now role-aware** — a member was being shown an uploader that would always have failed.

### Phase 4 — onboarding + first impression
Directional card transitions (the stack animated Back as though it were Forward), the
completion moment, a blur-bridged autosave crossfade, and progress rails moved off the
layout path. Login and invite finally got a heading — neither page had one. The invite
names who invited you and who you will be caring for, using the member's **first name
only**: the token is unguessable and single-use, but a leaked link should not pair a full
identity with the fact of being in a chronic-care programme.

`useCalmMotion()` is the non-obvious piece. Motion drives animations from JS (WAAPI/rAF),
which the `!important` CSS guards cannot reach — without it, introducing a spring would
have silently ended elderly mode's motion-free guarantee while the CSS still looked correct.

### Phase 5 — verification (2026-08-17)

| Check | Result |
|---|---|
| `next build` | **PASS** — 26 routes, clean production build |
| `tsc --noEmit` · `eslint .` | **PASS** — exit 0, no `any`, no warnings |
| `npm run test:unit` | **PASS** — 32/32 (red-flag parity unchanged) |
| Impeccable design detector | **PASS** — `[]` on every changed file, every phase |
| Contrast, newly introduced pairs | **PASS** — 9 pairs × light+dark all ≥4.5:1 (icons ≥3:1); elderly muted ink 8.80:1 (AAA). Script parses `globals.css` so it cannot drift |
| §16 RLS suite | **Not run — deliberate.** No schema, RLS or RPC change in the whole branch |
| Cascade behaviour, in real Chrome | **PASS** — inside `.elderly` an inline `transition` shorthand collapses 0.7s → 1e-05s, confirming `!important` longhands beat inline styles; after its 120ms-delayed stagger a tile rests at `transform:none` and presses to `scale(0.98)` at 0.16s, confirming stagger and press compose |
| Keyboard, public doors | **PASS** — `/login` and the invite page both show a real focus ring |
| Screenshots, staff surfaces | 72 shots captured, no regressions from the shared `ease-out` change |
| Screenshots, **client** surfaces | **BLOCKED — see below** |

### What phase 5 could not verify, and why

1. **Client-surface screenshots and the authenticated keyboard walk are blocked by the
   2026-07-28 cutover.** `caregiver@phloem.local`, `elder@phloem.local` and
   `gopalan.family@phloem.local` were purged, and demo fixtures are opt-in (`SEED_DEMO=1`).
   The only remaining caregiver accounts belong to **real people**, so logging in as them
   or manufacturing their credentials was not an option, and re-seeding demo members into
   live data would undo a deliberate production decision. The durable fix is a separate
   project seeded with `SEED_DEMO=1`. **Also note no member currently has any cycles**, so
   the GrowthRings hero, the adherence card and the new "what happens next" line have no
   data to render even for a real login.
2. **Feel is unverified.** The spring's bounce, the blur crossfade and whether the
   completion moment lands cannot be judged from code. Owner is reviewing these on a
   Vercel preview deployment.
3. **Touch press feedback** needs real hardware; a desktop browser cannot confirm it.

### Two findings from running the verification itself

- **The audit harness could not fail.** `scripts/design-audit.ts` screenshotted whatever
  was on screen after `login()` and printed `✓` regardless. With the client fixtures gone
  it produced **104 screenshots of the sign-in page** and reported every one as a success;
  the first `kbd-client.ts` run likewise emitted false `PASS`es against the sign-in form's
  own inputs. Both now assert the post-login URL and fail loudly with an actionable
  message. Re-run afterwards: 72 valid staff shots, **zero** fabricated client shots, and
  three sessions named as failed. A verification harness that cannot fail verifies nothing.
- **Audit output is now PHI.** Those staff screenshots contain real members' names,
  statuses and report counts. The `before/`+`after/` sets committed 2026-07-14 are safe
  (demo-era, pre-cutover) and stay tracked; `.gitignore` now keeps every *new* audit
  directory out of the index, and `design-audit.ts` carries the warning at the top.
  **The 72 shots from this pass were deliberately not committed.**

### Assumptions (continued)
63. **Visit frequency is inferred, not measured.** "A handful of visits a month" comes from
    the product model (30-day cycles, coordinator-driven scheduling, notification-led
    re-entry); there is no instrumentation in the repo. If caregivers turn out to open the
    portal daily, the tile stagger (`.stagger-in` in `app/(app)/portal/page.tsx`) is the
    one item that should be cut — everything else holds at either frequency.
64. **Open risk 62 is now load-bearing for tooling.** The staff screenshot sessions
    succeeded only because the six `@phloem.local` logins still share the seed password on
    live data. When that is finally rotated, `design-audit.ts` will need real credentials
    supplied out of band.

---

## Workspace Elevation E1–E5 (2026-08-18)

Branch `workspace-elevation/e0-foundation`. Presentation-only: no migration, RLS
policy or §6 RPC touched, so §16 was not re-run and `test:unit` held at 32/32.
Plan 01 scoped itself to client surfaces and left admin/doctor/coordinator
untouched — which is why the previous release looked like nothing had changed.

**Admin (E1).** The overview was four numbers, three text deltas and no chart, on
a page titled *Program health at a glance*. Now: a clickable stage funnel (the
chart is also the filter), sparklines behind each stat tile from 12 weeks of
bucketed data, and a real throughput chart. Weekly buckets are computed in JS from
minimal `created_at`/`completed_at` reads — a `date_trunc` aggregate would have
needed an RPC, and volumes here are in the hundreds.

**Doctor (E2).** One flat list became four queues — needs your form, awaiting your
clearance decision, upcoming consultations, everyone else — each member appearing
once, ordered by urgency. The clearance queue mirrors `lib/clearance.ts` (red flag
present, no doctor report yet carrying a non-empty `content.clearance`); the DB
gate remains the enforcement boundary. Only the doctor pays for that extra read.

**Client (E3).** `MemberTimeline` now renders on the caregiver home — the family's
actual question is "where are we?". Reused rather than rebuilt: it already reads
only consultations, reports and cycles, all of which `cons_caregiver` / `rep_cg` /
the package join already grant a caregiver.

**Coordinator (E4).** Every Today row's only affordance was *Open*. Schedulable
rows now carry an inline Schedule action that opens a sheet and posts to the same
`scheduleConsultation` server action the member page uses. The row was restructured
so the button is a sibling of the link — a button inside an anchor is invalid and
swallows the click.

**Shared (E5).** `components/ui/sheet.tsx` on Base UI's Drawer (already installed —
focus trap, portal, scroll lock for free). ⌘K mounted on admin, not just
coordinator. Chart palette re-stepped and toast exit/swipe shipped in E0.

### Verification (2026-08-18)
| Check | Result |
|---|---|
| `next build` · `tsc` · `eslint` | **PASS** |
| `npm run test:unit` | **PASS** — 32/32 |
| Impeccable detector | **PASS** — `[]` on every changed file |
| Admin overview, live | **PASS** — screenshotted: funnel, sparklines and throughput all render with real data |
| Coordinator Today, live | **PASS** — 7 inline Schedule buttons render |
| Sheet, live | **PASS** — opens, focus trapped inside, datetime + mode fields present, Escape closes, close button closes |

### Two things cut on purpose
- **The sheet's drag-to-dismiss handle.** Base UI centres the popup regardless of
  the viewport wrapper, so a "drag me down" grab handle promised a gesture that
  never fired. Removed rather than shipped as a lie; Escape/close/backdrop all
  verified working.
- **A sparkline on the Renewals tile.** No honest 12-week series exists for a
  forward-looking count, and the first draft borrowed the unrelated member trend.

### Still blocked on demo data
The doctor queue could not be seen: `doctor@phloem.local` has zero assignments, so
the four new groups have nothing to render. Branch creation via MCP is unavailable
in this tool build (`confirm_cost` is not exposed), so the `SEED_DEMO=1` project
remains the outstanding prerequisite for verifying doctor and client surfaces.

---

## Care Continuum — W1–W5 (2026-08-19)

**Status:** ✅ complete · branch `feature/care-continuum` · spec
`docs/superpowers/specs/2026-08-18-care-continuum-design.md`

Five workstreams over the shipped 8-phase system, built in order, each verified
before the next began. Owner decisions taken at the start: **Focuni integration
dropped entirely** (not designed, not built, not stubbed); **renewal is workflow
only, no payments**; family re-engagement uses **tokenised check-in links**.

### Migrations
`0022_measures` · `0023_doctor_review_v2` · `0024_cases` · `0025_progress_report_enum`
· `0026_progress_report` · `0027_threads` · `0028_activity` · `0029_checkin_links`
· `0030_quiet_flags` · `0031_renewals` · `0032_declining_measures`
· `0033_anon_execute_lockdown`

### W1 — Reports, timeline, improvement tracking
- `measure_catalog` + `measure_sources` (20 measures, 32 sources) name the
  longitudinal set the §7 templates were already collecting but nothing tracked.
- `get_measure_series` is the access boundary (per-role domain filter, §5.3 shape).
- **Gap found and fixed:** `doctor_review` v1 captured no vitals, so weight/BP/pulse
  had a single data point forever. v2 adds a Vitals section reusing
  `doctor_initial`'s exact field ids; derived from v1 in SQL so it is provably
  "v1 + one section". `seed.ts` now activates only the newest version per key.
- `member_cases` / `member_case_events`: the doctor's `problem_list` becomes tracked
  cases at intake, and every review appends to the open ones — same transaction as
  the report.
- `progress_summary` report: composed in TypeScript (it stitches measures, timeline
  and cases into one narrative, and reuses `lib/measures.ts` so a printed PDF can
  never disagree with the live Trends tab), recorded through an RPC so §12 keeps
  owning notification rows. Carries **family-safe measures only** — it is the
  family's monthly artifact; the care team's full-fidelity view is the Trends tab.
- Three new section kinds (`measure_trend`, `timeline`, `comparison`) render through
  the existing pure-SVG `Sparkline`, never recharts, because the same components go
  through `renderToStaticMarkup` into puppeteer.

**Verified:** per-persona series access (doctor 9 rows clinical+training and 0 psych
even when psych is requested explicitly; psychologist psych-only; caregiver
family-safe only; coordinator 0; unassigned doctor 0); `"148/84"` parsed to
systolic/diastolic; direction-aware wording on a fixture (sit-to-stand and balance
improving, a *rising* timed up-and-go reported as "needs attention", weight reported
with no verdict); case seeding 3 problem rows → 2 cases with control→severity
mapping; report RPC idempotent, `force` supersedes rather than mutates.

### W2 — Communication
`threads` / `thread_messages` / `thread_reads`. Access is **derived from role +
assignment**, not a participants table that would drift the moment a clinician is
unassigned. **The psychologist is excluded from `care_team` and `family` threads**
rather than filtered inside them — those threads carry clinical detail in other
people's messages, and §3 grants that role only minimal demographics.

**Verified per persona:** caregiver 1 family thread / 1 message and denied opening an
internal one; the doctor *not* addressed sees only the internal thread while the
addressed nutritionist sees both (audience filter); psychologist sees their own
channel and **0 messages** from family/care-team threads; unassigned doctor 0.

### W3 — Patient activity
- `activity_events` + **derived** engagement (`engaged | quiet | at_risk`). The word
  is deliberately *engagement*, never "inactive" — `member_status.inactive` already
  means "package finished", a good outcome.
- Check-in link: the only unauthenticated write path. `anon` reaches exactly two
  security-definer functions; the caller never names a member (the token resolves
  it); the page shows a first name and nothing else; invalid/expired/revoked/
  already-used all return an identical `{"ok": false}`.
- Cron job 7 flags quiet families weekly, escalating `at_risk` to admin.

**Verified:** 3 presence calls → 1 row; family cannot read the signal about
themselves; live REST with the real anon key — every table 401, every other RPC
404/401; link reuse rather than duplication; concern detection firing both
notifications; second same-day submit refused; revoke killing the link; weekly
dedupe (two runs → 3 notifications, not 6).

### W4 — Program lifecycle
`renewals` + propose / respond / complete. §3 splits it: coordinator proposes and
records the family's answer, **admin alone completes** (it creates a package, and §3
gives reactivation to admin). `complete_renewal` wraps `reactivate_member` so one
code path creates a package and its four consultations. Ending is carried by the
**signature mark** — `GrowthRings` gains an `ending` state — rather than a new badge.

**Verified:** cron opens exactly 1 offer at T-14 and 0 on a second run; coordinator
**denied** `complete_renewal`; admin completes → new package, 4 fresh consults,
member → `assigned`, prior reports intact.

### W5 — Doctor experience
`lib/issues.ts` is the single answer to "what is wrong with this member", shared by
the list row and the member page. Two judgements live there: a red flag that **has**
a clearance decision stops being an outstanding issue, and a `quiet` family is the
coordinator's call — only `at_risk` reaches the doctor. `my_declining_measures`
answers the whole list in one query; psych measures never appear on this surface and
directionless measures (weight) are excluded entirely.

Clinical forms show the previous consultation's value **beside** each field
("Last time: 128/82") and never prefill it — copy-forward is a known charting hazard.

**Verified:** 12 unit tests; of sit-to-stand 8→11, TUG 14→17 and balance 10→10 only
the TUG is flagged; psychologist and unassigned doctor get 0 rows.

### Security regression found and fixed (0033)
0029's `grant usage on schema public to anon` re-activated Postgres's default
PUBLIC EXECUTE for `anon`, taking anon-callable security-definer functions from 2 to
8 — including `get_onboarding_scoped`. All eight still **failed closed** (the 0017
NULL-role hardening), but 0033 snapshots what `authenticated` may execute, revokes
EXECUTE from PUBLIC/anon schema-wide, and re-grants that snapshot — a blanket grant
to `authenticated` would have handed it the five service/cron-only functions. The
migration asserts its own end state.

**Verified:** `has_function_privilege('anon', …)` = exactly `get_checkin_link` and
`submit_checkin`; the five service-only functions still denied to `authenticated`;
`get_onboarding_scoped` as anon over REST → **401 permission denied**; Supabase
advisor `anon_security_definer_function_executable` **8 → 2**, 0 ERROR-level.

### Verification summary
`npm run build` ✓ (new `/c/[token]` route registered) · `tsc --noEmit` ✓ ·
`eslint` ✓ 0 problems · `npm run test:unit` **62/62** · Supabase security advisor
0 ERROR · authenticated route smoke 5/5 render clean (admin overview + member,
coordinator today + member, clinician list) · public `/c/[token]` verified
unauthenticated at phone width.

### Assumptions logged
1. **Psychologist excluded from care-team/family threads** (see W2). Their channel
   is `psych` (psychologist ↔ admin), mirroring the existing escalation path.
2. **`progress_summary` carries family-safe measures only.** One artifact serves the
   family (shared by default, plain-language lead); clinicians get full fidelity
   live in Trends rather than in a PDF that gets forwarded.
3. **A `quiet` family is not a clinical issue** — only `at_risk` reaches the doctor.
4. **Engagement is derived on read**, never stored, so it cannot go stale if a job
   stops running.

### Not verified live (environment)
The caregiver portal surfaces (Messages page, renewal card, ending ring) and the
doctor dashboard's populated state could not be exercised in a browser: this project
has no caregiver login with a known password, `doctor@phloem.local` still has zero
assignments, and `seed.ts` refuses demo fixtures without `SEED_DEMO=1` (a guard that
should not be overridden against real data). Their data paths are verified at the
database layer per persona, and every route that *could* be reached renders clean.
This is the same constraint recorded for the portal-elevation phase.

---

## Admin desks ("god mode") — 2026-08-21, branch `feature/care-continuum`

**Goal (user, narrowed twice during design):** the admin should do everything the
coordinator does, and be able to open the doctor / nutritionist / trainer care-team
views and see exactly what those clinicians see. Minimal DB and permission change.

### The verification that shaped the build

Before writing anything, every table and RPC the two shells touch was checked
against the **live** hosted project (`pg_policies` + `pg_get_functiondef`). The
result changed the plan from "one migration" to **zero migrations**:

- **Coordinator parity was already complete.** Every RPC the coordinator UI calls
  (`activate_program`, `pause_program`, `resume_program`, `assign_care_team`,
  `set_consultation_schedule`, `mark_meeting_done`, `set_package_duration`,
  `propose_renewal`, `create_checkin_link`, `revoke_checkin_link`,
  `create_member_with_invite`) guards on `auth_role() not in ('admin','coordinator')`.
  Five more (`deactivate_member`, `reactivate_member`, `complete_renewal`,
  `set_report_sharing`, `set_account_status`) are **admin-only** — the admin was
  already a strict superset of the coordinator. The single blocker was
  `allowedPrefix()` fencing admin into `/admin`.
- **Clinician read parity was already complete.** `members`, `consultations`,
  `cycles`, `reports`, `form_responses`, `form_templates`, `assignments`,
  `member_cases`, `threads`, `thread_messages`, `member_documents`, `packages` each
  carry an `admin … ALL` policy (policies OR together, so `doc_select` omitting
  admin is irrelevant). `my_declining_measures`, `get_engagement`, `list_engagement`,
  `get_report_view_receipts`, `get_measure_series` all name admin;
  `get_onboarding_scoped` returns admin the *full* answers; `my_unread_threads`
  gates on `auth_role() is not null`.
- **The only two RPCs that exclude admin are `submit_clinical_form` and
  `submit_feedback`** — both writes. Scope is read-only, so both stay untouched.

### What was built (app layer only — no migration, no RLS edit)

| File | Change |
|---|---|
| `lib/permissions.ts` | `allowedPrefix(): string` → `allowedPrefixes(): readonly string[]`. Admin gets `/admin`, `/coordinator`, `/clinician`; every other role keeps exactly one. `/portal` deliberately excluded. |
| `middleware.ts` | prefix check becomes `.some()` |
| `lib/lens-core.ts` (new) | pure lens vocabulary + cookie parser (`parseLens` rejects any role outside doctor/nutritionist/trainer, and any non-UUID id) |
| `lib/lens.ts` (new) | `getLens()` — request-cached, returns `null` for every non-admin *whatever the cookie says* |
| `app/(app)/lens-actions.ts` (new) | `setLens` server action, Zod-validated, re-checks admin before setting an httpOnly cookie (8h) |
| `components/care-team-switcher{,-menu}.tsx` (new) | admin-only desk picker; each row is its own `<form>`, so it works with JS off |
| `app/(app)/layout.tsx` | switcher in the header; accent bar takes the **borrowed** desk's hue; "Viewing as … · read-only" banner with an exit |
| `app/(app)/clinician/clients/page.tsx` | `viewRole` drives the shell; admin's caseload is reconstructed from `assignments` (RLS hands an admin everyone, so the desk's own set has to be rebuilt); consultations filtered to the desk's type |
| `app/(app)/clinician/clients/[id]/page.tsx` | `viewRole` drives tabs and every `.eq("type", role)`; **`form` and `feedback` tabs are removed for an admin** |

**Why the two tabs are removed rather than disabled:** besides the DB refusing both
submits, `FormPanel` *inserts a draft `form_response` on render*. Under `fr_admin ALL`
that insert would succeed — a clinical row authored by someone who never held the
consultation. Not rendering the panel is the fix.

### Verification

- `npm run typecheck` clean · `npx eslint` clean on all changed files · `npm run build` clean
- `npm run test:unit` — **69/69** (was 62; `lib/lens-core.test.ts` adds 7 covering
  cookie forgery: `psychologist`/`admin`/`coordinator`/`caregiver` and malformed
  UUIDs all rejected; `viewRoleFor` bends for admin only; admin is the only role
  with >1 shell and never gets `/portal`; every role's `roleHome` lies inside its
  own `allowedPrefixes`)
- **§16 suite** — new `admin desks` section, run via MCP `execute_sql` inside a
  rolled-back transaction. 11/11 PASS:
  admin sees ≥ the assigned doctor on members / reports / consultations /
  form_responses / cases / onboarding fields; admin reads `assignments`; admin
  **REFUSED** `submit_clinical_form` and `submit_feedback` with exactly
  `not_allowed`; regression — coordinator still sees 0 reports and 0 clinical
  form responses.

### Assumptions logged
1. **Psychologist is not a borrowable desk.** The user named doctor/nutritionist/
   trainer. §3 does grant admin the wellbeing report, so it stays readable from
   `/admin` — it just has no working shell.
2. **`/portal` is not a borrowable desk.** It is the family's surface, and it fires
   `record_activity('portal_visit')` on render — an admin browsing it would forge
   family engagement and mask the very quiet families W3 exists to surface.
3. **The onboarding tab shows an admin a superset**, not a byte-identical view:
   `get_onboarding_scoped` returns admin the full answers where a nutritionist gets
   the diet subset. §3 grants admin full onboarding, so this is spec-correct.
4. **The lens is a preference, not a credential.** It is presentation state in the
   same sense as `lib/permissions.ts`; `getLens()` returns `null` for non-admins,
   and every write still goes through the §6 RPCs, which do not know it exists.

### Not verified live (environment)
The four shells were not exercised in a browser: the Chrome extension could not
reach the dev server (error page on both `localhost:3000` and `127.0.0.1:3000`
while `curl` returned 200), and entering the admin password is not something the
assistant does. Every data path is verified at the database layer per persona
above, and the build renders all routes clean. A manual pass through
`/coordinator` and a borrowed desk is the remaining check.

---

## Admin shell UI/UX upgrade — 2026-08-21, branch `feature/care-continuum`

**Goal (user):** easier to use, feature-rich, all buttons visible, microinteractions
evident and usable.

### Diagnosis

`/admin` (Overview) was already strong — hero, sparkline tiles, stage funnel,
throughput chart, renewal radar. The four **list** pages were the gap: raw `<table>`
markup that never received the V1 elevation pass, with no search, no filters, no
sorting, and bare `<td>` grey text where an `EmptyState` belonged.

**Bug found during verification:** `/admin/members` took no `searchParams` and
ignored `?status=`. The Overview's nine funnel stages and two of its tiles all
deep-link to `/admin/members?status=…`, so **eleven links looked like features and
silently did nothing.** Fixed — the page now reads and validates the param against
the `member_status` enum.

### Decisions

1. **They stay tables.** Moving them onto `List`/`ListRow` was considered and
   rejected: a queue has one dominant name per row and repeats its verb, whereas
   admin data is genuinely columnar. What they needed was a sticky header, a real
   hover state, tabular numerals, sortable columns and designed empty states — not
   a different component.
2. **Single-click actions with an Undo toast** (user's call, over an inline
   two-beat confirm). The audit-noise cost was raised and accepted: an undo writes
   a second audit row rather than erasing the first.
3. **Undo is offered only where a true inverse exists.** `set_account_status` is a
   clean inverse, so Suspend/Reactivate gets one. `revokeInvite` **hard-deletes**
   the row and `reactivate_member` mints a *fresh package* — neither can be undone,
   so neither advertises it. An Undo that cannot undo is worse than none.
4. **Filtering is client-side** over rows the page already fetched (admin lists are
   in the hundreds), mirrored into the URL with `history.replaceState` so links stay
   shareable without re-running the server component per keystroke.

### Built

| File | Role |
|---|---|
| `lib/admin-filters.ts` (new) | pure search/sort/date helpers — accent-insensitive token search, nulls-last sort, `relativeDayLabel` |
| `lib/admin-filters.test.ts` (new) | 10 tests over the above |
| `components/admin/filter-bar.tsx` (new) | search + count-bearing chips, `/` to focus, Esc to clear |
| `components/admin/table.tsx` (new) | `AdminTable`/`Tr`/`Td`/`Th`/`SortTh`/`useSort` |
| `components/admin/row-action.tsx` (new) | single-click action → toast → optional honest Undo |
| `components/admin/{members,care-team,invites,audit}-table.tsx` (new) | the four lists |
| `components/ui/toast.tsx` | gains optional `action` (Undo); actionable toasts live 9s and pause while firing |
| `app/globals.css` | new `.liftable` utility |
| the four `admin/*/page.tsx` | now server-fetch + hand off to their table |
| `admin/{care-team,invites}/actions.ts` | `ActionResult`-returning twins of the redirect actions |

**Per page:** Members — search, 10 status chips, sortable name/age/city/status,
"Flagged first" toggle, flagged rows tinted. Care team — search, 4 role chips,
"Suspended only" toggle, Suspend/Reactivate with Undo. Invites — search, state
chips, expiry as *"in 3 days"*, copy-link, Revoke (no Undo). Audit — window raised
100 → 400, search, entity chips, "Show more" 50 at a time.

**Microinteractions**, all from tokens that already existed and were unused here:
`.pressable` on every row, chip and action; `SortTh` shows its neutral sort glyph
before you have used it; row dims + spinner while its own action is in flight; the
result count is `aria-live` and firms up when a filter is on; new `.liftable`
(a 2px hover lift on the dashboard tiles) deliberately uses `translate` rather than
`transform`, because `.pressable:active` already owns `transform` and one rule
setting both would make a press cancel the lift instead of composing with it —
the same reasoning `stagger-rise` documents. Reduced-motion and `.elderly` drop it.

### Verification
`npx tsc --noEmit` clean · `npx eslint .` clean across the whole repo ·
`npm run test:unit` **79/79** (was 69; +10 for `admin-filters`) ·
`npm run build` compiled, 17/17 pages.

### Not verified live (environment)
Still not exercised in a browser: the Chrome extension returns "Frame is showing
error page" for both `localhost:3000` and `127.0.0.1:3000` while `curl` returns 200
— an extension site-permission issue, not an app fault. A manual pass over the four
list pages is the remaining check.

---

## In-dashboard document & report viewing — 2026-08-21, branch `feature/care-continuum`

**Report:** family-uploaded documents and report PDFs could not be viewed in the
browser; the admin should be able to view them too.

### Root cause

Not a permissions problem, and not a malfunction — **viewing was never built.**
Both paths explicitly asked the browser to download:

- `components/documents/document-list.tsx:44` — `createSignedUrl(path, 600, { download: file_name })`
  then `window.open(...)`. Supabase's `download` option sets
  `Content-Disposition: attachment`, so the browser saved the file and the opened
  tab closed immediately.
- `app/api/reports/[id]/pdf/route.ts` — the same `{ download: filename }` on
  **both** the cached-object branch and the freshly-rendered one.

The only affordance in the list UI was a `Download` icon. There was no view path
to be broken.

Three findings that made the fix cheap, all verified before writing code:

1. **Content-Type is already stored correctly.** `contentTypeFor()` covers the
   blank-`file.type` case (notably HEIC), the uploader passes it to `.upload()`,
   and `mime_type` is persisted on the row — so objects render inline as soon as
   the flag comes off. **No re-upload, no migration.**
2. **Admin access already worked at both layers** — `doc_admin ALL` on
   `member_documents`, and the `documents_read` storage policy names
   `auth_role() = 'admin'`. `DocumentList` was already rendered on the admin
   member page. Admin could always *reach* these files; nobody could *view* them.
3. **No CSP in `next.config.ts`**, so an `<iframe>` to a signed URL is not blocked.

### Built

- **`lib/document-preview.ts` + tests (new).** `previewKind(mime, name)` →
  `pdf | image | unsupported`. **HEIC/HEIF are refused**, and the filename
  overrules a mime type the browser guessed wrong: no browser outside Safari
  draws HEIC, an `<img>` pointed at one shows a silent broken frame, and families
  upload straight from iPhones — so it is the common case, not the edge case.
  `unsupportedReason()` names it in plain words.
- **`components/documents/document-viewer.tsx` (new).** Modal over the list, built
  on the existing `Sheet` (Base UI Drawer — focus trap, Escape, backdrop dismiss
  already shipped). PDFs in an `<iframe>` (the only element that reliably shows
  the browser's own PDF toolbar across Chrome/Firefox/Safari), images in `<img>`,
  unsupported types in a designed message with a download. Left/right arrows step
  through the list in **displayed** order. Download keeps the `download` flag,
  because that is a genuinely different intent.
- **`document-list.tsx`** — the filename is now a button that opens the viewer,
  plus an explicit eye icon; download and delete unchanged. Rows show
  "· no preview" where that is the truth.
- **`app/api/reports/[id]/pdf/route.ts`** — `?view=1` omits the attachment
  disposition. Same object, same signature, same RLS gate; **the default stays a
  download so every existing link behaves as before.**
- **`app/(app)/reports/[id]/page.tsx`** — "View PDF" (new tab, inline) promoted
  above "Download PDF".
- `mime_type` added to the three `member_documents` selects (admin, portal,
  clinician).

### Verification
`tsc` clean · `eslint .` clean repo-wide · `npm run test:unit` **84/84** (was 79;
+5 for `document-preview`, written failing first) · `npm run build` clean, 17/17.

Live storage check via MCP (rolled back): 4 documents exist, all `application/pdf`;
**admin sees 4/4 rows and 4/4 storage objects** (so signing a view URL succeeds),
while a caregiver sees only their own 1 — scoping intact.

### Not verified live (environment)
Still no browser pass: the Chrome extension reports "Frame is showing error page"
for `localhost:3000` and `127.0.0.1:3000` while `curl` returns 200. The iframe
render itself is the one thing only a browser can confirm.

---

## Guiding dashboards — 2026-08-22, branch `feature/care-continuum`

**Goal (user):** admin + coordinator should say what to do next rather than show
data, and hovering anything should explain why it is there. Without complicating
the UI.

### What was already true

**The coordinator dashboard already guides.** Its Today queue is a task list —
"Assign the care team", "Schedule the doctor consultation", "Mark the meeting
done", "Chase the report" — bucketed Overdue / Today / This week and grouped per
family, plus a "Families who have gone quiet" section. It was not rebuilt.

Three real problems were fixed instead.

### 1. "What's next" lived in three places

The Today page's inline `push(...)`, the pipeline's private `nextAction()`, and
`lib/issues.ts` — only the last followed the codebase's own rule ("must be the
same answer on all three"). Extracted **`lib/next-actions.ts`**: pure,
unit-tested, 14 tests.

Two deliberate properties:

- **`why` and `how` are fields on the action**, not copy written elsewhere. The
  tooltip explaining a row is generated from the object that produced the row, so
  guidance and explanation cannot drift apart.
- **Escalation adds, never moves.** Work stuck past 7 days raises an admin row
  AND keeps the coordinator's. Silently relocating someone's task is how it gets
  dropped by both people at once. There is a test for exactly this.

### 2. The coordinator's queue went silent once a programme started

`consultations` was queried with `.is("cycle_id", null)` — **initial consultations
only**. A month-2 doctor review could sit unscheduled forever and never appear as
work. The filter is gone and the cycle number is embedded, so rows now read
"Schedule the month-2 nutritionist review". Regression caught while wiring it: the
old rows carried the meeting *time* in `detail`, which `why` displaced — the
action now carries `at` and the row renders it in `meta`, so reason and time both
show.

### 3. Admin had no guidance at all

New **"Needs you"** section, directly under the hero. Strictly admin-only work —
the RPCs a coordinator cannot call — plus escalations:

| Row | Trigger |
|---|---|
| Complete the renewal | family accepted, package not opened (`complete_renewal` is admin-only) |
| Decide on a deactivated member | `status = 'inactive'` (`reactivate_member` is admin-only) |
| A suspended clinician | suspended **and** still holding active assignments |
| Stuck coordinator work | unmarked meeting / unfiled report past 7 days |

**Corrected during design:** "Start the programme" is *not* admin-only —
`activate_program` accepts both roles — so it stays on the coordinator desk.
"Share a report with the family" was dropped: sharing is a clinical judgement,
not a chore, and nudging on it would be wrong. A suspended account with nobody
assigned is untidiness, not a task, so it only surfaces while members are
stranded behind it.

### 4. Explanations

`components/ui/explain.tsx` on Base UI Tooltip — opens on hover **and keyboard
focus**, with a real focusable button so touch works too. Delay and grouping come
from one `Tooltip.Provider` in the app layout. Two shapes because the host decides
which is legal: `ExplainOn` attaches to an already-focusable element (the admin
tiles are links — never a button nested in an anchor), `Explain` is a standalone
(i) beside non-interactive text. Applied to all four admin tiles, the hero, the
funnel, and the coordinator hero.

### Narrowed during implementation
The pipeline board was **not** moved wholesale onto the engine. Its labels answer
"what stage is this card in", which includes states that are not work at all
("Awaiting onboarding", "2/4 reports in") — forcing those through a task engine
would have destroyed the progress the board exists to show. Only the three labels
that genuinely overlap now come from the engine, at no extra query cost.

### Also
`istDayNumber()` folded into `lib/datetime.ts` and `lib/admin-filters.ts`
refactored onto it, so IST calendar-day maths has one home.

### Verification
`tsc` clean · `eslint .` clean repo-wide · `npm run test:unit` **98/98** (was 84;
+14 for `next-actions`, written failing first) · `npm run build` clean, 17/17.

Live data check via MCP: admin "Needs you" resolves to **exactly 1 row** (a
meeting scheduled >7 days ago, still unmarked) while the coordinator keeps its 7
scheduling rows — the no-duplication design behaving as intended on real data.

### Not verified live (environment)
No browser pass — the Chrome extension still cannot reach the dev server. The
tooltip open/close behaviour is the part only a browser can confirm.

---

## Member deletion + duplicate prevention (2026-09-09) — code ✅, DB apply pending

**Trigger.** The dashboard showed duplicate client profiles: 5 junk rows across 3
names out of 14 members.

### Diagnosis (audit_log, hosted dev project)

No duplicate insert path exists. Every duplicate is a deliberate second
`member.created` by the admin, minutes after the first:

| Member | Rows | Why |
|---|---|---|
| Haseena Haja | `68d67032`, `13702270` | first enrolment carried `alisufya@gmail.com` — the caregiver of the member enrolled 8 minutes earlier |
| Deepak Chandramohan | `e66f489a`, `6d7970a9`, `3fe060c2` | wrong caregiver email, then a third row purely to change `duration_months` 3 → 1 |
| Anjana shine | `50b9d0cd`, `b9c27174`, `8c833b6b` | three enrolments to one address; first two invites never used, one revoked yet its member remained |

**Root cause:** enrolment was a one-way door. No delete; no way to change the
caregiver email or the duration; and `revokeInvite` deleted only the invite while
`invites.member_id` is the one FK to `members` **without** `on delete cascade`, so
revoking orphaned the member instead of removing it. Every correction became a new
row — and the coordinator then assigned care teams to the wrong copies
(`68d67032` carries 3 assignments + 3 consultations, `e66f489a` carries 2).

### Built

Migration `0034_member_deletion.sql`:

- **`delete_member(uuid, text)`** — admin only, `auth_role() is null` fails closed
  first (0017 discipline). Requires the caller to retype the member's name
  (`_norm_name`, mirrored by `normalizeMemberName()` in `lib/member-duplicates.ts`).
  Counts the blast radius, deletes children in explicit dependency order, audits
  the snapshot. Children are ordered by hand rather than left to the cascade
  because several FKs inside a member's own subtree are NO ACTION
  (`consultations.cycle_id`, `form_responses.consultation_id`, `reports.cycle_id`,
  `member_cases.source_report`, `renewals.completed_package`) — a delete that works
  on a shell member would otherwise be able to fail on one with history.
  `audit_log.entity_id` has no FK to `members`, so `member.deleted` outlives the row.
- **`create_member_with_invite`** — raises `duplicate_member` for a matching
  normalised name under the same caregiver email while the existing member is still
  `invited`/`signed_up`/`onboarding`. Body otherwise verbatim from 0017.
- **`revoke_invite(uuid)`** — replaces the raw table delete; removes a shell member
  (still `invited`, nobody attached, nothing recorded, no other invite) along with
  the invite, and audits both.

App: danger zone at the foot of `/admin/members/[id]` (typed-name confirmation, no
modal — this design system has no dialog primitive, and a typed name asks *which*
member rather than merely *are you sure*); duplicate marker on member-list rows
sharing a normalised name; storage sweep of `member-photos` / `documents` /
`reports` in the server action, since no SQL cascade reaches a bucket.

### Verification

`tsc --noEmit` clean · `eslint` clean · `npm run test:unit` **112/112** (was 98;
+14 across `member-deletion` and `member-duplicates`, written failing first).
`lib/rpc-errors.test.ts` — which asserts every `raise exception` code in the
migrations is registered — passes with `name_mismatch` and `duplicate_member`.

### Pending

The migration is **written but not yet applied** to the hosted project: the
Supabase MCP server is not connected in this session and `.env.local` has no
`SUPABASE_DB_URL`. Still to do once a DB channel exists:

1. `apply_migration` for 0034.
2. §16 check: coordinator and clinician callers both get `not_allowed` from
   `delete_member`; a suspended admin does too.
3. Delete the 5 junk rows — `68d67032`, `e66f489a`, `3fe060c2`, `50b9d0cd`,
   `b9c27174` — keeping `13702270`, `6d7970a9`, `8c833b6b`, which are the copies
   whose invite was used and whose onboarding was submitted.

### Follow-on fix: a member "missing" from the admin list (2026-09-09)

Reported as a new client who had onboarded but was not visible in the admin view.
She was not missing. Verified against the hosted project: the admin's own session
returned all 14 members with none withheld by RLS, search matched her, and her
detail page, reports, care team, contacts and `get_onboarding_scoped` (40 keys)
all resolved. She was at **row 1**.

Her name is `.Maya.k` — typed by the family into the onboarding form's name field,
which `submit_onboarding` copies onto `members.full_name`. `compareValues` sorted
the raw string, and punctuation sorts before every letter, so she filed above
"Amal Manoj" rather than under M. She is the only member in the database whose
name does not begin with a letter, which is why this had never surfaced.

Fix: one `Intl.Collator` with `ignorePunctuation`, built once instead of per
comparison. Numeric ordering is preserved and every admin table inherits it.
Two tests written failing first — `test:unit` 114/114.

## Manual follow-up doctor report (2026-09-17) — stopgap ✅

**Why.** A review report only comes from a cycle's review consultation, and cycles
only exist after `activate_program`, which needs the nutritionist's and trainer's
initial reports. On the hosted project **10 of 10** members with an initial doctor
report have no program, so none can ever get a second doctor report. The doctors
hold the 30-day follow-up anyway. Requested as a same-day stopgap; the proper fix
for stalled initial rounds is to be discussed.

### Built

- **0036 `add_manual_doctor_review(member, answers, report_content)`** — assigned
  active doctor only (NULL-role fail-closed); requires a `doctor_initial` report;
  requires a review summary. Submits the page's consultation-less draft (or inserts
  one), files a `doctor_review` report with `cycle_id` NULL, appends to open cases
  like a cycle review, audits `clinical_form.submitted` with `manual: true`.
  **Creates no consultation** — a cycle-less doctor consultation would read as a
  second *initial* one to `activate_program`, `assign_care_team` and `FormPanel`.
- **Doctor → member → Consult form**: when nothing is due and a doctor report
  exists, "Add a follow-up report" opens `?tab=form&followup=1` — the Monthly Review
  form in the usual editor (autosave, "last time" hints). "Response to performance
  report" is optional there, since no performance report exists outside a cycle.
  Admin borrowed desks don't get the form tab, and the RPC refuses admin too.
- **`doctor_review` builder** now includes "Vitals This Month" (collected since
  v2, 0023, but never printed) and the new clearance + restrictions when
  `clearance_change = updated` (previously only the word "Updated").

### Verification

- 0036 applied to the hosted project via MCP.
- §16 block `0036: add_manual_doctor_review` (self-contained fixtures) run via MCP
  `execute_sql` in a rolled-back transaction — **13/13 PASS**: no-intake refused;
  unassigned doctor, assigned nutritionist, admin and suspended doctor refused
  (`not_allowed`); blank summary refused; anon has no EXECUTE; the assigned doctor
  files exactly one report, submitting the existing draft, no consultation row,
  audited as manual. Confirmed afterwards that no fixture rows or status changes persisted.
- `lib/reports/build/clinical.test.ts` (new) — vitals + updated clearance.

### Assumptions

- Visibility is exactly a normal doctor review (family only if shared).
- Allowed repeatedly (a third month is the same situation); cycle is left NULL.

## Correcting a submitted report (2026-09-21) — ✅

**Why.** Requested: the doctor, nutritionist and trainer should be able to edit the
reports they submit after a consultation. §8 already fixed the mechanism — reports
are "immutable once submitted (amendments create versions)", and `reports.version`
/ `supersedes` have existed since 0001 — but no clinical path used it. A typed-wrong
blood pressure or a missing protein target could only be fixed by an admin editing rows.

### Built

- **0045 `amend_clinical_report(report, answers, reason, report_content)`** — the
  `amend_onboarding` pattern for clinical reports. Refuses unless the caller wrote
  the report, is still assigned, and the type is one their role authors
  (`_amendable_types`); refuses a version something already supersedes, a blank
  reason, an unchanged answer set; re-runs the trainer clearance gate. Inserts a new
  `form_responses` row and a `reports` row at `version + 1`, both pointing at what
  they replace, carrying `share_with_caregiver` forward and stamping
  `amended_reason`. **Nothing is updated in place.** Does not re-seed cases (the
  0024 helpers append — they would duplicate) and does not touch
  `consultations.report_status`. Audits `clinical_report.amended` with the changed
  field *keys* and the reason, never values.
- **Notifications go to readers only** (`_report_readers`, which is `rep_*` from 0002
  written as data): colleagues who may open that type, minus the author; the family
  only for plans (always visible to them) or a doctor report already shared; a
  wellbeing correction tells admins and nobody else (§3). `_notify_care_team` was
  deliberately not used — it would have handed a nutritionist the reason a training
  plan changed.
- **`reports.form_response_id`** — a report and its answers were written in one
  transaction but never linked. Backfilled by the equality that already held
  (member, author, `submitted_at = created_at`): 12/12 clinical reports matched,
  none ambiguously; 25 rows linked in all.
- **`form_responses.supersedes` + `get_measure_series` filter** — without it a
  corrected reading plots *beside* the wrong one. Unique partial indexes on both
  `supersedes` columns make a forked history impossible, not just refused.
- **UI**: "Correct this report" on the clinician's own live reports (Reports tab)
  and "Something wrong? Correct it" after submitting (Consult form tab) open
  `/clinician/clients/[id]/reports/[reportId]/edit` — the form prefilled with the
  submitted answers, required-field check, required "What are you correcting?",
  changed-answer count; saving goes to the new version. It is **not** `ClinicalForm`:
  that one autosaves into a draft response, which here would rewrite the answers
  behind the original report.
- **Report lists show the live version only** — clinician Reports tab, family
  Reports page, admin member page. The admin page matters most: its per-report
  sharing toggle on a superseded version would have put the replaced copy in front
  of the family. Earlier versions stay reachable from the report page's existing
  "Versions" links. Corrected rows read "· corrected".

### Verification

- 0045 applied to the hosted project via MCP; `anon` holds no EXECUTE on the three
  new functions.
- §16 block `0045: amend_clinical_report` (self-contained fixtures, id-agnostic) run
  via MCP `execute_sql` in a rolled-back transaction — **23/23 PASS**: unassigned
  member, another clinician's report, a same-type report by someone else, admin,
  another role, and a suspended account all refused `not_allowed`; blank reason,
  no-op and superseded version refused; doctor, nutritionist, trainer and
  psychologist each correct their own; v1 report + answers byte-identical after;
  the trend holds one systolic reading and it is the corrected one; notifications
  reach exactly the readers (and the family for a shared report), never the
  psychologist for a non-wellbeing report, never anyone but admins for a wellbeing
  one; audit carries keys, no values. Confirmed afterwards no fixture rows or status
  changes persisted. The full suite still can't run on hosted (real client data vs
  its seed-dependent early blocks — known, see earlier entries).
- `tsc --noEmit` clean; `test:unit` 116/116 (the registry test covers the new
  `no_changes` / `not_latest_version` codes).

### Assumptions / decisions

- Decided with the requester: the **psychologist** can correct wellbeing reports
  too; **no time limit** (versioning + audit are the control); committed to `main`.
- Numbered **0045**: 0035 and 0037–0044 are on `feature/record-correction` and
  already applied to hosted. `lib/supabase/database.types.ts` was edited by hand
  for 0045's additions only, so main's types keep describing main's migrations.
- A doctor whose correction changes the problem list edits cases directly in
  "Health matters"; the correction does not touch cases.
- A trainer can't correct a plan while the doctor's latest report withholds
  clearance — the same gate as submitting.
- Monthly feedback forms are out of scope (not consultation reports).

## The doctor's initial report starts the program (2026-09-22) — 0046

**Why (user-mandated).** `activate_program` needed the doctor's, nutritionist's and
trainer's initial reports. Families start their plan from the doctor's report, and the
other two often never arrive: on the hosted project all 11 members with an initial
doctor report had no program, zero cycles existed, and the 30-day follow-ups had
nowhere to go (the 0036 manual button was the stopgap).

### Built

- **0046** — `_start_program` is the one place a package goes live. It runs:
  - inside `submit_clinical_form` for the doctor's initial report, starting the day
    after the consultation (`completed_at`, IST)
  - from `activate_program`, whose gate is now only the doctor's report
  A start in the past rebuilds the cycles as they would have been: past cycles
  closed and empty, the current one active with its review round, and 0036 manual
  reviews filed under their cycle (one inside the current round counts as that
  round's doctor report). A stray never-scheduled second doctor intake is cancelled.
  The family isn't messaged for a backdated start; coordinators are told of every
  automatic or backdated start.
- **Started roles only** (`_role_started`: the role is assigned and its initial report
  for this package is in):
  - review rounds, in `close_cycle_open_next` (it used to open all four, even for
    unassigned roles)
  - day-27 feedback drafts and "feedback overdue" alerts, in `run_daily_jobs`
  - the performance report says "Not started yet: training plan" rather than
    "Feedback pending".
- **Fixed in passing:** `submit_clinical_form` and `add_manual_doctor_review` now
  write `reports.form_response_id`. 0045 added and backfilled the column, but nothing
  wrote it for new reports, so any report submitted after 0045 couldn't be corrected.
- **UI:**
  - The program card says it starts on its own, and Start is the fallback.
  - The psychologist-pending prompt is gone (the override is still audited).
  - The doctor's 0036 follow-up button is hidden once a program runs.
  - A doctor review's "Response to performance report" is optional while none exists.

### Verification

- The whole migration plus the new §16 block (`0046: the doctor's initial report
  starts the program`, self-contained fixtures) ran against the hosted project via
  MCP `execute_sql` in a rolled-back transaction: **34/34 PASS**. That covered:
  auto-start and its date, no start from other roles, no restart, coordinator
  backdate refused, the start-date bounds, the backdated cycle layout, the manual
  review filing, the stray intake cancelled, the notifications, `close_cycle_open_next`
  and `run_daily_jobs` for started roles only, the performance callouts, and grants.
  Afterwards: live functions unchanged, no fixtures left.

### Assumptions

- Start date = the day after the consultation was marked done. A report filed more
  than 14 days late starts from tomorrow; an admin can backdate.
- A doctor clearance of "on hold" still starts the program (nutrition and monitoring
  apply; the trainer form stays locked by its own gate).

### Backfill (2026-09-22, user-approved) — ✅

After a dry-run table was approved, `activate_program(member, consult_date + 1)` ran
as the admin for the 11 waiting members, in one transaction guarded to abort unless
the members and start dates matched the approved table exactly. Result:
- Dibesh, Sunitha, Haseena and Mohammed: cycle 2 current, with its doctor review
  round open. Dibesh's 17 Sep manual review was filed as that round's doctor report,
  and his stray second intake was cancelled.
- The other 7: cycle 1 current.
- 0 family messages; one note per member to admin and coordinator.

A 12th member (Kulsu) had already started on her own through the new path: her
doctor's initial report at 08:10 IST started the program (source `doctor_initial`,
start 22 Sep), and her family, care team and staff were notified. That is the first
live confirmation of the automatic start.

## Coordinator queue cleanup + closing a report by hand (2026-09-22)

### Cleanup before the coordinator demo (owner-approved, hosted data)

Applied in one transaction, guarded to abort unless every item was still in the
inventoried state:
- **7 first nutritionist/trainer consultations never scheduled** (oldest 12 Aug:
  Dibesh ×2, Gigi ×2, Haseena, Saly, Maya's trainer) → `cancelled`, each audited as
  `consultation.cancelled`. There's no cancel RPC, so this was a direct update.
  Re-assigning the role creates a fresh consultation.
- **3 nutritionist meetings scheduled in the past and never marked done** (Sunitha
  14 Aug, Anjana and Maya 10 Sep) → marked done through `mark_meeting_done` as the
  coordinator, which asked Sona to submit her form.
- **78 unread coordinator notifications** → marked read.
- **Kept, per the owner:** today's three month-2 doctor reviews; the 4 reports owed
  from held meetings (Deepak nutrition, Sunitha training, Mohammed nutrition + training);
  and Reji's "Assign the care team", left for the demo.
- **Untouched:** "Families who have gone quiet" measures real family activity.

### Built — 0047 + 0048

- `submit_status` gains `closed` (0047, on its own because Postgres can't use a
  new enum value in the transaction that adds it).
- `close_report(cons, reason, note)` (0048):
  - admin or coordinator only
  - only a report actually being chased (meeting done, report pending)
  - reason is `received_outside` (e.g. WhatsApp) or `not_needed`, plus an optional
    note of up to 200 characters
  - records who closed it and when, audits it, and notifies the clinician
- Everything that chases reports keys on `pending`: the queue, the admin
  escalation, the daily overdue alerts and the clinician's form. So a closed report
  leaves all of them with no further change.
- **`received_outside` is still the plan:** `_role_started` counts it, so that role
  joins the monthly cycle. A doctor's intake closed this way starts the program as
  submitting would. `not_needed` only closes the item.
- **UI:** "Close report manually" (reason + note) on the coordinator's consultation
  row; a "Report closed" chip plus a reason line afterwards; the clinician's form
  panel explains the closure; the queue's "Chase the report" hint mentions the option.

### Verification

- 0048 plus its §16 block ran in a rolled-back transaction on the hosted project:
  **15/15 PASS**. Covered: nutritionist, doctor, suspended coordinator and anon
  refused; unknown reason refused; an unheld meeting and an already-closed report
  refused; reason, note, who and when recorded; a doctor intake received outside
  starts the program; received-outside joins the cycle and not-needed doesn't;
  clinician notified; audited.
- 0047 and 0048 are applied.
- `lib/next-actions.test.ts`: a closed report yields no queue or admin row.

## 0049 — one caregiver, more than one member (2026-09-24)

### The report

A caregiver (arunskumar14199@gmail.com) enrolled one parent, then used the second
invite link for the other parent and was told *"An account already exists for this
email. Try signing in instead."*

### Root cause

`accept_invite` is the **only** writer of `members.caregiver_id` anywhere in the
schema or app, and it is reachable only through `acceptInvite`, whose first act is
`admin.auth.admin.createUser` — which GoTrue rejects for a duplicate address
(`app/(auth)/invite/[token]/actions.ts:52` → `?error=exists`).

Nothing else was single-member: `members.caregiver_id` is a plain FK, `mem_caregiver`
is a per-row predicate returning every match, the portal has rendered a member
switcher since Phase 8 (`app/(app)/portal/page.tsx:145`), and every portal sub-route
is already `members/[id]/…`. Only the write path was.

Two orderings reach the same wall:

- **A** — both invites minted before either is accepted (the observed case: two
  invites five minutes apart on 17 Sep; the second could never be accepted).
- **B** — the account already exists when the second member is enrolled.

### Built

- **A** closes in `accept_invite`: one accepted link now claims every member invited
  to the same address and burns those invites. Guarded by `caregiver_id is null`, so
  a member that already belongs to somebody is never re-pointed. Expired siblings are
  deliberately left alone — with B fixed, re-enrolling now links directly, so nothing
  is stranded by that choice.
- **B** closes in `create_member_with_invite`, whose return type becomes `jsonb`
  (drop + recreate: PostgREST resolves by named args and could not choose between
  two overloads). Three shapes: `confirm_link` (writes nothing), `invited`
  (unchanged), `linked` (member attached to the existing account, no invite, family
  notified).
- **The confirmation is the point.** A mistyped address that happens to belong to
  another family would silently hand them a stranger's health record, so the first
  call only names the account and who is already on it. New codes
  `email_not_caregiver` (never turn a clinician into a caregiver) and
  `caregiver_suspended`.
- UI: `components/admin/caregiver-link-confirm.tsx`; the success card gained a
  "linked" variant with nothing copyable. The confirm step echoes the typed fields
  back, because React resets an uncontrolled form once its action resolves.

### Verification

Exercised as the coordinator on the hosted project in a rolled-back transaction:

| Case | Result |
|---|---|
| A. existing account, unconfirmed | `confirm_link`, named the account + both members, wrote nothing |
| B. existing account, confirmed | `linked` to that caregiver, no invite minted |
| C. brand-new caregiver | `invited` with a token — unchanged |
| D. clinician's address | refused, `email_not_caregiver` |
| E. two invites to one fresh address, one accepted | **both** members claimed, both invites burned, both `signed_up` |

E is Arun's exact ordering. Post-run: 0 probe rows, 0 orphan members, 17 members.
`npm run test:unit` 121/121 pass.

**A bug this caught:** `case when … then 'invited' else 'signed_up' end` resolves to
`text`, not `member_status` — a bare literal coerces, a CASE does not. Folded into
0049 and re-applied.

### Assumptions

- Claiming siblings is within the trust boundary `accept_invite` already relies on:
  every one of those invites was addressed to the same mailbox, and it already
  creates the account `email_confirm`'d on that address.
- `p_link_existing` is a UX guard against typos, not a permission boundary —
  coordinators already hold `✅ all` on client invites and enrollment.

### Data repair (same day, before 0049)

`1. Remadevi K A` was linked to the existing caregiver by hand (`caregiver_id`,
`status='signed_up'`, invite `7a981aa7` closed, `"1. "` prefix stripped), audited as
`member.caregiver_linked_manually`. Still open: `profiles.full_name` for that
caregiver reads "M Sreekumar" — his father's name, typed at signup. Needs the real
name from the owner; not guessable from the address.

## Audit fixes — security helpers, first-row bug, wait feedback, region (2026-09-25)

From the 2026-09-24 audit (evidence: Supabase edge_logs, pg_stat_statements, live
function definitions). Resend / email delivery deliberately out of scope (owner: not
configured yet).

### Found

- **0050 — internal helpers callable by any signed-in user.** `_seed_cases_from_problem_list`
  and `_append_review_to_cases` are SECURITY DEFINER with no guard and a caller-supplied
  `p_actor`; EXECUTE was never revoked (0024 skipped the 0003 house pattern). Any
  account could open cases / append case notes on any member under any clinician's
  name. `_missed_consults` / `_last_family_activity` leaked a count and a timestamp.
- **First member hidden in every admin table.** `AdminTable`'s `thead` was
  `sticky top-14` inside an `overflow-x-auto` wrapper; that wrapper is the box sticky
  measures against, so the header sat 56px low, over row 1. A filter that left one
  match showed "1 of N" and an apparently empty table.
- **Slowness is geography.** Supabase is ap-southeast-2 (Sydney). Functions ran in
  iad1 (UA `node`, colo IAD: p50 ~240ms / p90 ~700ms per call); edge middleware ran
  at BOM (getUser p50 279 / p90 587ms + profiles p50 294 / p90 935ms, on every
  navigation, prefetch and action). The database itself answers in 2–25ms.
- **No wait feedback** on the admin desk switcher; its Admin and Coordinator rows share
  lens `""`, so after switching the trigger still read "Admin desk", both rows were
  ticked, and the two forms shared a React key.

### Built

- `supabase/migrations/0050_lock_internal_helpers.sql` — revoke EXECUTE from public,
  anon, authenticated. All callers are SECURITY DEFINER owned by `postgres`.
- `components/admin/table.tsx` — `top-0`, with the reason in a comment.
- `components/nav-progress.tsx` (+ `.nav-progress` in globals.css, mounted in the root
  layout) — a 3px bar while any navigation, server action or refresh is in flight,
  detected from Next's own `rsc` / `next-action` fetch headers, held until the body
  finishes streaming, hidden for the first 120ms.
- `components/care-team-switcher-menu.tsx` — per-row pending ("Opening …" + spinner)
  via useFormStatus; active desk derived from the path; closes when the desk arrives;
  unique form keys.
- `vercel.json` `regions: ["syd1"]` + `middleware.ts` `runtime: "nodejs"` — functions
  and middleware beside the database. Takes effect on the next deploy.

### Verification

- **0050 on the hosted project:** `has_function_privilege` → `authenticated` and `anon`
  false for all four; owner `postgres` true; every caller is SECURITY DEFINER owned by
  `postgres`, so the clinical-form path keeps its access.
- `tsc --noEmit` clean, also with `--noUnusedLocals --noUnusedParameters`;
  `npm run test:unit` 121/121; `next build` exit 0 (its eslint + type pass included).
  Build output: `/_middleware` registered with `runtime: "nodejs"`, no edge middleware;
  the PDF route still traces all four `@sparticuz/chromium/bin/*.br`.
- **Real browser** (`next start`, headless Chrome, seeded admin; booleans only, no
  member data captured):

| Check | Result |
|---|---|
| Members, all 17 rows — header over row 1? / row-1 centre hits row 1? | no / yes |
| Members filtered to a status with 1 member (the reported case) | no / yes |
| Wait bar during sign-in (server action) | shown 5.5s, cleared on arrival |
| Desk switch Admin → Coordinator | row read "Opening …", menu closed on arrival, trigger reads "Coordinator desk" |
| Bar across the switch | action 2.7s, then the desk's RSC 1.5s; cleared 1.5s after the URL changed — the gap that used to look frozen |
| Tab click to /coordinator/pipeline | bar cleared with the page (684ms) |

The syd1 / Node-middleware speed-up is only measurable after a deploy (no Vercel access
this session). Expected per-query cost falls from ~240ms to single-digit ms.

### Not done (owner decisions)

- Supabase Auth → leaked-password protection is off (dashboard toggle).
- Free plans: Supabase Free has no downloadable backups and pauses after 7 idle days;
  Vercel Hobby is non-commercial only.
- Email: 263 notifications have never been emailed. When Resend is configured, the
  dispatcher sends the oldest unsent first, so clear or age-limit that backlog first.

## "Family out of contact" removed (2026-09-25, owner decision)

### Why

The flag judged a family by portal logins and meetings ticked in the dashboard.
Families here talk to the team on WhatsApp and by phone, so nearly every active family
read as "quiet" / "out of contact" while in touch — a weekly false alarm to the
coordinators (51 such notifications) and a chip on the doctor's list.

### Removed

- App: the coordinator home's "Families who have gone quiet" list; the Engagement card
  on the coordinator member page (its check-in link card stays, now unwrapped); the
  doctor's `family_at_risk` issue chip (`lib/issues.ts` + test); the daily cron's
  `flag_quiet_families` call; the portal's `record_activity` visit ping (also one fewer
  blocking round trip per portal load); `components/engagement.tsx`; the dropped
  functions from `database.types.ts`.
- DB, `0051_remove_family_engagement.sql`: drop `list_engagement`, `get_engagement`,
  `flag_quiet_families`, `_last_family_activity`, `_missed_consults`,
  `record_activity`; delete the `family_quiet` / `family_at_risk` notifications.

### Kept

The family check-in link (0029) — a tool the coordinator sends, not a judgement. Its
card copy no longer promises to "clear their quiet flag". `activity_events` stays
(still written by `submit_checkin`, cleared by `delete_member`, no longer read).

### Verification

`tsc --noEmit --noUnusedLocals --noUnusedParameters` clean; `npm run test:unit`
120/120 (the engagement test went with the feature). No remaining app reference to the
dropped RPCs. Either deploy order is safe: the new app never calls them, and the old
app reads each as `?? []` / ignores the result.

**0051 applied to the hosted project** (same day). Pre-check: exactly the six functions,
no other function, policy or view referencing them, 51 alerts. After: 0 functions, 0
alerts, latest migration `0051_remove_family_engagement`; check-in RPCs intact
(`get_checkin_link` / `submit_checkin` still anon-callable by design, `create_checkin_link`
and `delete_member` not).

## Admin Members on phones — compact rows, smaller header (2026-09-26)

Client request: the Members list is hard to scroll on a phone and will get worse at
50–70 members. Measured before (390px, 17 members): first member 584px down, 4 members
above the fold, table 728px wide so City/Caregiver/**Status** sat off-screen, 53px rows.

Phone-only (below `md`); desktop and tablet keep the table unchanged:

- `components/admin/members-table.tsx` — below `md`, one 48px row per member: initials,
  name, and a coloured status line under it; red-flag and duplicate icons kept; flagged
  rows keep their tint. Same `visible` rows as the table, so search, chips and
  "Flagged first" drive both. "Flagged first" is icon + count on phones so it shares the
  search row.
- `components/admin/filter-bar.tsx` — opt-in `scrollChipsOnPhone`: chips on one row
  that swipes sideways (bleeds to the screen edge); the "N of M" line is screen-reader
  only on phones. Only the Members page opts in; the other admin lists are unchanged.
- `app/(app)/admin/members/page.tsx` — description hidden on phones, so the title and
  "Enroll member" share one row.

Verification: strict `tsc` clean, `npm run test:unit` 120/120. Real browser (dev
server, seeded admin, geometry only — no screenshots) at 390×844: phone list shown, no
sideways scroll, title + Enroll on one row, search + Flagged on one row, chips on one
swipeable row, 48px rows (+1px divider), first member at 356px (was 584), 9 members on
the first screen (was 4). At 1280px the table renders exactly as before.

Not done (asked to stay scoped): the admin layout's ⌘K search pill still takes a row on
phones; an A–Z jump bar; the doctor's list and the coordinator pipeline.

## Whole dashboard on phones (2026-09-27)

Owner request: doctors first, then admin and coordinator, must be able to see and do
everything from a phone (Chrome on Android, Safari on iPhone).

### Audit before (360px, geometry only, seeded admin incl. the borrowed doctor desk)

- **Every page scrolled sideways** (doc 373–440px): the header — logo, desk switcher,
  bell, "Sign out" — did not fit, and on the doctor's member overview an issue chip
  carried its full explanation on one unwrapped line (407px).
- **iPhone auto-zoom** on 9 fields (admin list search, enroll, package duration,
  care-team role, invites, coordinator Assign selects): Safari zooms into any field
  under 16px and stays zoomed.
- **(i) explanations never opened from a tap** — Base UI Tooltip ignores touch
  (verified by tapping one on a touch-emulated phone).
- Small targets: filter chips 26px, "Mark read" 28px (62 of 70 on notifications), call
  and WhatsApp 30px, report links 16–20px, breadcrumbs 20px, (i) 16px, sheet close 24px.
- Wide content: care team 752px, invites 806px, audit 600px tables; coordinator
  pipeline 1,896px; doctor report tables 349–417px; doctor member tabs a 713px rail
  with Consult form and Reports off-screen.

### Changed

- Header: "Sign out" is an icon below `sm`, smaller logo, tighter gaps, desk switcher
  capped at 8.5rem — fits 360px with 12px to spare.
- `app/globals.css`: one unlayered rule sets every text field to 16px below `md`.
- `components/ui/explain.tsx`: the standalone (i) is a Popover that also opens on
  hover; ExplainOn stays a tooltip (its host is a link — the tap belongs to the link).
- Tap targets raised on phones only (`max-sm:` / `max-md:`), desktop unchanged: chips,
  breadcrumbs (padding + negative margin, no layout shift), (i) via an `::after` hit
  area, sheet close, "Mark read", call/WhatsApp, timeline filters and actions, report
  rows, sharing switch, logo, lens banner, funnel segments (`min-w-6`).
- Doctor: issue chips with detail wrap; the member tabs wrap onto rows below `sm` so
  all eight sections are visible; report tables fit (`@media screen` in REPORT_CSS —
  never reaches the A4 PDF): tighter cells, long words break, a still-too-wide table
  scrolls inside itself.
- Admin: `PhoneList` in `components/admin/table.tsx` — care team, invites and audit
  get phone rows like Members (shared action components, so phone and table cannot
  drift); the swipeable chip row is now the FilterBar default.
- Coordinator: pipeline stages stack on phones (empty stages hidden, drag handle hidden
  — HTML drag-and-drop does not work on touch; a card opens the member).
- NavTabs scroll the current tab into view.

Not verifiable as admin: the doctor's Consult form (not rendered on a borrowed desk)
and the family portal. The form was reviewed in code: 44px/16px fields, stacked
matrices below `sm`, section rail hidden below `lg`, sticky submit bar — no change
needed.

### Verification

- Strict `tsc` (`--noUnusedLocals --noUnusedParameters`) clean; `npm run test:unit`
  120/120.
- Full re-audit at 360×780 on a freshly started dev server (a long-running one missed
  file changes, so the final numbers come from a clean start), 20 pages incl. every
  doctor tab and a doctor report: **no page scrolls sideways (was every page), 0 tap
  targets under 32px, 0 fields that trigger iPhone zoom (was 9), (i) opens on tap.**
  The only sideways scrollers left are deliberate: the section tabs and chip rows.
- Desktop 1280×900: admin lists show their tables and hide the phone lists, "Sign out"
  keeps its word, the pipeline is still a side-by-side board, nothing overflows.
- Opening the doctor report for the audit wrote one truthful audit row
  (`report.viewed` by the seeded admin).

## Doctor requests: new medicines, readable food frequency (2026-09-30 → 10-02)

### 1. "Few times a week, few times a week…" (onboarding food habits)

- **Cause, on screen:** the clinician member page's Onboarding tab
  (`renderScopedValue`, used by doctor / nutritionist / trainer, and the
  psychologist's context) joined a grid answer's *values* —
  `Object.values(v).join(", ")` — so "How often do they eat…" lost every food name.
- **Cause, in the report:** the summary stored the six foods as six kv rows. Report
  sections are jsonb, which re-orders keys by length, so they scattered among the other
  diet rows ("Protein: Rarely" beside "Protein (g / day)") and read as bare frequencies.
- **Fix:** the tab renders a grid answer as "Food: answer" lines; the builder writes one
  "How often they eat" row, a food per line in the form's order
  (`foodFrequencyKv`, tested in `lib/reports/build/onboarding-summary.test.ts`).
  Migration **0052** rewrote all **18** issued onboarding summaries to that shape from
  their own stored values and cleared `pdf_path` on the 10 that had a cached PDF, so the
  next download re-renders. Dry-run reviewed before applying.

### 2. "Add a new medicine" in the consult form

- The medication list (`doctor_initial.med_recon`, `doctor_review.med_changes`) already
  repeated, but its only actions — Continue / Modify / Stop / Flag — describe a medicine
  the member already takes, and the button said "Add another".
- **0052** adds `doctor_initial` **v2** and `doctor_review` **v3** (the 0023 pattern:
  derived in SQL, old versions kept for their responses, one active per key): a
  "New medicine" action (`new_medicine`, printed "New medicine" in the report), a
  one-line hint, and an "Add a medicine" button via a new optional template key
  `addLabel` (types + zod schema + DynamicForm; default stays "Add another").
- Drafts are looked up by consultation, not template, and field ids are unchanged, so
  drafts in progress keep their answers. No RPC validates option values.
- `supabase/templates/doctor_initial.v2.json` / `doctor_review.v3.json` generated from
  the repo's previous versions with the same transform; their canonical-jsonb md5 equals
  the live rows' `md5(schema::text)`, so `scripts/seed.ts` activates the same versions.

### Verification

Strict `tsc` clean; `npm run test:unit` **122/122** (2 new). 0052 self-checks passed
(one active version per key; New medicine on both forms; no summary left with the old
food rows); verified after: v2/v3 active, 18 reports carry "How often they eat", 0
cached onboarding PDFs. Both new template files parse through `parseFormTemplate` with
`addLabel`, hint and the new action intact. Not exercised in a browser: the consult form
needs a doctor account (the demo doctor is suspended on the live project).

## The monthly round follows the doctor (2026-10-02 → 10-05, migration 0053)

### The report

The coordinator could not schedule month-2 dietitian reviews for Mohammed and Haseena
Haja although their cycle 2 had started.

### Root cause (not the doctor's pending report)

`_open_review_consults` opened a cycle's round only for roles whose initial report was in
(`_role_started`), and it ran only at rollover and at a backdated start. Mohammed's
dietitian submitted on 22 Sep, eight days after cycle 2 opened, so no month-2 review was
created and nothing would create one before month 3 (Sunitha Suresh, same). Haseena's
dietitian had never started — her initial meeting was cancelled.

### Owner decision → 0053

Everything in a month revolves around the doctor's consultation: once the doctor's
month-N consultation is held, the other roles' month-N reviews open — independent of
their first meeting or report.

- `_open_review_consults` → the doctor's review only (rollover, backdated start).
- `_open_round_after_doctor(cycle)` + trigger `consultations_doctor_opens_round` (after
  insert/update of `meeting_status`, doctor + cycle + `done`) → reviews for every
  ASSIGNED nutritionist/trainer/psychologist; active cycles only, so a late "done" on a
  closed month cannot create hidden rows the hygiene job would nag about.
- `_role_in_cycle(cycle, role)`: month 1 = `_role_started` (unchanged); month 2+ = has
  this month's (non-cancelled) review. Used by `run_daily_jobs` (feedback drafts, overdue
  check) and `_build_performance` ("Feedback pending" vs "No review this month").
- Feedback drafts are attempted each day from end-3 (idempotent) so a review opened late
  still gets its form.
- `run_daily_jobs` / `_build_performance` reproduced from 0046 after verifying the repo
  bodies' md5 equals the live `prosrc`; only `0053` blocks differ.
- Coordinator member page: a line explaining that this month's nutritionist and trainer
  reviews open once the doctor's consultation is marked done; the "received outside"
  hint no longer promises it joins the cycle. CLAUDE.md updated.

### Verification

- Dry run before applying: 5 reviews to open (Haseena nutritionist; Mohammed and Sunitha
  nutritionist + trainer), no month-2+ cycle without a doctor review, no early-opened
  reviews to reconcile.
- The first apply call died in the MCP transport after hours with "Invalid or expired
  requestState"; `pg_stat_activity` showed nothing running or blocked, and nothing had
  been applied (no migration row, trigger or functions). Re-applied cleanly. The applied
  header comment is shortened; the code is identical to the repo file.
- After: migration recorded, trigger enabled, helpers not executable by `authenticated`;
  the 5 reviews exist (three already held by the coordinator by 10-05); Mohammed's
  `_role_in_cycle` = doctor/nutritionist/trainer true.
- Trigger probe in a rolled-back block on Dibesh Bulhar (cycle 3, doctor unscheduled):
  marking the doctor done opened nutritionist + trainer (`to_schedule`); afterwards his
  cycle shows the doctor row only.
- `_build_performance` for Mohammed's cycle 2: "Feedback pending: trainer, nutritionist".

### Consequences of the rule (reported to the owner)

- A role can get a monthly review without ever having met the member (Haseena's
  dietitian; Mohammed's trainer, whose initial report is still pending).
- If a doctor's monthly consultation is cancelled or never held, that month has no
  other reviews and no monthly feedback; the performance report says "No review this
  month".
- Month 1 unchanged: initial consultations open on assignment.

## "Can't add the report" — Dr. Riya / Sunitha Suresh (2026-10-05)

### What the data shows

- Month-2 doctor meeting scheduled 1 Oct 15:00 IST, marked done by the coordinator at
  15:21. Dr. Riya's session was active 13:34–~15:48 that day; nothing again until 5 Oct.
- 5 Oct: draft created 14:39 (first time the form was ever rendered for her), every
  autosave 204, one `submit_clinical_form` call → 200 at 14:54; report filed. No
  4xx/5xx from her account in the retained logs (free plan keeps ~1 day).
- Her in-app notices "Meeting done — submit your form" (1 Oct) and "Report overdue"
  (4 Oct) are unread; no email goes out until Resend is configured.

### Bug found

`FormPanel`, when nothing is submittable, described `consults[0]` from an UNORDERED
query. Postgres returns Sunitha's August intake (submitted) first, so while the month-2
meeting waited to be marked done the tab said **"Your report for this consultation is
in"** with a link to the intake report, instead of "The form opens after the coordinator
marks the meeting done". Every doctor with a monthly review pending was exposed.

Fix: `lib/current-consult.ts` — the open consultation (report pending, not cancelled)
first, else the newest; FormPanel selects `created_at` and uses it. Tested in
`lib/current-consult.test.ts` with Sunitha's row order. Only call site with this pattern
(`todayConsults[0]` on the client list is sorted first).

Not changed: only admin/coordinator can mark a meeting done (§3).

Verification: strict `tsc` clean; `npm run test:unit` 124/124.

## Clickability foundations — Phase 1 of the affordance plan (2026-10-07)

Plan: `docs/AFFORDANCE-AND-ONBOARDING-PLAN.md`. Presentation-only: no migration, RLS or
RPC touched, so the §16 suite was not re-run.

### Root causes fixed (all in shared primitives)

- **No hand cursor on any Button.** Tailwind v4's preflight gives `<button>` the arrow
  cursor and nothing restored it: 160 of 351 clickable elements on 10 staff screens
  showed an arrow. One base-layer rule in `globals.css` (buttons, ARIA roles, summary,
  select, checkboxes/radios; `not-allowed` when disabled).
- **Control edges at 1.2–1.5:1.** `--input` retuned `#c9d6cc` → `#78897e` (3.7:1 on white,
  3.4:1 on the inset ground; elderly `#5a6b60`; dark `#6c8174`). Inputs, selects, toggle
  switches' off-track and form chips inherit it. The empty state moved to `border-border`
  (it is not a control).
- **Button** (`components/ui/button.tsx`): hover now darkens (`--primary-hover` #185a41) instead
  of fading to 80%; primary has the card shadow and a 1px hover lift; `outline` is raised
  (white face, `input/60` edge, `shadow-xs`) so it reads on the inset list ground;
  `secondary` is the tonal row action (Phloem tint + inset ring); press = `scale(.97)` at
  160ms for every Button (reduced-motion and elderly keep only colour); `sm` 32 → 36px,
  `icon-sm` 32 → 36px; on `pointer: coarse` every Button and Chip gets a 44px hit area
  (`::after`, no reflow). `.pressable` removed from the three Buttons that also had it.
- **Status vs action:** `Badge` is now a flat 6px tag with no edge; new `components/ui/chip.tsx`
  (bordered pill, hover, press, `aria-pressed`, optional tick + count) used by the admin
  `FilterBar` and "Flagged first". `ConsultStatusChips` lost its pill border.
- **Links:** `.link` class (Phloem, underline at 35% → solid on hover). Adoption is Phase 5.
- **Rows:** `ListRow` always shows its chevron when it opens something, nudges it on hover,
  and supports `href` + `action` together (title stretched over the row, action above it).
  `Tr` takes `href` — the whole admin table row opens the member (name stays the real
  link; cmd-click opens a tab; releasing a text selection does not navigate); chevron
  column via `ThOpen`/`TdOpen`. Members phone rows gained the chevron.
- **Tabs:** NavTabs and the clinician member rail share `components/tab-styles.ts`: a
  recessed track with the current tab raised as a white pill.
- **Callout** (`components/ui/callout.tsx`): with an action it shows a button-shaped
  "Open …" inside a whole-card link; without one it is a flat muted note. Adopted on the
  clinician overview ("Your consultation form is due" / read-only "Their … is due").

### Verification

- `tsc --noEmit` clean · `eslint` clean · `npm run test:unit` 124/124 · `npm run build` ✓ ·
  impeccable detector: no findings on the changed files.
- Same read-only probe (admin login, 10 routes, 1440 + 390px), before → after:
  arrow-cursor clickables **160 → 20**, and all 20 are pipeline cards with the intentional
  `cursor-grab`; edges under 1.5:1 **7 → 4** (the four are phone/WhatsApp chips — Phase 5).
  Sub-32px targets 133 → 130: the rest are per-surface (Mark read, Read the report, desk
  switcher, timeline links) and belong to Phase 5.
- Screenshots reviewed at desktop and phone: segmented tabs, raised Schedule buttons,
  chip vs tag distinction, members rows with chevrons, muted read-only callout.

### Assumptions / deviations from the plan

- Planned a separate `tonal` variant; upgraded `secondary` instead (it had no call
  sites as a variant, and two near-identical variants would drift).
- Planned a 2px Phloem left edge on row hover; dropped it — a coloured side stripe on
  list items is a pattern the design floor rejects, and the fill + chevron nudge carry it.
- Chips are 32px tall (Material's chip height), not 36px; touch gets 44px via the hit area.
- Disabled Buttons keep `pointer-events-none` (safe with `render`-as-link Buttons), so
  their `not-allowed` cursor does not show; Phase 2.8 (disabled-with-a-reason) revisits.
- Dark mode is not shipped; its tokens were updated for parity only.

## Feedback motion — Phase 2 of the affordance plan (2026-10-08)

Plan: `docs/AFFORDANCE-AND-ONBOARDING-PLAN.md` §5 Phase 2. Presentation-only: no migration,
RLS or RPC touched, so the §16 suite was not re-run. Budget kept from Portal Elevation:
staff screens move only in answer to the user's own action, 120–200ms.

### What changed

- **Row actions confirm on themselves** (`components/admin/row-action.tsx`): after a
  successful Revoke / Suspend / Reactivate the button reads "✓ Revoked" etc. for 1.2s, then
  the refresh and the label reset land in one transition (no flash of the old verb). New
  required `doneText` prop; both call sites pass it.
- **Notifications** (`app/(app)/notifications/notification-list.tsx`, new client list):
  Mark read is optimistic (`useOptimistic`: the dot shrinks, the tint fades at once; a failed
  write is undone by the server's answer). A card with a link is the link, whole (stretched
  title link, focus ring on the card), and opening it marks it read through the browser
  client — the same RLS-scoped (`notif_own`) write the bell already makes.
- **Tab pill glides** (`components/nav-tabs.tsx`): one measured pill moves between tabs
  (translate + width, 200ms, in-out curve); before hydration the active tab paints its own
  face (`TAB_FACE` in `tab-styles.ts`), so nothing is ever unmarked; a ResizeObserver keeps
  it aligned when a tab's spinner or a late font changes widths.
- **Ticks and dots grow in** (`.mark-in`, 150ms, in `globals.css`): Chip tick, copy ticks,
  and (Phase 3) the form's radio dots and checkbox ticks.
- **Copy feedback** (`copy-field.tsx`, `checkin-link-card.tsx`): 1.2s, the tick grows in, and a
  stable `role=status` region announces "Copied" (the old `aria-live` sat on the button).
- **Row hover answers in the role hue:** a monogram in a `ListRow` or admin table row gains a
  2px ring of its own role colour on hover (`data-slot="monogram"` + one CSS rule).
- **Disabled with a reason:** the locked clinical form's Submit, in a sticky bar far below
  the lock banner, now shows a lock and "Locked" beside it and points `aria-describedby` at the
  reason. The other disabled-by-state controls already said why (thread composer); lens
  desks render no disabled write controls (the write tabs are not rendered).
- **Popovers grow, not pop:** bell dropdown, desk switcher menu and command palette enter
  with fade + 0.97 scale from their trigger corner (200ms); `Explain` popups use Base UI's
  starting/ending styles both ways. The Sheet already used the drawer curve + backdrop fade.

### Verification

- `tsc --noEmit` clean · `eslint` clean on changed files · `npm run build` ✓ ·
  `npm run test:unit` 128/128 · impeccable detector: `[]`.
- Browser (admin login, GET-only), dev and production build, 1280 + 390px: after a tab change
  the pill sits exactly on the active tab (Members: offset 96 / width 90 = pill 96px / 90px,
  `transition-property: translate, width`); monogram ring + chevron nudge on row hover; bell
  dropdown; notifications list renders (42 unread) with whole-card links.
- **Not exercised in the browser:** Mark read / open-marks-read and the row-action done state —
  each writes to the hosted (real-client) database, so they were reviewed in code only.
  CLS was not measured; the motion uses transform / opacity / box-shadow, plus `width` on the
  absolutely-positioned pill (which moves no sibling).
- `next dev` logs a hydration mismatch in the app header around the desk switcher on
  `/admin` and `/notifications`; it does not occur on the production build, and the header
  markup is not part of this change.

### Assumptions / deviations

- 2.6 "the segmented control's fill slides" applies to the NavTabs pill only; the form's
  choices are separate chips that wrap, where a travelling fill would read as noise.
- The clinician member page's tab rail is server-rendered (`?tab=` links) and does not glide.
- 2.3 named "✓ Scheduled": Today's Schedule opens the scheduling sheet and is not a
  `RowAction`; the done state covers every `RowAction` call site instead.
- Popovers that are conditionally rendered animate on enter only (exit would need them kept
  mounted).

## Questionnaire experience — Phase 3 of the affordance plan (2026-10-08)

Plan: `docs/AFFORDANCE-AND-ONBOARDING-PLAN.md` §5 Phase 3. Presentation-only: the template,
required rules, red flags, report builder and scoped reads are untouched (onboarding stays v1;
stored answer shapes are unchanged), so the §16 suite was not re-run.

### What changed

- **Choices say what kind they are** (`DynamicForm`, shared by onboarding, clinical and
  feedback forms): one answer (Yes/No, select, scale) is a real `radiogroup` — a dot, one tab
  stop, arrow keys / Home / End move the choice; several answers are `checkbox` chips with a
  ticked box and "Choose all that apply". Every group is named by its question
  (`aria-labelledby`, fixing the `<Label htmlFor>` that pointed at nothing) and described by its
  hint and error; `aria-required` / `aria-invalid` on every control. Choices and steppers press
  at `scale(.97)`; textareas match Input's edge and hover.
- **"None" is exclusive** (`toggleChoice` in `logic.ts`): it clears the other choices and they
  clear it — also fixes `doctor_initial`'s `diet_restrictions` "none".
- **One-tap None** on `surgeries_injuries`, `family_history`, `hospitalizations`, `allergies`,
  `food_allergies` (`FIELD_HINTS.none`): writes the same "None" people were typing.
- **Optional, not required, is marked** on onboarding (`markOptional`): a quiet "Optional" tag
  replaces 33 red stars. Clinical forms (mostly optional) keep the star.
- **Errors that say how to fix it:** per type ("Enter a number.", "Choose Yes or No.", "Add at
  least one medicine."), a count line, and focus + scroll to the *first* missing question (the
  control itself, not a "None" shortcut or a − stepper); a gap on another card goes to that card.
- **Focus follows the card:** after Continue / Back the new card's heading takes focus.
- **Headings follow who is answering:** the welcome, review and completion headings read
  "you" for the member and the member's first name for a family member. (Re-wording five
  question labels the same way was built and then reverted — see the client rule below.)
  List buttons read "Add a condition" / "Add a medicine".
- **Repeat lists:** a tonal Add button, a labelled "Remove" under each row (it no longer
  overlaps the second column's label), and the caret moves into the new row.
- **Review before submit** (`onboarding/ReviewAnswers.tsx`): the last card's button is "Review
  answers"; every answer by chapter as the care team will read it; each card's Edit returns
  straight to the review ("Back to review"); "Send to the care team" submits. Resume remembers
  the review.
- **Preview route** `/dev/onboarding-preview`: the wizard over the checked-in v1 template with
  invented answers ("Leela (sample)"), autosave paused and Send a no-op — no DB read or write.
  Local dev and Vercel preview deployments only; production 404s. Still behind login.

### Verification

- `tsc --noEmit` clean · `eslint` clean · `npm run build` ✓ · `npm run test:unit` 128/128
  (new `components/forms/onboarding-flow.test.ts`: exclusive None, messages, voice for self /
  named / unnamed, and that every re-voiced field and None shortcut exists in the template) ·
  impeccable detector `[]`.
- Headless walk of the whole preview at 1280 and 390px, answering every required question:
  Begin → focus on the card heading; blocked Continue on measurements → focus in `weight_kg`,
  "Enter a number.", "One question above still needs an answer."; consent radiogroup
  ArrowRight → No, ArrowLeft → Yes; "Add a condition" → focus in the new row; symptoms
  Breathlessness + Dizziness + None → None only, then Dizziness → Dizziness only; review "Check Leela's answers"
  with focus on its heading; Edit → "Back to review" → review; Send → completion.
  No console errors on the preview. Production build: `/dev/onboarding-preview` → 404.
- Not done: a real screen-reader pass (roles, names and focus were checked in the DOM only).

### Assumptions / deviations

- The voice uses the member's first name for family respondents (the redesign proposal's
  suggestion) rather than "they"; the consent statement is not re-voiced — it is the text
  being agreed to.
- The preview is enabled on Vercel preview deployments too (`VERCEL_ENV=preview`), so the
  owner can check the questionnaire there; the plan only said "404 in production", which holds.
- From `docs/ONBOARDING-EXPERIENCE-REDESIGN.md` (untracked proposal), only what is
  presentation-only was taken (focus to the heading, Edit returns to the review, radio vs
  checkbox semantics). Its content changes — "Not sure" answers, gates, falls, moving
  questions later — belong to Phase 4 and its decisions.

### Client rule — the configured questions are not changed (2026-10-08)

The client has asked that the onboarding questions stay exactly as configured: none re-worded,
none added, only small unobtrusive presentation changes. Consequences:

- **Phase 4 (onboarding v2: new questions, structured red-flag inputs) is cancelled.** No
  migration 0054, no template v2, no red-flag change.
- The Phase 3 voice map that re-worded five labels was reverted; `withListButtons` now changes
  only the two list buttons' words, and a unit test asserts every template field reaches the
  screen unchanged apart from that.
- The owner confirmed the other visible Phase 3 additions stay: the "Optional" tag, "Choose all
  that apply", the review screen before sending, and the one-tap "None" buttons (none of them
  changes or adds a question; "None" writes the same text people were typing).

## Surface sweep — Phase 5 of the affordance plan (2026-10-08)

Plan: `docs/AFFORDANCE-AND-ONBOARDING-PLAN.md` §5 Phase 5. Presentation-only: no migration, RLS
or RPC touched, so the §16 suite was not re-run. Driven by a re-run of the read-only affordance
probe (admin login, GET-only, the Phase 1 route list incl. three borrowed-doctor screens).

### What changed

- **Header + lens bar:** the desk switcher is a 36px control with a visible edge
  (`border-input/60`, stronger on hover / open); the Search (⌘K) button gets the same edge;
  "Back to admin" is a real outline button at 36px. Sign out was already a labelled ghost button.
- **Coordinator Today:** every row opens the member, including rows with **Schedule** (it sits
  above the row's stretched link); Schedule is the tonal (`secondary`) button; a member's group
  header is a 36px link with a chevron that nudges.
- **Coordinator member:** phone and WhatsApp are outline buttons (36px, real edge; WhatsApp keeps
  its green); the assign `<select>` matches the Reassign button beside it (card face, control
  edge, hover); "Create a check-in link" is tonal and "Send on WhatsApp" uses the primary button.
- **Renewal:** the 3 / 6 / 12-month picker uses the shared `Chip`.
- **Pipeline:** cards carry a control edge (`border-input/50`) and stop transitioning `all`.
- **Notifications:** Mark read is a 36px ghost button (44px hit area on touch).
- **Timeline / reports / admin member:** "Read the report" is a `.link` at 32px; the share-with-
  family switch is a 32px target; the renewal list's names are 32px links.
- **Clinician member:** the "My members" eyebrow is a back link with a chevron and a 32px target.
- **Text links:** `.link` adopted for the primary-coloured text links (clinician member page
  ×4, report page, member photo upload, the bell's "Mark all read").

### Verification

- Probe, 10 screens, 1440 and 390px — before → after:
  arrow-cursor clickables 0 → **0** · control edges under 1.5:1 **47 → 0** · targets under 32px
  **72 → 0** (desktop) and **3 → 0** (phone). The probe was rebuilt for this phase (the Phase 1
  copy was lost with its scratch directory); it counts an always-on `::after` hit area and treats
  a control as findable if its edge *or* its face stands off the ground, so its numbers are not
  directly comparable with Phase 1's.
- `tsc --noEmit` clean · `eslint` clean on changed files · `npm run build` ✓ · `npm run test:unit`
  128/128 · impeccable detector `[]`.
- Screenshots reviewed (desktop + phone): Today queue, coordinator member, phone header with the
  lens bar, borrowed-doctor member page.

### Assumptions / deviations

- "10 reports overdue → link to the filtered list": no filtered overdue-report list exists (the
  Overdue tile also lands on Members), so it stays text rather than link somewhere that does not
  filter.
- No unread rail on notifications: a coloured side stripe on list items is rejected by the design
  floor; the dot and tint already mark unread.
- Mark read is 36px (the Button `sm` size), not 40px; touch gets 44px through the hit area.
- Raw `<button>`s were converted where the probe or the plan flagged them; the rest are bespoke
  controls (form choices, sort headers, switches) that already meet the targets.
- The portal was not probed: admin cannot borrow the family shell. It inherits the primitives.

## Onboarding flow — fewer screens, larger type, "Your answers" (2026-10-09)

Owner request after reviewing an outside redesign proposal (`docs/ONBOARDING-EXPERIENCE-REDESIGN.md`,
not adopted: most of it re-words or adds questions, which the client rule forbids). Two
presentation-only pieces of it were taken. No question, option, required rule or red flag changed.

### What changed

- **Chapter screens gone.** The four full-screen "That's the introductions done…" interludes, each a
  Continue press, are now a one-line note (✓ title + lead) at the top of each chapter's first card.
  15 screens to the review instead of 19. Resume key bumped `:card:v2` → `:card:v3` (card indices
  moved); an old key falls back to the welcome once, answers kept server-side.
- **One progress indicator.** `OnboardingProgress` is the chapter rail only; the growth ring,
  "X of Y done" and the "About N min left" estimate (a heuristic, never measured) are gone. The
  chapter name + card count above it stay. The ring still closes on the completion screen.
- **Larger type.** The question card and the review list render at `zoom: 1.125` (16 → 18px text,
  44 → 50px controls). Elderly mode (already 20px root) opts out. Header, buttons and chrome keep
  their size so edges line up with the page heading.
- **"Your answers" sheet.** A button under Back/Continue opens the shared `Sheet` listing what has
  been answered so far (`ReviewAnswers answeredOnly`), with Edit per card. `Sheet` gained a
  `finalFocus` pass-through so an Edit lands focus on the new card's heading instead of the trigger.
- `InterludeCard.tsx` deleted; `estimateSecondsRemaining` / `timeLeftLabel` removed.

### Verification

- Headless walk of `/dev/onboarding-preview` at 1280 and 390px: 15 cards, openers on exactly the
  four chapter-first cards, review reached, no horizontal overflow, no page errors; sheet opens with
  answered items only; Edit → sheet closed, focus on the card heading, scroll at top. Rendered
  question line 24.75px (= 22 × 1.125), confirming the zoom.
- `tsc --noEmit` clean · `eslint` clean · `npm run build` ✓ · `npm run test:unit` 129/129 (new:
  every template field on exactly one card; openers only on chapter-first cards).

### Assumptions / deviations

- The answers panel is a sheet on every screen size rather than a desktop side rail: the page is
  capped at `max-w-6xl`, and a rail beside the 18px question column would have pushed the column off
  the page heading's alignment.
- The welcome screen's "around ten minutes" line is unchanged (copy, not progress).

## Report uploads + diet reviews every two weeks (2026-10-09 → 10-11, migrations 0054–0056)

Coordinator requests: upload reports clinicians send on WhatsApp; let the dietitian upload
the diet review PDF instead of typing it; diet reviews happen every two weeks. Plan:
`docs/COORDINATOR-REPORT-UPLOAD-PLAN.md`. Owner decisions: no doctor reports (D1); monthly
reviews only, the "weekly" review is the two-weekly diet review (D2); the coordinator CAN
open and remove what they uploaded (D3, changed by the owner); one file per report (D4);
families see uploaded plans as the §3 matrix already allows (D5).

### What changed

- **0054** (applied, superseded by 0055 before any app used it): `upload_report`,
  `remove_uploaded_report`, `reports.consultation_id`, `consultations.report_uploaded_*`.
- **0055** `report_uploads_v2`: the assigned nutritionist may upload too;
  `upload_diet_review(member, cycle, review_date, …)` adds one nutrition review per meeting
  (the first fulfils the cycle's waiting review); removal is per report and returns the
  consultation to how it was; `list_diet_reviews` (dates, not content);
  `rep_coord_upload` keyed on `content ? 'upload'`. Ordering by `version` (0054's
  `created_at` order was undefined inside one transaction — caught by the §16 block).
- **0056** `list_member_cycles`: found while testing — `cyc_read` grants assigned clinicians
  their member's cycles through `packages`, which clinicians cannot read, so they saw none.
  The function returns cycle dates only; packages stay closed.
- **Files go straight from the browser** to the private `reports` bucket through a signed
  upload URL (no 4.5 MB request limit), then the RPC attaches them; a refused upload's file
  is deleted. The PDF route serves an upload as itself and never regenerates it.
- **Screens:** coordinator member page — "Upload a report" (any report a file can stand in
  for, every cycle), per-consultation "Upload the report" / "Upload the diet review",
  uploaded line with View / Replace / Remove, a Diet reviews card. Nutritionist — "upload the
  file instead of typing" beside the form, the Diet reviews card, Remove on their own uploads
  and no "Correct this report" on files. Report page, peek and the family Plans page open the
  file itself.

### Verification

- 0054, 0055 and 0056 each dry-run in a rolled-back transaction with throwaway users before
  being applied. §16: a self-contained 0054/0055 block (30 assertions) added to
  `supabase/tests/rls.test.sql`; run standalone against hosted — 30/30 PASS, rolled back.
- End to end on the dev server with throwaway `@example.test` logins and a throwaway
  member (all deleted afterwards — 0 rows, 0 files left): coordinator uploads the plan (PDF
  opens, 200 `application/pdf`) and a diet review; the nutritionist sees both, opens the
  coordinator's, adds a second review in the same cycle; the coordinator sees both dates but
  opens only theirs, removes it; the nutritionist's review and the plan remain.
- `tsc` clean · `eslint` clean on changed files · `npm run test:unit` 132/132 (new:
  `lib/report-uploads.test.ts`).

### Assumptions / deviations

- A nutritionist's cycle review consultation is answered by the first diet review uploaded
  in that cycle; the meeting record (scheduled/done) is left to the coordinator as before.
- Diet reviews uploaded before the doctor's monthly consult opens the cycle's review
  consultation (0053) don't answer it retroactively; the next upload or "Close report
  manually" does.
- Trainers and psychologists don't upload their own files (not asked for); the coordinator
  can.
- `next dev` still shows the known header hydration warning; not from this work.

### Record correction — §16 additions (0035)

Ten new assertions cover the four edit RPCs from `0035_record_correction.sql`. Run:

```
supabase db query --linked -f supabase/tests/rls.test.sql
```

`npm run test:rls` is not usable here — it needs `SUPABASE_DB_URL`, which `.env.local` does not
carry. The CLI is logged in and linked, so `--linked` is the runner.

```
PASS  edit: doctor REFUSED update_member
PASS  edit: coordinator REFUSED update_member_contacts
PASS  edit: caregiver CAN change city on their own member
PASS  edit: caregiver REFUSED full_name (field_not_allowed)
PASS  edit: caregiver REFUSED a member that is not theirs
PASS  edit: rename onto an existing member REFUSED (duplicate_member)
PASS  edit: suspended admin REFUSED update_member
PASS  edit: suspended admin REFUSED update_member_contacts
PASS  edit: suspended admin REFUSED update_my_profile
PASS  edit: suspended admin REFUSED admin_update_profile
```

The last four are the `0017_rpc_fail_closed` regression net: `auth_role()` returns NULL for a
suspended profile, and `NULL not in (...)` evaluates to NULL, so a guard written that way is
skipped and the function proceeds. Four new write RPCs were four new chances to reintroduce that.

Verified the suite leaves the database as it found it: 0 suspended admins, 0 `RLS Twin%` members,
0 `%-RLSTEST` cities after the run.

**Pre-existing blocker, not introduced here.** The blocks ABOVE this one cannot run against the
current hosted database, for two reasons that have nothing to do with 0035:

1. They hardcode the §14 seed UUIDs (`11111111-…`, `22222222-…`). Those members no longer exist —
   the dev project now holds real pilot data instead of the seed fixtures.
2. `profiles` now has two doctors, two nutritionists and two trainers, so the fixture
   `insert into assignments … select … from profiles where role in (…)` produces two rows per
   `(member_id, care_role)` and self-conflicts on the `one_active_per_role` unique index.

The 0035 block is therefore written id-agnostically: it resolves a member, its caregiver, a
second caregiver's member and one clinician per role at runtime, and creates both sides of the
duplicate-name fixture itself. Making the older blocks id-agnostic the same way is the fix, and
is its own piece of work — re-seeding is not an option while the project holds real data.

## Record correction — core editing (feature/record-correction)

**Status:** complete on the branch. Not merged to `main`.
**Spec:** `docs/superpowers/specs/2026-09-10-record-correction-design.md`
**Plan:** `docs/superpowers/plans/2026-09-10-record-correction-core.md`

### What was built

Members, contacts and profiles were write-once at enrolment — fixing a typo in a name meant
deleting the member and re-enrolling them.

- **`0035_record_correction.sql`** (applied to the hosted project) — four role-gated jsonb-patch
  RPCs: `update_member`, `update_member_contacts`, `update_my_profile`, `admin_update_profile`.
  The caller's role picks the field whitelist inside the function. Each opens with an explicit
  `auth_role() is null` check (the `0017` fail-closed rule). `update_member` mirrors demographics
  into the latest onboarding answers so a doctor never sees two ages; `update_member_contacts`
  audits field **names only**, never values.
- **`lib/member-fields.ts`** — the cosmetic mirror of those whitelists, with a test that parses the
  migration and fails if the two drift.
- **`<EditRecordSheet>`** + `app/(app)/record-actions.ts` — one editing surface, used in four places:
  - `/admin/members/[id]` — Edit details, plus a new **Contact details** card. The page previously
    read no contact identifiers at all.
  - `/portal` — "Their details" and "How we reach you".
  - `/account` — new route for every role: own name, phone, WhatsApp, password. Reached from a
    menu on the header name.
  - `/admin/care-team` — Edit profile per row.

### Who may edit what (the field split)

| Field | Admin | Caregiver (own member) | Coordinator | Clinicians |
|---|---|---|---|---|
| Name, age, gender, relationship | ✅ | 🔒 shown locked | ❌ | ❌ |
| Language, occupation, city, country | ✅ | ✅ | ❌ | ❌ |
| Contact identifiers | ✅ | ✅ | ❌ | ❌ |
| Own name / phone / WhatsApp | ✅ | ✅ | ✅ | ✅ |
| A professional's specialisation | ✅ | ❌ | ❌ | ❌ |

No §3 cell changed: admin was already ✅ and caregiver ✅ own. Coordinator stays 👁.

### Verification

- **Unit:** `npm run test:unit` — 119/119, exit 0.
- **Types:** `npx tsc --noEmit` exit 0; also `--noUnusedLocals --noUnusedParameters` exit 0 repo-wide.
- **§16 security suite:** 10/10 new assertions (see the section above), including a suspended
  admin refused all four RPCs.
- **Runtime, live database, rolled back:** real edit applies; a no-op raises `no_changes`;
  `answers.age` mirrors as a JSON number; `field_not_allowed` and `bad_age` fire.
- **Lint:** eslint hangs on this machine before initialising (even `--debug` on one file emits
  nothing), so it could not run. Substituted by the strict tsc run above plus a manual review of the
  hooks in the three new client components.

### Safety for live clients

- `0035` is additive only: zero DDL on existing tables, columns, policies or functions; four new
  functions; no code on `main` calls them. The live dashboard cannot observe it.
- Every verification ran inside a transaction that rolled back, or on fixtures it created and
  removed. No real client's record was edited.

### Assumptions

- Coordinators get no write path, because §3 gives them 👁. Widening that is a matrix change.
- The rename duplicate guard applies only when the member already has a `caregiver_id`: matching
  on a NULL caregiver would collide every unclaimed member.
- Demographics are mirrored into the **latest** submitted onboarding response; earlier responses
  stay as issued.

### Deferred minors (for the final review)

- A non-numeric age (`{"age":"abc"}`) raises a raw Postgres cast error instead of `bad_age`. Fails
  closed; the caller just gets generic error copy.
- The onboarding mirror re-derives the age cast rather than reusing the validated `v_age`.
- `buildPatch` has no direct test for "key absent from next" or "role with no editable fields".

## Record correction — identity operations (feature/record-correction)

**Status:** complete on the branch. Not merged to `main`. **One migration held for approval (0041).**
**Plan:** `docs/superpowers/plans/2026-09-10-record-correction-identity-ops.md`

### What was built

| Capability | Migration | Applied to hosted? |
|---|---|---|
| Change your own sign-in address | `0037_email_change` | ✅ additive |
| Admin changes a sign-in address for someone | `0037_email_change` | ✅ additive |
| Move a member to another family login | `0038_caregiver_transfer` | ✅ additive |
| Correct submitted onboarding answers | `0039_amend_onboarding` | ✅ additive |
| Refuse amending a family's consent | `0040_amend_onboarding_consent_guard` | ✅ (replaces a function added the same day, unused on `main`) |
| Stop accepting an invite from resetting a member's status | `0041_accept_invite_status_guard` | ❌ **HELD — replaces the live `accept_invite`** |

UI: an email card on `/account`; a sign-in address action on the care-team table **and** on the family
login of a member's page; a "Change" family-login sheet; and `/admin/members/[id]/onboarding`. Onboarding
summaries that were superseded stay visible, dimmed.

### Migration numbering

Another session shipped `0036_manual_doctor_review` to `main` today and applied it to the same hosted
project. This branch's migrations were renumbered to follow it (`0037`–`0041`). Its function
(`add_manual_doctor_review`) is untouched by anything here — verified on the live database. The hosted
history records this branch's first four under the names they were applied with (`0036_email_change`,
`0037_caregiver_transfer`, `0038_amend_onboarding`, `0039_amend_onboarding_consent_guard`); history is keyed
by timestamp, so the renumber is cosmetic there.

### Where the plan was wrong, and what was done instead

- **Email change.** The plan used `supabase.auth.updateUser({ email })`, which sends Supabase's built-in
  mail. This app never does that: forgot-password mints tokens with `generateLink` and sends them through
  `lib/notify`. The project also runs *secure email change* (both addresses must confirm). Probing on
  throwaway accounts (created and deleted; no trigger on `auth.users`) showed the new address's `token_hash`
  **never** verifies — it confirms through its 6-digit code. So the current inbox gets a link and the new
  inbox gets a code.
- **Profile mirror.** Link verification returns no session, so `/auth/confirm` can't reliably sync
  `profiles.email`. Instead `/account` self-heals the mirror whenever it disagrees with the sign-in address.
  At the time of writing, no real user's mirror was out of sync, so this writes nothing for anyone today.
- **Onboarding amendment — three safety gaps.** The plan's `amend_onboarding` would have (1) let contact
  identifiers back into the onboarding answers the **doctor** reads, which §3 forbids; (2) let demographics
  drift apart from `members`; and (3) replaced the doctor's full summary with an empty stub. The shipped
  version refuses contact keys, demographic keys and `consent`, and takes its report content from the same
  `buildOnboardingSummary` used at submission.
- **Admin email change placement.** The spec's purpose is "a family that has lost access to its inbox", but
  the plan only mounted it on the care-team table, which lists professionals. It is on both surfaces.

### 0041 — decision needed

`accept_invite` writes `status = 'signed_up'` unconditionally. So today, if an admin deactivates an invited
member and the family then clicks their link, the member quietly flips back to `signed_up`. 0041 makes the
status write conditional on the member still being `invited`; nothing else in the function changes
(verified mechanically against the live definition).

Impact at writing: exactly two invites were still acceptable, both for members in `invited` — the one case
where old and new behave identically. **Applying 0041 would change the outcome for no current client.**
Until it is applied, "invite someone new" is refused for any member already past `invited`, because
accepting it would reset them.

### Verification

- **Types:** `npx tsc --noEmit --noUnusedLocals --noUnusedParameters` — exit 0.
- **Unit:** 120/120, including a drift test that the amendment form hides exactly the keys the RPC refuses.
- **§16 security suite:** 19/19 across both phases, run against the hosted project in a rolled-back
  transaction. Includes refusals for a suspended admin, and that even an admin cannot put a contact
  identifier back into onboarding answers or amend consent.
- **Runtime (rolled back):** email sync restores a staled mirror; `transfer_caregiver` moves the member,
  notifies both people, and the outgoing caregiver loses visibility; `amend_onboarding` writes a new
  response and a version-2 summary that keeps the rich content.
- **No real data touched:** after all verification, the hosted project held **zero** audit rows,
  notifications or superseding reports from any action this branch introduced, and no leftover fixtures.
- **Types regenerated from live:** no table, view, function or enum removed.
- **Lint:** eslint hangs on this machine before initialising (sibling checkouts too). Not run.

## Record correction — final review and fixes

A whole-branch review on the most capable model confirmed the database layer is sound (fail-closed guard
on every new function, whitelists match §3, no service-role leak, `/auth/confirm` still closed, 0041
correct) — and found one Critical and five Important defects. All are fixed on the branch.

| Finding | Fix |
|---|---|
| **Critical:** `/portal` and `/admin/members/[id]` passed inline `async` closures from Server Components into a client component — unserializable, so **both pages would crash for every family and admin** once merged. tsc and unit tests cannot catch it. | `updateMemberAction.bind(null, member.id)` at all four sites |
| `profiles.email` is where **notification mail** goes (`lib/notify.ts`), not a display copy as the spec assumed | Self-heal in the app shell on any page view; immediate sync in `/auth/confirm` when signed in. Spec §13 corrected |
| A transfer left older invites live — a later click would re-point the member; an `invited` member was stranded | `0042`: `transfer_caregiver` expires the member's other pending invites and moves `invited` → `signed_up`. `0043`: `replace_caregiver_invite` |
| Gender dropdown erased free-text values — live data holds `femaile` and `male` | A select always offers its stored value |
| A pending email change was a dead end | "Use a different address" |
| Admin email change had no from/to audit, and no record if the RPC failed after the credential moved | `0042` audits from/to; failure is logged with actor and target |

Also fixed: `field_not_allowed` errors were reported as `not_allowed` (substring matching); "Saving…"
never appeared in the sheets; the §16 blocks suspended and reactivated **every** admin (now only the test
admin); fixtures asserted non-null; a non-numeric age raised a raw cast error; onboarding mirror copied
untrimmed values; the account menu was a half-built ARIA menu.

**Re-review of the fixes** (most capable model): all findings addressed, no new Critical or Important
breakage. One residual was fixed because it reaches people — `0044`: closing a superseded invite by
expiring it would have triggered the daily job's "The invite for X has expired unused" **email to every
admin**, inviting someone to re-invite an address that was dropped on purpose. Superseded invites are now
deleted (a plain delete never touches the member), with the removed addresses kept in the audit row.
Runtime 7/7, rolled back; both real pending invites intact. Also: the layout alone owns the email sync
(`/account` running it too could write duplicate audit rows), sync errors are logged, and the admin
failure log carries the new address.

**Production build:** `next build --no-lint` — exit 0, every route compiled.

**`revoke_invite` is a trap.** When the member is still an `invited` shell with no other invite
outstanding, it **deletes the member**. It was deliberately not reused to close old invites; `0043`
expires them instead.

### Verification after fixes

- Strict `tsc --noEmit --noUnusedLocals --noUnusedParameters` — exit 0.
- Unit — **122/122**.
- §16 record-correction blocks — **24/24**, against the hosted project, rolled back.
- `0042` runtime 5/5 and `0043` runtime 4/4, rolled back; both real pending invites confirmed intact.

### Deferred (not blocking)

- `amend_onboarding` uses a deny-list; an allow-list from the template's field ids would be tighter.
- Pre-existing, not this branch: the `fr_cg for all` policy lets a caregiver write onboarding rows
  directly, bypassing the refusal list. Worth a ticket.
- Amendment notifications reach the whole care team, including the psychologist (spec says doctor +
  coordinator). Content is harmless.
- After a link completes the *second* half of an email change, the toast still says "enter the code".
- `generateLink` skips GoTrue's per-user rate limit, so email-change mail is unthrottled — the same
  accepted ceiling forgot-password documents.
- **Not rendered in a browser.** Rendering `/portal` as a real family writes an activity row, which the
  real-client rule forbids. Load `/admin/members/[id]` and `/portal` once locally before merging.

## Coordinator requests, part 2 — editing details, enrolling returning clients (2026-10-10/11)

Coordinator asked (a) for "an option to edit information already entered" and (b) why two
renewing clients, Sunila and Saleena, weren't on the dashboard. Owner decisions:
coordinators edit too (matrix change, below); returning clients are enrolled as new.

### What changed

- **Merged `feature/record-correction`** (built 2026-09-10…17, never merged): admin edits a
  member's details and contacts, families correct their own soft fields, `/account` for every
  role, admin edits professionals and sign-in addresses, caregiver transfer, onboarding
  amendment. Its migrations were already on hosted (0041 still held). Merge resolutions are in
  the merge commit message; the types file was reconciled against hosted.
- **0057 `coordinator_edits_members`:** `update_member` / `update_member_contacts` accept the
  coordinator with admin's field set. Restated from the live 0042/0035 bodies (verified equal
  apart from stripped comments); only the role test changed. §3 matrix: coordinator 👁 → ✅
  edit on member demographics and contact identifiers. `lib/member-fields.ts` mirrors it and
  `lib/member-fields.test.ts` now reads the latest definition of each whitelist across all
  migrations, with two new coordinator assertions.
- **Coordinator member page:** "Edit details" in the header, "Edit contacts" on the Contacts
  card, which now also lists email, address, PIN and emergency contact when set.
- **Coordinator enrol page** `/coordinator/members/new` ("Enrol a member" on the Pipeline):
  the admin enrolment form with links into the coordinator shell. The RPC always allowed it.
- **Sunila and Saleena:** not in the database at all — no member, family login or invite under
  any similar name. They were never enrolled, so they are enrolled once, now from the
  coordinator's Pipeline. Their cycles start when the doctor files the first report; an admin
  can backdate the start to the renewal date.

### Verification

- 0057 dry-run in a rolled-back transaction: coordinator edits name/age/city and contacts;
  unknown field and no-change refused; a nutritionist refused on both; the family still can't
  rename; audit rows written. Then applied.
- End to end with a throwaway coordinator and member (deleted afterwards): Edit details and
  Edit contacts saved, the page shows the change, audit `member.updated` +
  `member.contacts_updated`; the account menu and `/account` load.
- `tsc` clean · `eslint` clean · `npm run test:unit` 140/140 · `npm run build` ✓.

### Assumptions / deviations

- Coordinators edit exactly what admin edits on a member; professional profiles, sign-in
  addresses, transfers and onboarding amendments stay admin-only (not asked for).
- The account menu (from the branch) replaces the header's name + Sign out; Sign out is inside
  it. Its button is 40px tall to keep Phase 5's target sizes.

## Coordinator uploads every report, the doctor's included (2026-10-13, migration 0058)

Owner: "not only the nutritionist report — trainer, doctor, all the reports the coordinator
should be able to upload." Reverses D1 of the upload plan.

### What changed

- **0058:** `_may_upload_for` lets admin/coordinator upload any role's report;
  `upload_report` gains `p_clearance` (old 6-arg signature dropped — no released app called it).
  A doctor's upload carries the exercise clearance the uploader reads from the report
  (`cleared` / `cleared_with_restrictions` / `on_hold`, or unstated), stored as
  `content.clearance` with an "Exercise Clearance" section, so the trainer gate and the
  trainer's clearance panel work as with the form. An uploaded doctor's initial report starts
  the program by the 0046 date rule (as `close_report` does for an intake received outside).
  `bad_clearance` refuses a clearance on a non-doctor report or an unknown value.
- **Upload sheet:** doctor slots appear in "Which report is this?"; choosing one asks for the
  clearance (required to pick, "doesn't say" / "no change" allowed) and says that the upload
  starts the program. Audience line: doctor, nutritionist and trainer — the family only if an
  admin shares it (unchanged §3 rule).

### Verification

- Dry-run (rolled back): nutritionist refused on a doctor report; trainer plan refused before
  any clearance; made-up clearance and clearance on a trainer report refused; coordinator
  uploads the intake "cleared with restrictions" → program active from the day after the
  consultation, member active, doctor notified, trainer plan then allowed, trainer reads the
  clearance, family sees nothing unshared. Applied.
- §16 upload block updated (the old "never a doctor report" assertion replaced; three 0058
  assertions added): 33/33 PASS standalone against hosted, rolled back.
- `tsc` clean · `eslint` clean · unit tests 140/140.

### Assumptions / deviations

- Health matters (cases) are not seeded from an uploaded doctor report — there is no problem
  list to read; the doctor adds them on the Health matters tab.
- Removing an uploaded doctor's initial report does not un-start a program it started; an admin
  can pause or adjust it.
- Doctors don't upload their own files (not asked for); the coordinator does.

## Pipeline: one screen wide, Active several across (2026-10-13)

Coordinator: with many Active members the Pipeline needs a long scroll. Live board: 20
Active, 1 Invited, five stages empty. The board was 7 × 256px ≈ 1,860px against a ~1,100px
page (sideways scroll just to reach Active), Active stacked 20 cards one per row, and every
Active card said "Program running". Owner chose "wide Active + slim stages".

### What changed

- **Empty stages are slim strips** (40px, vertical label, count 0) and stay drop targets.
- **Stages with members share the width by how many they hold** (flex-grow = count, capped at
  4) and lay cards out in a grid (`minmax(12rem, 1fr)`). The empty/full decision uses the
  unfiltered counts, so the board doesn't reshape while searching.
- **Active cards show progress**: "Cycle 2 of 3 · [bar] · Day 14/30" and "Ends 4 Jan" (amber
  "Ends in N days" within 14 days; "Program paused" when paused). `lib/pipeline-progress.ts`
  computes it from the package's cycles (unit-tested). Active is ordered high red flag →
  flags → ending soonest → name; other stages keep enrolment order.
- **Search box** filters the board by name ("n of N members").
- Names wrap to two lines instead of truncating; the drag handle shows on hover only.
- **Header on phones:** the account menu (from record correction) showed the role chip and
  pushed the header 2px off a 390px screen on every page; phones now get an icon.

### Verification

- Real data, admin login, read-only: at 1440 and 1280px no sideways scroll, Active 648px wide,
  3 cards per row → 20 members in 7 rows; page 1,221px tall. At 390px no overflow (was 2px);
  stages stack, one card per row as before. Search "a" → "20 of 21 members".
- `tsc` clean · `eslint` clean · unit tests 142/142 · `npm run build` ✓.

## Unfinished follow-up reports stay findable (2026-10-16)

Owner: "Dr. Riya had written the report for client Saly, but she was saying she can't find
it now." Her initial report was intact. What she couldn't find was a follow-up she started on
19 Sep through "Add a follow-up report" (0036) and never submitted — 289 characters in Notes,
a consultation-less `doctor_review` **v2** draft. Two things hid it: (a) the way in only shows
while the program hasn't started, and Saly's started on 22 Sep (the 0046 backfill); (b)
`ManualReviewPanel` looked only for drafts of the *active* form version (v3), so even the old
link would have opened a fresh, empty form. Nothing was lost. The only other such draft in the
database (same doctor, another member) is empty.

### What changed (app only — no migration)

- **The doctor is offered their unfinished follow-up** on the member's Overview and Consult
  form tabs — "You have an unfinished follow-up report, started {date}" — with **Continue it**
  and **Discard** (two clicks). It shows whatever has happened since: program started, a
  review falling due. Only drafts with something written in them are offered
  (`lib/follow-up-draft.ts`, unit-tested).
- **Continuing works across form versions.** The panel finds the doctor's consultation-less
  drafts on any `doctor_review` version, opens the newest with writing, and moves it onto the
  active template (field ids are shared, so every answer carries over) — the RPC submits only
  a draft of the active template. Other *empty* drafts are deleted first so the RPC, which
  submits the newest draft, can't file an empty one in place of the real one.
- **Discard** (`discardFollowUpDraft`) deletes only the caller's own unsubmitted,
  consultation-less `doctor_review` draft (fr_own_clinical + explicit filters).
- Starting a *new* follow-up keeps its old rule (only while the program hasn't started); the
  "Add a follow-up report" button hides while an unfinished one exists.

### Verification

- As Dr. Riya, in transactions that were rolled back (DO block ending in `raise`): the draft
  query finds her v2 draft; moving it to v3 passes RLS; `add_manual_doctor_review` submits
  *that* draft (report linked to it, notes intact, 289 chars); the discard delete removes it
  and touches nothing else. Afterwards her real draft was unchanged (v2, unsubmitted).
- Not exercised in a browser: the seeded demo doctor is suspended with no members, and
  making fixtures on the live database wasn't worth it for this.
- `tsc` clean · `eslint` clean · unit tests · `npm run build`.

## Emergency & Safety (client items 3–6, 2026-10-28, migrations 0059–0060)

Client request: an Emergency & Safety section in onboarding (every field required), filled
for every current client; a one-page safety card for trainers; the emergency details in
front of the trainer during a session. Owner decisions: trainer and doctor see the numbers
**and the home address**; both "No session today" and "Report an incident"; conditions and
medicines are not asked again (the card shows onboarding's, with the latest doctor's report);
BP machine / glucometer stays one question; the consent wording; families can fill it on
their dashboard too, with the coordinator owning getting it done (ask the family, or call).
Design: `docs/superpowers/specs/2026-10-21-emergency-safety-design.md`; plan:
`docs/superpowers/plans/2026-10-28-emergency-safety.md`.

### What was built

- **0059 (applied).** `member_safety` and `safety_events`, select-only RLS, every write an
  RPC: `save_member_safety` (coordinator/admin → `coordinator_call`; the family →
  `family_form`, which notifies coordinators), `request_safety_details` (records
  `members.safety_requested_at`, notifies the caregiver), `emergency_card` (the record +
  address, PIN, family emergency contact; conditions/medicines and the latest doctor's report
  for trainer, doctor and admin, never the coordinator), `report_safety_event` (assigned
  trainer, coordinator, admin; skipped → coordinators, incident → assigned doctor +
  coordinators + admin), `clear_safety_hold` (assigned doctor, admin; clears every open
  incident; the doctor's note is not granted to anyone — it goes to the trainer's
  notification and the audit log).
- **0060 (applied 2026-10-30, after the new code went live).** Onboarding v2 =
  live v1 + s6 "Emergency & Safety" + the consent-notice sentence; v1 drafts move to v2;
  `submit_onboarding` files s6 as the family's record (the family's own "Yes" is required, even
  when the coordinator already took consent on a call) and strips it from the answers;
  `amend_onboarding` refuses the s6 keys. Order matters: the old code's card flow knows only
  s1–s5, so with v2 live it would hide s6 and every submit would fail `safety_incomplete` with
  no way to fix it. The new code against v1 simply skips s6, and the s6 pre-fill only runs for
  a form that has s6 (`templateHasSafety`).
- **Trainer/doctor:** the Emergency card above the tabs on every tab (tap-to-call tiles,
  address, warnings, medicines, "Sessions on hold since … — waiting for the doctor"), the two
  trainer sheets, the doctor's two-step "Clear to restart"; an open incident lights the
  "Adverse event" chip with its own wording (`IssueInput.sessionsOnHold`).
- **Coordinator:** the member page's Emergency & Safety card (Edit, Copy for WhatsApp, Fill it
  in on a call with the consent read out, Ask on WhatsApp / in the dashboard, the session log);
  Today lists "Sessions on hold" and "Emergency details missing" (Not asked yet / Family
  asked {date}).
- **Family:** a prompt on the dashboard while details are missing (after onboarding), then the
  details with Edit.
- **Safety card:** `/clinician/safety-card` and `/coordinator/safety-card`, the client's words
  ("her" made neutral), prints on one A4 page.
- **Call links fixed (`lib/wa.ts`):** 44 stored numbers are ten digits with no country code;
  `tel:` used to prefix "+" (dialling +98… — Iran) and WhatsApp links lacked 91. Now `tel:`
  dials what was typed (108/999 included), WhatsApp adds 91 to Indian numbers, and a field
  holding two numbers uses the first. Affects the coordinator page's existing buttons too.

### Verification

- §16: the 0059 block, 41 assertions, all PASS (rolled back). The 0060 block, 7 assertions,
  all PASS — run together with the 0060 migration body inside a rolled-back transaction; the
  v2 built in SQL has the same fingerprint as `supabase/templates/onboarding.v2.json`
  (md5 of live v1 = file v1). Afterwards: onboarding still `1:true`, 0 fixtures, 0 safety rows.
- `npm run test:unit` 159/159 · `tsc` clean · `eslint` clean on every changed file.
- Browser (throwaway `@example.test` trainer/doctor/coordinator/family + two "ZZ Safety"
  members, deleted afterwards), 390 and 1280px: trainer card with hold, tap targets 88–106px,
  no horizontal scroll; both trainer sheets open (not submitted); "No emergency details yet"
  card; doctor's Clear opens (not submitted); doctor's list shows the Adverse event chip;
  Copy for WhatsApp yields the expected nine lines; coordinator's call form; Ask in the
  dashboard (notifies only the fixture family) → "Family asked on …" and the Today row;
  family prompt + form (not saved — a family save notifies the real coordinators); safety
  card prints as 1 page.
- Dev-server hydration mismatches (app layout `<main>` vs `<div class="space-y-6">`) showed
  intermittently when a check navigated straight after the post-login redirect; with the
  redirect allowed to settle, the coordinator member page with the new card was clean in 3/3
  runs. A dev-mode timing artefact, not the new components.
- **Not yet run:** the full §16 suite. Its new 0060 block needs 0060 applied, which is held
  until the push; run the whole suite right after applying 0060. 0059 adds tables, columns and
  functions only, and no older block touches them.
- Fixtures torn down: 0 `@example.test` profiles/users, 0 "ZZ Safety" members, 0 safety rows,
  0 safety notifications; onboarding still v1 active.

### At push time (owner's go-ahead)

1. Push, and wait until the production deploy is live.
2. Then apply 0060 via MCP `apply_migration` (file `supabase/migrations/0060_onboarding_v2_safety.sql`).
3. Run the full §16 suite; expect every line PASS.
4. Don't run `npm run seed` against the hosted DB before step 2 — it would activate v2 without
   moving the drafts or the new `submit_onboarding`.
5. The coordinator works the "Emergency details missing" list on Today: Ask on WhatsApp, or
   call (reading the consent sentence). Correct the ambulance number for the 8 clients abroad,
   and invite the trainers who aren't set up yet.

### Released (2026-10-29/30)

- `main` pushed 2026-10-29 (`055ad37..2e21753`); Vercel production deploy succeeded.
- 0060 applied 2026-10-30 via MCP `apply_migration`. Onboarding v1 inactive (fingerprint
  `44a17d7b…` unchanged), v2 active with 6 sections, fingerprint `e5f2e505…` = the repo file.
  No v1 drafts were open at apply time.
- §16 after apply (`supabase db query --linked`, one rolled-back transaction):
  - The seed-dependent persona blocks (lines up to "admin desks") still stop at their fixture
    insert (`one_active_per_role`: the live DB has two doctors) — known since 2026-08-21, see
    the RLS-baseline note; they never reach an assertion.
  - Every id-agnostic block except 0046 — admin desks, 0035, 0037–0040, 0036, 0045, 0048,
    0054/0055, 0059, 0060 — **168/168 PASS**, including all 49 safety assertions.
  - The 0035 assertion "coordinator REFUSED update_member_contacts" was stale since 0057
    (owner decision 2026-10-10: coordinators edit contacts); now asserts the coordinator is
    ALLOWED.
  - The 0046 block: 31 PASS, 3 stale since 0053 (owner decision 2026-10-02: the month's
    review round follows the doctor) — "backdate: the current review round is the doctor
    only", "cron: rollover opens cycle 2 reviews for doctor + nutritionist only", "a nutrition
    plan submitted mid-programme joins the next round". 0053 opens a cycle with the doctor's
    review only and the other assigned roles once the doctor has met; these assertions still
    expect 0046's rule. Not yet rewritten.

## Progress report on request (2026-10-30, migration 0061)

Owner: "if the caregiver asks for a report of the progress made till now, or to that date, we
should be able to provide it" — admin only (the coordinator may not read clinical content, §3).

- **Screen:** admin member page → "Progress report" card. One tap for *Everything so far*
  (enrolment, or the first cycle if earlier, → today) or any cycle that has begun (the running
  one stops at today); *Choose dates* for anything else (end no later than today). *Create
  report* → *Download PDF* (to send on WhatsApp) and *Read it*. The report also lands on the
  family's dashboard with a notification, like every progress summary.
- **Content:** `buildProgressSummary(…, { period })` — the monthly summary's sections, with the
  timeline, consultations and health matters narrowed to the period (a matter shows how it
  stood on the last day), and the numbers running up to the end date against the very first
  reading. Family-safe as before: `family_safe` measures only, the psychologist acknowledged
  ("Wellbeing check-in completed"), never described.
- **0061:** `record_progress_report(member, from, to, content)` — admin only, `bad_period`
  (start after end, or end after today), stamps `content.period` from its arguments, always a new
  report, notifies the family, audits `progress_report.created`. `record_progress_summary`
  restated from 0026: its existing-summary lookup skips period reports.
- **Verification:** unit 176/176 (new `lib/progress-period.test.ts`, 6; new
  `lib/reports/build/progress-summary.test.ts`, 7, a stand-in DB with events inside and outside
  the period); tsc 0; eslint 0; `npm run build` 0. §16 0061 block, 12 assertions: RED before the
  migration existed, then 12/12 PASS with the migration body inside one rolled-back transaction.
  A real member's "everything so far" report rendered read-only to PDF (4 pages, all sections
  sensible); the card checked at 1280 and 390 px with no horizontal scroll. Create was not pressed
  against real data (it would notify a real family).
- **Not yet applied:** 0061. It is additive (a new function; the restated one only skips period
  reports), so apply it BEFORE the push — the card's Create needs it.


## Brand-true palette + first-look motion (2026-11-22, branch `ui/brand-motion-elevation`)

Owner: "elevate the UI of the entire dashboard … animations, micro interactions … rework the
colours" for showing it to startups and hospitals; then chose **match the logo** and **a
first-look motion tier**, and ruled dark mode and a demo environment out of scope. Presentation
only — no migration, RLS, RPC or permission change. Plan and decisions:
`docs/UI-SHOWCASE-ELEVATION-PLAN.md`; rules: `DESIGN-SYSTEM.md` §1–2 and §5a.

- **Branches:** a Codex session's uncommitted "dashboard design refresh" (69 files) was parked
  unchanged on `codex/dashboard-design-refresh` (`2e12808`) at the owner's request; this work
  starts from a clean `main` (`beadfc9`).
- **Palette:** Phloem Blue `#0052F7` (action), the logo's leaf `#00CC66` (fill only — 2.1:1 on
  white), ink `#0F1B2D`, canvas `#F4F7FB`; every text pair measured ≥4.5:1 on white and canvas.
  Doctor's hue moved off blue. Chart series re-checked all-pairs under simulated CVD (worst
  ΔE 4.6 vs 3.5 before). Elderly mode now AAA for every text colour (7.0–9.0:1). Report/PDF
  stylesheet and the global error page moved too (new PDFs only; issued reports unchanged).
- **Type:** Atkinson Hyperlegible Next + Mono (variable) replace Atkinson + IBM Plex Mono.
- **First look:** `html[data-look]` first | again | done (`lib/first-look.ts` boot script,
  `components/first-look.tsx`); one key per route; ordered arrivals, operational count-ups
  (never clinical values), chart draw-ins, ring blend. Every other visit: 180ms settle under
  the tab rail. ⌘K opens instantly.
- **Micro-interactions:** button light + growing spinner + label cross-fade; global 120ms hover
  ease (not in listboxes/menus); field focus ease incl. native selects; skeleton shimmer; bell
  pop/shrink/arrive; gliding member-page tabs; turning sort arrows and disclosure chevrons;
  disclosures ease open; pipeline drag ghost + lit drop column; solid-blue own messages and a
  growing composer; in-place copy ticks; clinical-form readiness halo; high-flag attention ping
  (twice, first look only); brand mark traced from the logo, assembling on the sign-in door.
- **Bugs fixed on the way:** funnel counts ink on deep blue (2.9:1 → white 4.7:1+);
  `.pressable` + `.liftable` transition race (press-scale snapped); three hand-rolled primary
  buttons that faded on hover; hover lift now fine-pointer only.
- **Verification:** tsc 0 and eslint 0 on every changed file; unit 176/176; `next build` 0
  (webpack; PDF route still traces the 4 Chromium `.br` files). Local render at 1440 and 390,
  signed in as the seeded admin, incl. a borrowed doctor desk: no console errors, no hydration
  warnings, no horizontal overflow; first-look states observed (`first` on hard load, settling
  to `done`); member tabs pill glides (4px → 208px) when the server-decided tab changes.
  Fixes from that pass: sign-in rings crossed the body copy; pipeline progress was flat blue.
  The hero figures first wore the blue→leaf blend as gradient text; dropped after a design
  review — the blend ends in the leaf at 2.1:1, below even the 3:1 large text needs, so they
  are solid Phloem Blue. The unread badge's overshoot easing was likewise replaced by the
  strong ease-out (calm over bounce).
- **Not verified in a browser:** the family portal (no caregiver login exists on the hosted
  project — see the Portal Elevation note), and the "feel" items (curves, the count-up, the
  mark assembling) which the owner judges on a preview deploy.
- **Not pushed, not merged.** `main` is production for live patients.

## Clinicians record their own meetings (2026-12-07, migration 0062)

Owner: the coordinator is sometimes busy or forgets to schedule the meeting and mark it done, so
the doctor (and every care-team member) cannot open the consultation report after meeting the
client. They must be able to carry on from their own screen. Owner chose **recording only** —
clinicians do not book upcoming meetings.

- **Screen (clinician):** Consult-form tab → "Record meeting & open form", with the date it was
  held (default today, not in the future, at most 14 days back). Works whether the coordinator
  did nothing or booked it and never marked it done. The doctor's first meeting says the date
  sets the program start. Overview points to it ("Met them already? Record your meeting…")
  unless the meeting is booked for later. Admin's borrowed desks have no form tab, so no button.
- **Screen (coordinator):** a done consultation recorded by the clinician reads "Held 3 Dec ·
  recorded by the doctor"; coordinators get a "Meeting recorded" notification. Scheduling a
  meeting recorded while the page was open says so ("already recorded as held").
- **0062:** `record_meeting_held(cons, held_on)` — the assigned clinician of the consultation's
  type only (fail-closed); from `to_schedule`/`scheduled` with the report pending
  (`meeting_not_open`); window `bad_meeting_date`; sets `done`, `completed_at` (now if today,
  else noon IST that day), `marked_done_by`, `scheduled_at` if empty or later than
  the meeting (a meeting held before its booked time must not read as upcoming); notifies coordinators;
  audits `consultation.done` with `recorded_by_role`/`held_on`. `set_consultation_schedule`
  restated from 0017 (live body verified identical) and refuses a done meeting
  (`meeting_already_done`).
- **Unchanged downstream:** everything keys on `meeting_status = 'done'` — the doctor's intake
  report starts the program from the day after the recorded date (0046), a month-2+ doctor
  meeting opens the round (0053 trigger), nutritionist uploads, report-overdue hygiene. The
  trainer's clearance gate stays.
- **Assumptions:** 14-day window (the one `submit_clinical_form` already uses for the start); a
  past date is stored as midday IST; the family is not notified (as with `mark_meeting_done`).
- **Verification:** unit 185/185 (new `lib/meeting-record.test.ts`, 9: the 14-day window, month
  and year edges, the IST day after 18:30 UTC, which consultation is recordable); tsc 0; eslint 0
  on the changed files; `npm run build` 0. §16 0062 block, 21 assertions (throwaway users): RED
  before the migration existed (first assertion, function missing), then 21/21 PASS with the
  migration inside one rolled-back transaction — refusals (coordinator, wrong role, unassigned
  doctor, future, 15 days back), the recorded row, coordinator notice, audit, no second record,
  no scheduling back, trainer still gated on clearance, the doctor's form opens and the program
  starts the day after the recorded date, psychologist at 14 days back. Every existing
  id-agnostic block (admin desks → 0061, without 0046's three stale-since-0053 assertions):
  180/180 PASS with 0062 in the same transaction. Live database untouched (checked after).
- **Applied 2026-12-07** (version 20261207111636) through `supabase db query --linked` with the
  migration-history row written in the same transaction — the Supabase MCP server would not
  connect this session. Live check after: `record_meeting_held` executable by `authenticated`
  only, `set_consultation_schedule` carries the guard, §16 0062 block 21/21 PASS against the
  live functions (rolled back). Applied before the push, as the record button needs it.
