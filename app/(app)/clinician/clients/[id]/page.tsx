import { cache, Suspense } from "react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { CalendarCheck, CheckCircle2, ChevronLeft, Eye, FileCheck2, FilePlus2, Lock, Pencil, ShieldAlert } from "lucide-react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { CardSkeleton } from "@/components/ui/skeleton";
import { EmergencyCard } from "@/components/safety/emergency-card";
import { Who5Card } from "@/components/charts/who5-card";
import { Monogram, toneForRole } from "@/components/monogram";
import { PageHeader } from "@/components/page-header";
import { RedFlagBanner } from "@/components/red-flag-banner";
import { cn } from "@/lib/utils";
import { createClient } from "@/lib/supabase/server";
import { getSessionProfile } from "@/lib/auth";
import { getLens, viewRoleFor } from "@/lib/lens";
import type { Database, Json } from "@/lib/supabase/database.types";
import { formatDateIST, formatDateTimeIST } from "@/lib/datetime";
import { hasAnswers, pickFollowUpDraft, type FollowUpDraft } from "@/lib/follow-up-draft";
import { hasHighFlag, parseRedFlags } from "@/lib/red-flags";
import { humanize } from "@/lib/reports/build/helpers";
import { CLEARED, resolveClearance } from "@/lib/clearance";
import { ClinicalForm } from "@/components/forms/ClinicalForm";
import { FollowUpDraftNotice } from "@/components/forms/follow-up-draft-notice";
import { FeedbackForm } from "@/components/forms/FeedbackForm";
import { DocumentList, type DocumentRow } from "@/components/documents/document-list";
import { currentConsult } from "@/lib/current-consult";
import { recordableConsult } from "@/lib/meeting-record";
import { RecordMeetingForm } from "@/components/clinician/record-meeting-form";
import { MeasureTrends } from "@/components/charts/measure-trends";
import { CasePanel } from "@/components/cases/case-panel";
import { MemberTimeline } from "@/components/member-timeline";
import { CompileProgressButton } from "@/components/reports/compile-progress-button";
import { ReportPeek } from "@/components/reports/report-peek";
import { ThreadPanel } from "@/components/threads/thread-panel";
import { IssueChips } from "@/components/issue-chips";
import { computeIssues, type Issue } from "@/lib/issues";
import type { FormValues } from "@/components/forms/types";
import { parseFormTemplate } from "@/components/forms/schema";
import { NavTabs } from "@/components/nav-tabs";
import { Callout } from "@/components/ui/callout";
import { UploadReportSheet } from "@/components/coordinator/upload-report-sheet";
import { DietReviewsCard } from "@/components/reports/diet-reviews-card";
import { RemoveUploadButton } from "@/components/reports/remove-upload-button";
import { reviewTargets, slotTargets, type ReviewCycle } from "@/lib/report-uploads";

type CareRole = Database["public"]["Enums"]["care_role"];

const TABS: Record<CareRole, [string, string][]> = {
  doctor: [
    ["overview", "Overview"],
    ["onboarding", "Onboarding"],
    ["trends", "Trends"],
    ["cases", "Health matters"],
    ["timeline", "Timeline"],
    ["messages", "Messages"],
    ["form", "Consult form"],
    ["reports", "Reports"],
  ],
  nutritionist: [
    ["overview", "Overview"],
    ["onboarding", "Onboarding (diet)"],
    ["directives", "Doctor's directives"],
    ["trends", "Trends"],
    ["cases", "Health matters"],
    ["messages", "Messages"],
    ["form", "Consult form"],
    ["feedback", "Monthly feedback"],
    ["reports", "Reports"],
  ],
  trainer: [
    ["overview", "Overview"],
    ["onboarding", "Onboarding (activity)"],
    ["clearance", "Doctor's clearance"],
    ["trends", "Trends"],
    ["cases", "Health matters"],
    ["messages", "Messages"],
    ["form", "Consult form"],
    ["feedback", "Monthly feedback"],
    ["reports", "Reports"],
  ],
  psychologist: [
    ["context", "Context"],
    ["trends", "Wellbeing trend"],
    ["messages", "Messages"],
    ["form", "Check-in"],
    ["reports", "Wellbeing reports"],
  ],
};

// 0045 — the report types a clinician authors from a consult form, and can
// therefore correct. _amendable_types() in the database is the same list and the
// real gate; this one only decides whether to draw the link.
const AMENDABLE_TYPES = new Set<Database["public"]["Enums"]["report_type"]>([
  "doctor_initial",
  "doctor_review",
  "nutrition_plan",
  "nutrition_review",
  "training_plan",
  "training_review",
  "wellbeing",
]);

function templateKey(role: CareRole, isInitial: boolean): string {
  if (role === "psychologist") return "psych_checkin";
  return `${role}_${isInitial ? "initial" : "review"}`;
}

export default async function ClinicianClientPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ tab?: string; tl?: string; followup?: string }>;
}) {
  const { id } = await params;
  const { tab, tl, followup } = await searchParams;
  const supabase = await createClient();

  const session = await getSessionProfile();
  if (!session) notFound();

  // An admin lands here by borrowing a care-team desk (lib/lens.ts); everyone
  // else is simply themselves. `role` from here down is the desk's role, so the
  // whole page — every .eq("type", role), every panel — follows the lens without
  // knowing it exists.
  const lens = await getLens();
  const isAdminView = session.role === "admin";
  if (isAdminView && !lens) notFound();
  const role = viewRoleFor(session.role, lens) as CareRole;
  if (!(role in TABS)) notFound();

  // RLS mem_clinician: visible only if assigned to this member.
  const { data: member } = await supabase
    .from("members")
    .select("id, full_name, age, city, gender, status, red_flags")
    .eq("id", id)
    .maybeSingle();
  if (!member) notFound();

  // A borrowed desk is read-only. The consult form and monthly feedback are the
  // two surfaces the database refuses an admin (submit_clinical_form and
  // submit_feedback both require the assigned clinician), and FormPanel would
  // additionally INSERT a draft response on render — a clinical row authored by
  // someone who never held the consultation. So those tabs are simply not there.
  const tabs = isAdminView ? TABS[role].filter(([k]) => k !== "form" && k !== "feedback") : TABS[role];
  const activeTab = tabs.some(([k]) => k === tab) ? tab! : tabs[0][0];
  const flags = parseRedFlags(member.red_flags);

  return (
    <section className="mx-auto max-w-3xl space-y-6">
      <PageHeader
        crumbs={[{ label: "My members", href: "/clinician/clients" }, { label: member.full_name }]}
        title={member.full_name}
        className="sr-only"
      />

      {/* V3/M3 — the identity band. A clinician arriving here needs to know WHO,
          how old, where in the programme, and whether anything is flagged, before
          they read a single tab. That used to be a 24px title and a grey line. */}
      <Card variant="hero" className="hero-glow">
        <CardContent className="flex flex-wrap items-center gap-x-6 gap-y-4">
          <Monogram name={member.full_name} size="xl" tone={toneForRole(role)} ring />
          <div className="min-w-0 flex-1">
            <p className="eyebrow">
              <Link
                href="/clinician/clients"
                className="-my-2 inline-flex items-center gap-0.5 py-2 hover:text-foreground hover:underline"
              >
                <ChevronLeft className="size-3.5" aria-hidden />
                My members
              </Link>
            </p>
            <h1 className="font-display text-3xl font-semibold tracking-tight text-balance">
              {member.full_name}
            </h1>
            <p className="text-[15px] text-muted-foreground">
              {[member.age ? `${member.age} yrs` : null, member.gender, member.city]
                .filter(Boolean)
                .join(" · ")}
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            {hasHighFlag(flags) ? (
              <span
                className="inline-flex items-center gap-1.5 rounded-full bg-danger-tint px-3 py-1.5 text-sm font-semibold text-danger"
                title="High red flag on file"
              >
                <ShieldAlert className="size-4" aria-hidden /> Flagged
              </span>
            ) : flags.length > 0 ? (
              <span className="inline-flex items-center gap-1.5 rounded-full bg-warning-tint px-3 py-1.5 text-sm font-medium text-warning">
                <ShieldAlert className="size-4" aria-hidden /> {flags.length} red flag
                {flags.length === 1 ? "" : "s"}
              </span>
            ) : null}
          </div>
        </CardContent>
      </Card>

      {/* Emergency & Safety (0059): the trainer and doctor see who to call on every
          tab, so nobody searches for a number mid-session. */}
      {role === "trainer" || role === "doctor" ? (
        <Suspense fallback={<CardSkeleton />}>
          <EmergencyCard memberId={id} role={role} readOnly={isAdminView} />
        </Suspense>
      ) : null}

      {/* Phones: the tabs wrap onto rows. As one sideways rail, Consult form and
          Reports — a doctor's two main destinations — started off-screen. */}
      {/* The shared rail: one raised pill that GLIDES to the chosen section (the
          server decides which is current — these tabs live in the query string). */}
      <NavTabs
        items={tabs.map(([key, label]) => ({ href: `/clinician/clients/${id}?tab=${key}`, label }))}
        current={`/clinician/clients/${id}?tab=${activeTab}`}
        label="Member sections"
        className="mx-0 overflow-visible px-0 sm:-mx-6 sm:overflow-x-auto sm:px-6"
        trackClassName="w-auto flex-wrap rounded-2xl sm:w-max sm:flex-nowrap sm:rounded-full"
        itemClassName="max-sm:px-3 max-sm:py-2"
      />

      {/* Panel-level streaming (T2.2): the header + tab rail paint immediately;
          the active panel's queries stream in behind a skeleton. Exactly one panel
          is non-null per request, so one Suspense boundary is active. */}
      {/* A new section fades in (keyed, so it replays per tab): the rail moved,
          and the panel below answers it. Opacity only — tabs are switched often. */}
      <div key={activeTab} className="tab-in">
      <Suspense key={activeTab} fallback={<CardSkeleton />}>
        {activeTab === "overview" || activeTab === "context" ? (
          <OverviewPanel
            role={role}
            flags={flags}
            member={member}
            supabase={supabase}
            memberId={id}
            userId={session.user.id}
            readOnly={isAdminView}
          />
        ) : null}
        {activeTab === "onboarding" ? <ScopedOnboardingPanel supabase={supabase} memberId={id} /> : null}
        {activeTab === "directives" ? <DirectivesPanel supabase={supabase} memberId={id} /> : null}
        {activeTab === "clearance" ? <ClearancePanel supabase={supabase} memberId={id} /> : null}
        {activeTab === "form" ? (
          <div className="space-y-4">
            <FormPanel
              supabase={supabase}
              role={role}
              memberId={id}
              memberName={member.full_name.split(" ")[0]}
              userId={session.user.id}
              followup={followup === "1"}
              programRunning={member.status === "active" || member.status === "renewal_due"}
              // 0055: the nutritionist may upload their own reports as files. A
              // borrowed admin desk stays read-only.
              canUpload={role === "nutritionist" && !isAdminView}
            />
            {role === "nutritionist" && !isAdminView ? (
              <DietReviewsPanel
                supabase={supabase}
                memberId={id}
                memberName={member.full_name.split(" ")[0]}
                viewer={{ id: session.user.id, role: session.role }}
              />
            ) : null}
          </div>
        ) : null}
        {activeTab === "trends" ? (
          <MeasureTrends
            memberId={id}
            title={role === "psychologist" ? "Wellbeing trend" : "Trends"}
            description={
              role === "psychologist"
                ? "Your check-in scales over time. Confidential to you and the admin."
                : "Every measurement recorded for this member, with the direction of travel. Whether a change is good is per-measure — a faster timed up-and-go is an improvement, a slower one is not."
            }
          />
        ) : null}
        {activeTab === "cases" ? (
          <CasePanel
            memberId={id}
            canEdit={role === "doctor"}
            description={
              role === "doctor"
                ? "Each problem you list at intake becomes a tracked matter with its own history. Reviews append to the open ones automatically."
                : "Long-running health matters the doctor is tracking."
            }
          />
        ) : null}
        {activeTab === "timeline" ? (
          <MemberTimeline
            memberId={id}
            filter={tl}
            basePath={`/clinician/clients/${id}?tab=timeline`}
            limit={60}
          />
        ) : null}
        {activeTab === "messages" ? (
          <ThreadPanel
            memberId={id}
            memberFirstName={member.full_name.split(" ")[0]}
            compose={role === "psychologist" ? "none" : "care_team"}
            description={
              role === "psychologist"
                ? "Your confidential channel with the admin. Care-team and family conversations are not visible here."
                : "Questions from the family, and internal notes with the rest of the care team."
            }
          />
        ) : null}
        {activeTab === "feedback" ? (
          <FeedbackPanel supabase={supabase} role={role} memberId={id} userId={session.user.id} />
        ) : null}
        {activeTab === "reports" ? (
          <div className="space-y-4">
            {/* §3: WHO-5 renders only where psych responses are readable (psychologist/admin). */}
            {role === "psychologist" ? <Who5Card memberId={id} /> : null}
            <ReportsPanel
              supabase={supabase}
              memberId={id}
              canCompile={role === "doctor"}
              userId={session.user.id}
              canAmend={!isAdminView}
            />
            {role === "doctor" ? <DocumentsPanel supabase={supabase} memberId={id} /> : null}
          </div>
        ) : null}
      </Suspense>
      </div>
    </section>
  );
}

type SB = Awaited<ReturnType<typeof createClient>>;

async function OverviewPanel({
  role,
  flags,
  member,
  supabase,
  memberId,
  userId,
  readOnly,
}: {
  role: CareRole;
  flags: ReturnType<typeof parseRedFlags>;
  member: { status: string };
  supabase: SB;
  memberId: string;
  userId: string;
  /** True when an admin is borrowing this desk — no write CTAs. */
  readOnly: boolean;
}) {
  // Psychologist "context" = the minimal scoped RPC; others show the red-flag callout.
  const context = role === "psychologist" ? await scoped(supabase, memberId) : null;

  // What needs this clinician right now — makes Overview a launchpad, not a label.
  const { data: ownConsults } = await supabase
    .from("consultations")
    .select("meeting_status, report_status, scheduled_at, completed_at, created_at")
    .eq("member_id", memberId)
    .eq("type", role);
  const formDue = (ownConsults ?? []).some((c) => c.meeting_status === "done" && c.report_status === "pending");
  // 0062: a meeting the clinician can record themselves — unless it is booked for later.
  const toRecord = formDue || readOnly ? undefined : recordableConsult(ownConsults ?? []);
  const recordNow = toRecord && !(toRecord.scheduled_at && new Date(toRecord.scheduled_at).getTime() > Date.now());
  const draft = role === "doctor" && !readOnly ? writtenDraft(await followUpDrafts(supabase, memberId, userId)) : null;
  const nextOwn = (ownConsults ?? [])
    .filter((c) => c.meeting_status === "scheduled" && c.scheduled_at)
    .sort((a, b) => (a.scheduled_at! < b.scheduled_at! ? -1 : 1))[0];

  // W5 — the same computed issues the doctor's list row showed, so the two
  // surfaces never disagree about what is outstanding. Only the doctor sees this:
  // the other roles' work is already expressed by the form-due banner below.
  let issues: Issue[] = [];
  if (role === "doctor") {
    const [{ data: clearanceReports }, { data: declining }, { data: unread }, { count: openIncidents }] =
      await Promise.all([
        supabase
          .from("reports")
          .select("content")
          .eq("member_id", memberId)
          .in("type", ["doctor_initial", "doctor_review"])
          .order("created_at", { ascending: false }),
        supabase.rpc("my_declining_measures"),
        supabase.rpc("my_unread_threads"),
        supabase
          .from("safety_events")
          .select("id", { count: "exact", head: true })
          .eq("member_id", memberId)
          .eq("kind", "incident")
          .is("cleared_at", null),
      ]);

    const overdue = (ownConsults ?? [])
      .filter((c) => c.meeting_status === "done" && c.report_status === "pending" && c.completed_at)
      .map((c) => (Date.now() - new Date(c.completed_at!).getTime()) / 3_600_000);

    issues = computeIssues({
      flags,
      clearance: resolveClearance((clearanceReports ?? []) as { content: unknown }[]),
      adverseEvent: false,
      sessionsOnHold: (openIncidents ?? 0) > 0,
      reportOverdueHours: overdue.length > 0 ? Math.max(...overdue) : null,
      decliningMeasures: ((declining ?? []) as { member_id: string; label: string }[])
        .filter((d) => d.member_id === memberId)
        .map((d) => d.label),
      daysUntilProgrammeEnds: null,
      unreadMessages: ((unread ?? []) as { member_id: string; unread: number }[])
        .filter((t) => t.member_id === memberId)
        .reduce((n, t) => n + Number(t.unread), 0),
    });
  }

  return (
    <div className="space-y-4">
      {role !== "psychologist" ? <RedFlagBanner flags={flags} /> : null}
      {issues.length > 0 ? (
        <div className="rounded-xl border bg-card p-4 shadow-card">
          <p className="eyebrow mb-2">Needs your attention</p>
          <IssueChips issues={issues} showDetail />
        </div>
      ) : null}
      {formDue && !readOnly ? (
        <Callout
          icon={FileCheck2}
          action={{ href: `/clinician/clients/${memberId}?tab=form`, label: "Open the form" }}
        >
          Your consultation form is due.
        </Callout>
      ) : formDue ? (
        <Callout icon={FileCheck2}>Their consultation form is due.</Callout>
      ) : recordNow ? (
        <Callout
          icon={CalendarCheck}
          action={{ href: `/clinician/clients/${memberId}?tab=form`, label: "Record the meeting" }}
        >
          Met them already? Record your meeting to open the form.
        </Callout>
      ) : null}
      {draft ? (
        <FollowUpDraftNotice memberId={memberId} responseId={draft.id} started={formatDateIST(draft.created_at)} />
      ) : null}
      <Card>
        <CardHeader>
          <CardTitle>{role === "psychologist" ? "Minimal context" : "Overview"}</CardTitle>
        </CardHeader>
        <CardContent className="space-y-2">
          <dl className="grid gap-1 text-sm sm:grid-cols-[minmax(140px,32%)_1fr]">
            <dt className="text-muted-foreground">Status</dt>
            <dd>{humanize(member.status)}</dd>
            <dt className="text-muted-foreground">Your next consult</dt>
            <dd>{nextOwn ? formatDateTimeIST(nextOwn.scheduled_at) : "Nothing scheduled"}</dd>
          </dl>
          {context ? <ScopedList data={context} /> : null}
        </CardContent>
      </Card>
    </div>
  );
}

async function scoped(supabase: SB, memberId: string): Promise<Record<string, unknown> | null> {
  const { data } = await supabase.rpc("get_onboarding_scoped", { m: memberId });
  return data && typeof data === "object" && !Array.isArray(data) ? (data as Record<string, unknown>) : null;
}

async function ScopedOnboardingPanel({ supabase, memberId }: { supabase: SB; memberId: string }) {
  const data = await scoped(supabase, memberId);
  return (
    <Card>
      <CardHeader>
        <CardTitle>Onboarding answers</CardTitle>
      </CardHeader>
      <CardContent>
        {data ? (
          <ScopedList data={data} />
        ) : (
          <p className="text-sm text-muted-foreground">No onboarding answers available.</p>
        )}
      </CardContent>
    </Card>
  );
}

function ScopedList({ data }: { data: Record<string, unknown> }) {
  const entries = Object.entries(data).filter(([, v]) => v != null);
  if (entries.length === 0) return <p className="text-sm text-muted-foreground">No answers.</p>;
  return (
    <dl className="grid gap-2 sm:grid-cols-[minmax(140px,32%)_1fr]">
      {entries.map(([k, v]) => (
        <div key={k} className="contents">
          <dt className="text-sm font-medium capitalize text-muted-foreground">{k.replace(/_/g, " ")}</dt>
          <dd className="text-sm">{renderScopedValue(v)}</dd>
        </div>
      ))}
    </dl>
  );
}

function renderScopedValue(v: unknown): React.ReactNode {
  if (Array.isArray(v)) {
    return v
      .map((item) =>
        item && typeof item === "object"
          ? Object.values(item as Record<string, unknown>).filter(Boolean).join(" — ")
          : String(item),
      )
      .filter(Boolean)
      .join("; ") || "—";
  }
  // A grid answer ("How often do they eat…") is label → answer. Joining only the
  // values printed "Few times a week, Few times a week, …" with no food named.
  if (v && typeof v === "object") {
    const pairs = Object.entries(v as Record<string, unknown>).filter(([, x]) => x != null && x !== "");
    if (pairs.length === 0) return "—";
    return (
      <ul className="space-y-0.5">
        {pairs.map(([label, answer]) => (
          <li key={label}>
            <span className="text-muted-foreground">{label}:</span> {String(answer)}
          </li>
        ))}
      </ul>
    );
  }
  return v === "" || v == null ? "—" : String(v);
}

// The recent doctor reports (newest first). The clearance value is resolved by
// resolveClearance() — the TS mirror of the 0015 gate — so an unchanged review
// (no clearance key) carries the prior clearance forward. limit(6) covers a few
// review cycles while staying bounded. React.cache() memoizes per memberId so
// the panels share one fetch per render (and future co-rendered panels too).
const doctorReports = cache(async (memberId: string) => {
  const supabase = await createClient();
  const { data } = await supabase
    .from("reports")
    .select("id, type, content, created_at")
    .eq("member_id", memberId)
    .in("type", ["doctor_initial", "doctor_review"])
    .order("created_at", { ascending: false })
    .limit(6);
  return data ?? [];
});

function sectionsOf(content: Json | null | undefined): { heading: string; kind: string; data: unknown }[] {
  const c = content as { sections?: { heading: string; kind: string; data: unknown }[] } | null;
  return Array.isArray(c?.sections) ? c!.sections : [];
}

async function DirectivesPanel({ memberId }: { supabase: SB; memberId: string }) {
  const report = (await doctorReports(memberId))[0] ?? null;
  const wanted = new Set(["Nutrition Directives", "Exercise Clearance", "Team Flags & Notes"]);
  const sections = sectionsOf(report?.content).filter((s) => wanted.has(s.heading));
  return (
    <Card>
      <CardHeader>
        <CardTitle>Doctor&apos;s directives</CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        {!report ? (
          <p className="text-sm text-muted-foreground">No doctor report yet.</p>
        ) : (
          <>
            {sections.map((s, i) => (
              <ReadonlySection key={i} section={s} />
            ))}
            <ReportPeek reportId={report.id} className="link text-sm">
              Read the full doctor report →
            </ReportPeek>
          </>
        )}
      </CardContent>
    </Card>
  );
}

async function ClearancePanel({ memberId }: { supabase: SB; memberId: string }) {
  const reports = await doctorReports(memberId);
  const report = reports[0] ?? null;
  // Clearance VALUE via the resolver (last non-empty wins); the section markup
  // still renders from the newest report row.
  const clearance = resolveClearance(reports);
  const clearanceSection = sectionsOf(report?.content).find((s) => s.heading === "Exercise Clearance");
  // Three distinct states (C4): full clearance is the only green; restrictions
  // are cautionary and render Honey with the restriction list front and centre.
  const state =
    clearance === "cleared" ? "cleared" : clearance === "cleared_with_restrictions" ? "restricted" : "hold";
  return (
    <Card>
      <CardHeader>
        <CardTitle>Doctor&apos;s clearance</CardTitle>
      </CardHeader>
      <CardContent className="space-y-3">
        {!report ? (
          <p className="text-sm text-muted-foreground">
            No doctor report yet — training cannot begin until the doctor clears this member.
          </p>
        ) : (
          <>
            <div
              className={cn(
                "flex items-start gap-3 rounded-xl border p-4",
                state === "cleared" && "border-success/40 bg-success-tint",
                state === "restricted" && "border-warning/50 bg-warning-tint",
                state === "hold" && "border-danger/40 bg-danger-tint",
              )}
            >
              {state === "cleared" ? (
                <CheckCircle2 className="mt-0.5 size-5 shrink-0 text-success" aria-hidden />
              ) : state === "restricted" ? (
                <ShieldAlert className="mt-0.5 size-5 shrink-0 text-warning" aria-hidden />
              ) : (
                <Lock className="mt-0.5 size-5 shrink-0 text-danger" aria-hidden />
              )}
              <div className="min-w-0">
                <p className="font-semibold">
                  {state === "cleared"
                    ? "Cleared for exercise"
                    : state === "restricted"
                      ? "Cleared with restrictions — read before every session"
                      : "On hold — no training yet"}
                </p>
                {state === "restricted" ? (
                  <p className="text-sm">
                    The doctor&apos;s limits below are binding. Stay inside them until the next review.
                  </p>
                ) : null}
              </div>
            </div>
            {clearanceSection ? <ReadonlySection section={clearanceSection} /> : null}
          </>
        )}
      </CardContent>
    </Card>
  );
}

function ReadonlySection({ section }: { section: { heading: string; kind: string; data: unknown } }) {
  return (
    <div>
      <p className="mb-1 text-sm font-semibold">{section.heading}</p>
      {section.kind === "text" ? (
        <p className="whitespace-pre-line text-sm">{String(section.data)}</p>
      ) : section.kind === "kv" && section.data && typeof section.data === "object" ? (
        <dl className="grid gap-1 sm:grid-cols-[minmax(140px,32%)_1fr]">
          {Object.entries(section.data as Record<string, unknown>).map(([k, v]) => (
            <div key={k} className="contents">
              <dt className="text-sm text-muted-foreground">{k}</dt>
              <dd className="text-sm">{String(v)}</dd>
            </div>
          ))}
        </dl>
      ) : section.kind === "callout" && section.data && typeof section.data === "object" ? (
        <ul className="list-disc pl-5 text-sm">
          {((section.data as { items?: string[] }).items ?? []).map((it, i) => (
            <li key={i}>{it}</li>
          ))}
        </ul>
      ) : null}
    </div>
  );
}

async function ReportsPanel({
  supabase,
  memberId,
  canCompile,
  userId,
  canAmend,
}: {
  supabase: SB;
  memberId: string;
  /** only the doctor compiles the progress summary on demand (the RPC agrees) */
  canCompile: boolean;
  userId: string;
  /** false on a borrowed admin desk — those are read-only (amend_clinical_report agrees) */
  canAmend: boolean;
}) {
  // P-5 read receipts: fetch family (caregiver/member) opens of the reports THIS
  // clinician authored, so each row can say whether the plan was actually read.
  const [{ data: reports }, { data: receipts }] = await Promise.all([
    supabase
      .from("reports")
      .select("id, type, created_at, created_by, version, supersedes, pdf_path")
      .eq("member_id", memberId)
      .order("created_at", { ascending: false }),
    supabase.rpc("get_report_view_receipts", { p_member: memberId }),
  ]);

  // 0045 — a correction supersedes rather than replaces, so both rows are here.
  // Only the live one is listed: two rows reading "Doctor's Review Report" with
  // nothing to tell them apart is worse than no history at all, and the version
  // that was corrected stays one click away on the report page itself.
  const replaced = new Set((reports ?? []).map((r) => r.supersedes).filter((v): v is string => !!v));
  const list = (reports ?? []).filter((r) => !replaced.has(r.id));

  // The active cycle is what a fresh summary would cover; null means "all time",
  // which is the right scope before the first cycle starts.
  const { data: activeCycle } = await supabase
    .from("cycles")
    .select("id, packages!inner(member_id)")
    .eq("packages.member_id", memberId)
    .eq("status", "active")
    .maybeSingle();
  const cycleId = activeCycle?.id ?? null;
  const hasSummary = list.some((r) => r.type === "progress_summary");
  const receiptByReport = new Map<string, { last_viewed_at: string; viewer_name: string }>();
  for (const v of receipts ?? []) {
    receiptByReport.set(v.report_id, { last_viewed_at: v.last_viewed_at, viewer_name: v.viewer_name });
  }
  return (
    <Card>
      <CardHeader className="flex-row items-center justify-between gap-3">
        <CardTitle>Reports</CardTitle>
        {canCompile ? (
          <CompileProgressButton memberId={memberId} cycleId={cycleId} exists={hasSummary} />
        ) : null}
      </CardHeader>
      <CardContent>
        {list.length === 0 ? (
          <p className="text-sm text-muted-foreground">No reports visible to you yet.</p>
        ) : (
          <ul className="divide-y">
            {list.map((r) => {
              const receipt = receiptByReport.get(r.id);
              // Their own work, and a type written from a consult form — a
              // performance or progress report is compiled, not authored, so
              // there are no answers behind it to correct.
              // An uploaded file has no answers behind it either (0054); its uploader
              // can take it back instead.
              const uploaded = isUpload(r.pdf_path);
              const amendable =
                canAmend && r.created_by === userId && AMENDABLE_TYPES.has(r.type) && !uploaded;
              return (
                <li key={r.id} className="py-2">
                  <ReportPeek
                    reportId={r.id}
                    className="flex min-h-10 w-full items-center justify-between hover:underline"
                  >
                    <span className="text-sm font-medium">
                      {humanize(r.type)}
                      {r.version > 1 ? (
                        <span className="ml-1.5 font-normal text-muted-foreground">· corrected</span>
                      ) : null}
                    </span>
                    <span className="text-xs text-muted-foreground">{formatDateTimeIST(r.created_at)}</span>
                  </ReportPeek>
                  <div className="mt-0.5 flex flex-wrap items-center gap-x-3 gap-y-1">
                    {receipt ? (
                      <p className="inline-flex items-center gap-1.5 text-xs text-success">
                        <Eye className="size-3.5" aria-hidden />
                        Opened by {receipt.viewer_name.split(" ")[0]} · {formatDateTimeIST(receipt.last_viewed_at)}
                      </p>
                    ) : null}
                    {amendable ? (
                      <Link
                        href={`/clinician/clients/${memberId}/reports/${r.id}/edit`}
                        className="link inline-flex items-center gap-1 text-xs"
                      >
                        <Pencil className="size-3.5" aria-hidden /> Correct this report
                      </Link>
                    ) : null}
                    {uploaded ? <span className="text-xs text-muted-foreground">Uploaded file</span> : null}
                    {uploaded && canAmend && r.created_by === userId ? (
                      <RemoveUploadButton memberId={memberId} reportId={r.id} />
                    ) : null}
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </CardContent>
    </Card>
  );
}

// Documents the family uploaded (§ member documents, migration 0014). Rendered only
// for the doctor — RLS grants document reads to the assigned doctor + admin only.
async function DocumentsPanel({ supabase, memberId }: { supabase: SB; memberId: string }) {
  const { data: docs } = await supabase
    .from("member_documents")
    .select("id, category, file_name, storage_path, size_bytes, created_at, mime_type")
    .eq("member_id", memberId)
    .order("created_at", { ascending: false });
  return (
    <Card>
      <CardHeader>
        <CardTitle>Documents from the family</CardTitle>
      </CardHeader>
      <CardContent>
        <DocumentList
          documents={(docs ?? []) as DocumentRow[]}
          emptyHint="The family hasn't uploaded any documents yet."
        />
      </CardContent>
    </Card>
  );
}

async function FormPanel({
  supabase,
  role,
  memberId,
  memberName,
  userId,
  followup,
  programRunning,
  canUpload,
}: {
  supabase: SB;
  role: CareRole;
  memberId: string;
  memberName: string;
  userId: string;
  /** 0055: offer "upload the PDF instead" next to the form */
  canUpload: boolean;
  /** the doctor asked to file a follow-up review by hand (?followup=1) */
  followup: boolean;
  /** 0046: a running program has its own monthly doctor review consultation */
  programRunning: boolean;
}) {
  // The submittable consultation for this role: meeting done + report pending.
  const [{ data: consults }, drafts] = await Promise.all([
    supabase
      .from("consultations")
      .select("id, cycle_id, meeting_status, report_status, scheduled_at, created_at")
      .eq("member_id", memberId)
      .eq("type", role),
    role === "doctor" ? followUpDrafts(supabase, memberId, userId) : Promise.resolve([]),
  ]);
  const submittable = (consults ?? []).find(
    (c) => c.meeting_status === "done" && c.report_status === "pending",
  );

  // A due consultation always wins; the manual path is for when nothing is due.
  // Any doctor report means the intake exists (a review cannot precede it) — the
  // RPC re-checks that and the assignment regardless.
  const canFollowUp =
    role === "doctor" && !submittable && !programRunning && (await doctorReports(memberId)).length > 0;
  // A follow-up the doctor already started stays theirs to finish (or discard)
  // whatever has happened since — the program starting, a review falling due.
  const draft = writtenDraft(drafts);
  if (followup && (canFollowUp || draft)) {
    return <ManualReviewPanel supabase={supabase} memberId={memberId} drafts={drafts} userId={userId} />;
  }
  const draftNotice = draft ? (
    <FollowUpDraftNotice memberId={memberId} responseId={draft.id} started={formatDateIST(draft.created_at)} />
  ) : null;

  if (!submittable) {
    const latest = currentConsult(consults ?? []);
    // 0062: a meeting not yet marked held is the clinician's to record — no waiting on
    // the coordinator to schedule it or mark it done.
    const recordable = recordableConsult(consults ?? []);
    const submitted = latest?.report_status === "submitted";
    // Post-submit is a doorway, not a dead end (C4): link to the report it made.
    const lastOwnReport = submitted
      ? (
          await supabase
            .from("reports")
            .select("id, type, created_at, pdf_path")
            .eq("member_id", memberId)
            .eq("created_by", userId)
            .order("created_at", { ascending: false })
            .limit(1)
            .maybeSingle()
        ).data
      : null;
    const message = !latest
      ? "No consultation yet — the coordinator will schedule one."
      : submitted
        ? "Your report for this consultation is in."
        : latest.report_status === "closed"
          ? "The coordinator closed this report — it reached the family another way, or isn't needed."
          : // Only a cancelled consultation is left here: an unheld one is recordable above.
            "Nothing is due right now.";
    return (
      <div className="space-y-4">
        {draftNotice}
        <Card>
          <CardContent className="flex flex-col items-center gap-3 py-8 text-center">
            {submitted ? <CheckCircle2 className="size-6 text-success" aria-hidden /> : null}
            {recordable ? (
              <RecordMeetingForm
                memberId={memberId}
                consultationId={recordable.id}
                today={todayIST()}
                scheduledLabel={
                  recordable.meeting_status === "scheduled" && recordable.scheduled_at
                    ? formatDateTimeIST(recordable.scheduled_at)
                    : null
                }
                note={
                  role === "doctor" && recordable.cycle_id === null && !programRunning
                    ? "Your first meeting sets the start: the program begins the day after this date."
                    : undefined
                }
              />
            ) : (
              <p className="text-sm text-muted-foreground">{message}</p>
            )}
            {lastOwnReport ? (
              <ReportPeek
                reportId={lastOwnReport.id}
                className="inline-flex min-h-10 items-center rounded-full border bg-card px-4 text-sm font-medium hover:border-primary/40 hover:bg-secondary/40"
              >
                View {humanize(lastOwnReport.type).toLowerCase()} →
              </ReportPeek>
            ) : null}
            {/* Newest-first, so a corrected report is never the one found here —
                its correction is. Always safe to offer. */}
            {lastOwnReport && AMENDABLE_TYPES.has(lastOwnReport.type) && !isUpload(lastOwnReport.pdf_path) ? (
              <Link
                href={`/clinician/clients/${memberId}/reports/${lastOwnReport.id}/edit`}
                className="link inline-flex items-center gap-1.5 text-sm"
              >
                <Pencil className="size-3.5" aria-hidden /> Something wrong? Correct it
              </Link>
            ) : null}
            {canFollowUp && !draft ? (
              <div className="mt-3 flex flex-col items-center gap-2 border-t pt-5">
                <p className="max-w-sm text-sm text-muted-foreground">
                  Held a follow-up consultation that has no review scheduled here? Record it as a report.
                </p>
                <Link
                  href={`/clinician/clients/${memberId}?tab=form&followup=1`}
                  className="pressable inline-flex min-h-10 items-center gap-2 rounded-full bg-primary px-4 text-sm font-medium text-primary-foreground shadow-primary hover:bg-primary-hover"
                >
                  <FilePlus2 className="size-4" aria-hidden />
                  Add a follow-up report
                </Link>
              </div>
            ) : null}
          </CardContent>
        </Card>
      </div>
    );
  }

  const isInitial = submittable.cycle_id === null;
  const key = templateKey(role, isInitial);
  const { data: template } = await supabase
    .from("form_templates")
    .select("id, schema")
    .eq("key", key)
    .eq("active", true)
    .order("version", { ascending: false })
    .limit(1)
    .maybeSingle();
  if (!template) {
    return <Card><CardContent className="py-8 text-sm text-muted-foreground">Form template missing.</CardContent></Card>;
  }
  let schema = parseFormTemplate(template.schema);
  // 0046: a doctor review with no performance report on file (no nutrition or
  // training feedback has ever come in) has nothing to respond to.
  if (role === "doctor" && !isInitial) {
    const { count } = await supabase
      .from("reports")
      .select("id", { count: "exact", head: true })
      .eq("member_id", memberId)
      .eq("type", "performance");
    if (!count) schema = withOptional(schema, "performance_response");
  }
  const hints = await lastSubmissionHints(supabase, schema, memberId, userId);

  // Ensure a draft (fr_own_clinical: respondent_id = self).
  const { data: existing } = await supabase
    .from("form_responses")
    .select("id, answers")
    .eq("consultation_id", submittable.id)
    .eq("respondent_id", userId)
    .is("submitted_at", null)
    .order("created_at", { ascending: false })
    .limit(1)
    .maybeSingle();

  let responseId = existing?.id ?? null;
  let initialAnswers: FormValues = (existing?.answers as unknown as FormValues | null) ?? {};
  if (!responseId) {
    const { data: created } = await supabase
      .from("form_responses")
      .insert({
        member_id: memberId,
        template_id: template.id,
        consultation_id: submittable.id,
        respondent_id: userId,
        answers: {} as unknown as Json,
      })
      .select("id")
      .single();
    if (!created) {
      return <Card><CardContent className="py-8 text-sm text-muted-foreground">Could not open the form.</CardContent></Card>;
    }
    responseId = created.id;
    initialAnswers = {};
  }

  // Trainer clearance gate (UI half — the RPC enforces it regardless).
  let locked = false;
  let lockedReason: string | undefined;
  if (role === "trainer") {
    const clearance = resolveClearance(await doctorReports(memberId));
    if (!(clearance !== null && CLEARED.has(clearance))) {
      locked = true;
      lockedReason =
        "Awaiting the doctor's clearance. This form unlocks once a doctor report clears the member for exercise (cleared or cleared with restrictions).";
    }
  }

  // 0055: the nutritionist can upload the PDF they wrote instead of typing it. A
  // cycle review is a diet review for that cycle; the first consultation is the plan.
  let uploadInstead: React.ReactNode = null;
  if (canUpload) {
    const targets = isInitial
      ? slotTargets(
          [{ ...submittable, type: role, report_closed_reason: null, report_uploaded_by: null,
             report_uploaded_at: null, completed_at: null }],
          new Map(),
          ["nutritionist"],
        )
      : reviewTargets(await memberCycles(supabase, memberId), new Map(), todayIST()).filter(
          (t) => t.id === submittable.cycle_id,
        );
    if (targets.length > 0) {
      uploadInstead = (
        <Callout tone="info" className="flex flex-wrap items-center justify-between gap-3">
          <span className="text-sm">
            Wrote it as a PDF or on paper? Upload the file instead of typing it.
          </span>
          <UploadReportSheet
            memberId={memberId}
            memberName={memberName}
            targets={targets}
            preselect={targets[0].id}
            triggerLabel={isInitial ? "Upload the plan" : "Upload the diet review"}
            selfLine=""
          />
        </Callout>
      );
    }
  }

  return (
    <div className="space-y-4">
      {draftNotice}
      {uploadInstead}
      <ClinicalForm
        template={schema}
        memberId={memberId}
        consultationId={submittable.id}
        responseId={responseId}
        initialAnswers={initialAnswers}
        hints={hints}
        locked={locked}
        lockedReason={lockedReason}
      />
    </div>
  );
}

/** The doctor's unfinished follow-up reports for this member, newest first — on any
 * version of the doctor_review form, since a draft can outlive its version. */
async function followUpDrafts(supabase: SB, memberId: string, userId: string): Promise<FollowUpDraft[]> {
  const { data: templates } = await supabase.from("form_templates").select("id").eq("key", "doctor_review");
  if (!templates?.length) return [];
  const { data } = await supabase
    .from("form_responses")
    .select("id, template_id, answers, created_at")
    .eq("member_id", memberId)
    .eq("respondent_id", userId)
    .in("template_id", templates.map((t) => t.id))
    .is("consultation_id", null)
    .is("submitted_at", null)
    .order("created_at", { ascending: false });
  return data ?? [];
}

/** The one worth offering back: the newest with something written in it. */
function writtenDraft(drafts: FollowUpDraft[]) {
  return drafts.find((d) => hasAnswers(d.answers)) ?? null;
}

/** 0055: the member's cycles, for the diet-review choices. Through 0056's function:
 * a clinician's cycles policy runs via packages, which clinicians cannot read. */
async function memberCycles(supabase: SB, memberId: string): Promise<ReviewCycle[]> {
  const { data } = await supabase.rpc("list_member_cycles", { p_member: memberId });
  return data ?? [];
}

function todayIST() {
  return new Date().toLocaleDateString("en-CA", { timeZone: "Asia/Kolkata" });
}

/** An uploaded report: its file lives in the member's uploads folder (0054). */
function isUpload(pdfPath: string | null | undefined) {
  return !!pdfPath && pdfPath.includes("/uploads/");
}

async function DietReviewsPanel({
  supabase,
  memberId,
  memberName,
  viewer,
}: {
  supabase: SB;
  memberId: string;
  memberName: string;
  viewer: { id: string; role: string };
}) {
  const [cycles, { data: reviews }] = await Promise.all([
    memberCycles(supabase, memberId),
    supabase.rpc("list_diet_reviews", { p_member: memberId }),
  ]);
  return (
    <DietReviewsCard
      memberId={memberId}
      memberName={memberName}
      cycles={cycles}
      reviews={reviews ?? []}
      viewer={viewer}
    />
  );
}

// 0036 — the doctor's follow-up review, filed without a review consultation (the
// member's programme never started, so no cycle opened one). Same form and editor
// as a cycle review; the draft simply has no consultation_id, and
// add_manual_doctor_review submits it.
async function ManualReviewPanel({
  supabase,
  memberId,
  userId,
  drafts,
}: {
  supabase: SB;
  memberId: string;
  userId: string;
  /** the doctor's follow-up drafts for this member, newest first (followUpDrafts) */
  drafts: FollowUpDraft[];
}) {
  const { data: template } = await supabase
    .from("form_templates")
    .select("id, schema")
    .eq("key", "doctor_review")
    .eq("active", true)
    .order("version", { ascending: false })
    .limit(1)
    .maybeSingle();
  if (!template) {
    return <Card><CardContent className="py-8 text-sm text-muted-foreground">Form template missing.</CardContent></Card>;
  }
  // There is no performance report outside a programme cycle, so there is nothing
  // a response to it could be required for.
  const schema = withOptional(parseFormTemplate(template.schema), "performance_response");
  const hints = await lastSubmissionHints(supabase, schema, memberId, userId);

  const { open: existing, discard } = pickFollowUpDraft(drafts);
  if (discard.length > 0) await supabase.from("form_responses").delete().in("id", discard);
  // A draft begun on an earlier version of the form moves onto the current one —
  // the RPC submits only a draft of the active template. Answers are keyed by field
  // id, which the versions share, so what the doctor wrote carries over.
  if (existing && existing.template_id !== template.id) {
    const { error } = await supabase.from("form_responses").update({ template_id: template.id }).eq("id", existing.id);
    if (error) {
      return <Card><CardContent className="py-8 text-sm text-muted-foreground">Could not open your unfinished report.</CardContent></Card>;
    }
  }
  const continuing = existing !== null && hasAnswers(existing.answers);

  let responseId = existing?.id ?? null;
  if (!responseId) {
    const { data: created } = await supabase
      .from("form_responses")
      .insert({ member_id: memberId, template_id: template.id, respondent_id: userId, answers: {} as unknown as Json })
      .select("id")
      .single();
    if (!created) {
      return <Card><CardContent className="py-8 text-sm text-muted-foreground">Could not open the form.</CardContent></Card>;
    }
    responseId = created.id;
  }

  return (
    <div className="space-y-4">
      <Card>
        <CardHeader>
          <CardTitle>Follow-up report</CardTitle>
          <CardDescription>
            {continuing
              ? `You started this on ${formatDateIST(existing?.created_at)} and haven't submitted it yet. `
              : "For a follow-up consultation you held that has no review scheduled here. "}
            It becomes a doctor&apos;s review report, like one from a monthly review.{" "}
            <Link href={`/clinician/clients/${memberId}?tab=form`} className="link">
              Cancel
            </Link>
          </CardDescription>
        </CardHeader>
      </Card>
      <ClinicalForm
        template={schema}
        memberId={memberId}
        consultationId={null}
        responseId={responseId}
        initialAnswers={(existing?.answers as unknown as FormValues | null) ?? {}}
        hints={hints}
      />
    </div>
  );
}

function withOptional(
  schema: ReturnType<typeof parseFormTemplate>,
  fieldId: string,
): ReturnType<typeof parseFormTemplate> {
  return {
    ...schema,
    sections: schema.sections.map((s) => ({
      ...s,
      fields: s.fields.map((f) => (f.id === fieldId ? { ...f, required: false } : f)),
    })),
  };
}

/** W5 — the previous submission's answers, shown BESIDE each field as reference
 *  ("Last time: 128/82"). Never prefilled: copy-forward is a known charting
 *  hazard, where last month's reading silently becomes this month's record. This
 *  gives a doctor the speed of seeing the trend without that risk. */
async function lastSubmissionHints(
  supabase: SB,
  schema: ReturnType<typeof parseFormTemplate>,
  memberId: string,
  userId: string,
): Promise<Record<string, { previous: string }>> {
  const { data: lastSubmitted } = await supabase
    .from("form_responses")
    .select("answers, submitted_at")
    .eq("member_id", memberId)
    .eq("respondent_id", userId)
    .not("submitted_at", "is", null)
    .order("submitted_at", { ascending: false })
    .limit(1)
    .maybeSingle();
  return previousValueHints(schema, lastSubmitted?.answers as Record<string, unknown> | null);
}

// §9 monthly feedback (nutritionist/trainer). The draft is created by the cron at
// T-3; this panel keys entirely off that draft (readable via fr_own_clinical) and
// submits via submit_feedback (→ performance report). It deliberately does NOT read
// cycles/packages — clinicians have no packages RLS policy, and the draft's presence
// already signals that feedback is due for the current cycle.
async function FeedbackPanel({
  supabase,
  role,
  memberId,
  userId,
}: {
  supabase: SB;
  role: CareRole;
  memberId: string;
  userId: string;
}) {
  const key = role === "nutritionist" ? "feedback_nutrition" : "feedback_training";
  const emptyMsg = (msg: string) => (
    <Card>
      <CardContent className="py-8 text-center text-sm text-muted-foreground">{msg}</CardContent>
    </Card>
  );

  const { data: template } = await supabase
    .from("form_templates")
    .select("id, schema")
    .eq("key", key)
    .eq("active", true)
    .order("version", { ascending: false })
    .limit(1)
    .maybeSingle();
  if (!template) return emptyMsg("Feedback template missing.");

  // The cron-created draft for the current cycle (fr_own_clinical: respondent = self).
  const { data: draft } = await supabase
    .from("form_responses")
    .select("id, answers, submitted_at")
    .eq("member_id", memberId)
    .eq("template_id", template.id)
    .eq("respondent_id", userId)
    .order("created_at", { ascending: false })
    .limit(1)
    .maybeSingle();

  if (!draft) {
    return emptyMsg("No monthly feedback is due yet — it opens three days before the cycle ends.");
  }
  if (draft.submitted_at) {
    return (
      <Card>
        <CardContent className="flex items-center gap-2 py-8 text-sm text-success">
          <CheckCircle2 className="size-5" />
          Your feedback is submitted. The performance report compiles once both are in.
        </CardContent>
      </Card>
    );
  }

  return (
    <FeedbackForm
      template={parseFormTemplate(template.schema)}
      responseId={draft.id}
      initialAnswers={(draft.answers as unknown as FormValues | null) ?? {}}
    />
  );
}


/** Reference values from the last submission, for the fields that can carry one.
 *  Free text and long-form answers are skipped: a paragraph of last month's
 *  assessment beside the box invites copying it, which is the exact thing the
 *  reference-instead-of-prefill decision is avoiding. */
function previousValueHints(
  schema: ReturnType<typeof parseFormTemplate>,
  answers: Record<string, unknown> | null,
): Record<string, { previous: string }> {
  if (!answers) return {};
  const out: Record<string, { previous: string }> = {};
  for (const section of schema.sections) {
    for (const field of section.fields) {
      if (field.type === "textarea" || field.type === "repeat_group" || field.type === "info") continue;
      const raw = answers[field.id];
      if (raw === null || raw === undefined || raw === "") continue;
      const text = humanize(raw);
      if (text === "—") continue;
      out[field.id] = { previous: text };
    }
  }
  return out;
}
