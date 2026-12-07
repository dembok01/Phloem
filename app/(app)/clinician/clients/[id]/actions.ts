"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { createClient } from "@/lib/supabase/server";
import type { Database, Json } from "@/lib/supabase/database.types";
import { buildClinicalReport } from "@/lib/reports/build/clinical";
import { type RpcErrorCode } from "@/lib/rpc-errors";
import { actionOk, actionFail, actionFromError, type ActionResult } from "@/lib/action-result";
import { checkHeldOn } from "@/lib/meeting-record";
import { todayIST } from "@/lib/progress-period";

type CareRole = Database["public"]["Enums"]["care_role"];
type ReportType = Database["public"]["Enums"]["report_type"];

const submitSchema = z.object({
  member_id: z.string().uuid(),
  consultation_id: z.string().uuid(),
  answers: z.record(z.string(), z.unknown()),
});

function reportTypeFor(role: CareRole, isInitial: boolean): ReportType {
  switch (role) {
    case "doctor":
      return isInitial ? "doctor_initial" : "doctor_review";
    case "nutritionist":
      return isInitial ? "nutrition_plan" : "nutrition_review";
    case "trainer":
      return isInitial ? "training_plan" : "training_review";
    case "psychologist":
      return "wellbeing";
  }
}

const RPC_MESSAGES: Partial<Record<RpcErrorCode, string>> = {
  awaiting_doctor_clearance:
    "The doctor has not cleared this member for exercise yet — the form stays locked until then.",
  meeting_not_done: "Record the meeting first — the form opens once it's marked held.",
  not_allowed: "You are not assigned to this member for this consultation.",
  template_missing: "The form template is missing.",
};

const recordMeetingSchema = z.object({
  member_id: z.string().uuid(),
  consultation_id: z.string().uuid(),
  held_on: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
});

/**
 * 0062 — the clinician records that their own meeting was held, so the form opens
 * without waiting for the coordinator. `record_meeting_held` re-checks the role,
 * the assignment, the meeting's state and the date window.
 */
export async function recordMeetingHeld(input: {
  member_id: string;
  consultation_id: string;
  held_on: string;
}): Promise<ActionResult> {
  const parsed = recordMeetingSchema.safeParse(input);
  if (!parsed.success) return actionFail("Choose the date of the meeting.");
  const { member_id, consultation_id, held_on } = parsed.data;
  const dateProblem = checkHeldOn(held_on, todayIST());
  if (dateProblem) return actionFail(dateProblem, "bad_meeting_date");

  const supabase = await createClient();
  const { error } = await supabase.rpc("record_meeting_held", { p_cons: consultation_id, p_held_on: held_on });
  if (error) {
    return actionFromError(error, "Could not record the meeting. Please try again.", {
      meeting_not_open: "This meeting is already marked done — refresh to open the form.",
      bad_meeting_date: "Record a meeting from the last 14 days. For an older one, ask the coordinator.",
      not_allowed: "You are not assigned to this member for this consultation.",
    });
  }
  revalidatePath(`/clinician/clients/${member_id}`);
  return actionOk(undefined);
}

const feedbackSchema = z.object({ response_id: z.string().uuid() });

/**
 * Submit a monthly feedback draft via §6 `submit_feedback` (the RPC re-validates
 * that the caller owns the draft and is the assigned nutritionist/trainer, and
 * compiles the performance report once both feedbacks are in).
 */
export async function submitFeedback(input: { response_id: string }): Promise<ActionResult> {
  const parsed = feedbackSchema.safeParse(input);
  if (!parsed.success) return actionFail("Invalid feedback.");
  const supabase = await createClient();
  const { error } = await supabase.rpc("submit_feedback", { p_response: parsed.data.response_id });
  if (error) {
    return actionFromError(error, "Could not submit your feedback. Please try again.", {
      not_allowed: "You can only submit your own feedback for a member you're assigned to.",
    });
  }
  return actionOk(undefined);
}

/**
 * Build the §8 report content for this consultation's type/round and submit it via
 * §6 `submit_clinical_form` (the RPC stays the sole atomic writer, re-validates
 * assignment + meeting-done, and enforces the trainer clearance gate). Returns the
 * new report id (client navigates to it) or a friendly error.
 */
export async function submitClinicalForm(input: {
  member_id: string;
  consultation_id: string;
  answers: Record<string, unknown>;
}): Promise<ActionResult<{ reportId: string }>> {
  const parsed = submitSchema.safeParse(input);
  if (!parsed.success) return actionFail("Invalid form data.");
  const { member_id, consultation_id, answers } = parsed.data;

  const supabase = await createClient();

  // Derive report type from the consultation (RLS: cons_clinician lets the
  // assigned clinician read their own-type consultation).
  const { data: cons } = await supabase
    .from("consultations")
    .select("type, cycle_id")
    .eq("id", consultation_id)
    .maybeSingle();
  if (!cons) return actionFail("Consultation not found.");

  const { data: member } = await supabase
    .from("members")
    .select("full_name")
    .eq("id", member_id)
    .maybeSingle();

  let cycleNumber: number | null = null;
  if (cons.cycle_id) {
    const { data: cyc } = await supabase.from("cycles").select("number").eq("id", cons.cycle_id).maybeSingle();
    cycleNumber = cyc?.number ?? null;
  }

  const reportType = reportTypeFor(cons.type as CareRole, cons.cycle_id === null);
  const content = buildClinicalReport(reportType, {
    memberName: member?.full_name ?? "Member",
    answers,
    cycle: cycleNumber,
  });

  const { data: reportId, error: rpcErr } = await supabase.rpc("submit_clinical_form", {
    p_cons: consultation_id,
    p_answers: answers as unknown as Json,
    p_report_content: content as unknown as Json,
  });
  if (rpcErr) return actionFromError(rpcErr, "Could not submit the form. Please try again.", RPC_MESSAGES);

  revalidatePath(`/clinician/clients/${member_id}`);
  return actionOk({ reportId: reportId as string });
}

const manualReviewSchema = z.object({
  member_id: z.string().uuid(),
  answers: z.record(z.string(), z.unknown()),
});

/**
 * 0036 — the doctor files a follow-up review with no review consultation behind it
 * (members whose programme never started, so no cycle ever opened one). The RPC
 * re-checks: assigned active doctor, an initial doctor report exists, summary given.
 */
export async function submitManualDoctorReview(input: {
  member_id: string;
  answers: Record<string, unknown>;
}): Promise<ActionResult<{ reportId: string }>> {
  const parsed = manualReviewSchema.safeParse(input);
  if (!parsed.success) return actionFail("Invalid form data.");
  const { member_id, answers } = parsed.data;

  const supabase = await createClient();
  const { data: member } = await supabase
    .from("members")
    .select("full_name")
    .eq("id", member_id)
    .maybeSingle();

  const content = buildClinicalReport("doctor_review", {
    memberName: member?.full_name ?? "Member",
    answers,
    cycle: null,
  });

  const { data: reportId, error: rpcErr } = await supabase.rpc("add_manual_doctor_review", {
    p_member: member_id,
    p_answers: answers as unknown as Json,
    p_report_content: content as unknown as Json,
  });
  if (rpcErr) {
    return actionFromError(rpcErr, "Could not submit the report. Please try again.", {
      not_allowed: "Only the doctor assigned to this member can add a follow-up report.",
      initial_report_missing: "Submit the initial consultation report first.",
      bad_content: "Write your review summary before submitting.",
      template_missing: "The form template is missing.",
    });
  }

  revalidatePath(`/clinician/clients/${member_id}`);
  return actionOk({ reportId: reportId as string });
}

const discardDraftSchema = z.object({
  member_id: z.string().uuid(),
  response_id: z.string().uuid(),
});

/**
 * Throw away an unfinished follow-up report the doctor no longer wants. A draft is
 * the doctor's own row (fr_own_clinical), deleted the way the page creates it; the
 * filters keep it to their unsubmitted, consultation-less doctor_review drafts, so
 * submitted answers, a due consultation's form and feedback drafts are out of reach.
 */
export async function discardFollowUpDraft(input: {
  member_id: string;
  response_id: string;
}): Promise<ActionResult> {
  const parsed = discardDraftSchema.safeParse(input);
  if (!parsed.success) return actionFail("Invalid request.");
  const { member_id, response_id } = parsed.data;

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return actionFail("Your session has ended. Sign in again.");
  const { data: templates } = await supabase.from("form_templates").select("id").eq("key", "doctor_review");

  const { data: gone, error } = await supabase
    .from("form_responses")
    .delete()
    .eq("id", response_id)
    .eq("member_id", member_id)
    .eq("respondent_id", user.id)
    .in("template_id", (templates ?? []).map((t) => t.id))
    .is("consultation_id", null)
    .is("submitted_at", null)
    .select("id");
  if (error) return actionFail("Could not discard the draft. Please try again.");
  if (!gone || gone.length === 0) return actionFail("That draft is no longer there — it may have been submitted.");

  revalidatePath(`/clinician/clients/${member_id}`);
  return actionOk(undefined);
}

const amendSchema = z.object({
  member_id: z.string().uuid(),
  report_id: z.string().uuid(),
  answers: z.record(z.string(), z.unknown()),
  reason: z.string().trim().min(1, "Say what you are correcting.").max(500),
});

const AMEND_MESSAGES: Partial<Record<RpcErrorCode, string>> = {
  not_allowed: "You can only correct a report you wrote, for a member you're still assigned to.",
  not_latest_version:
    "This report has already been corrected — open the current version and correct that one.",
  no_changes: "Nothing was changed, so there is nothing to correct.",
  invalid_response: "The answers behind this report can't be found, so it can't be corrected here.",
  awaiting_doctor_clearance:
    "The doctor has since withdrawn exercise clearance, so this plan can't be edited right now.",
  summary_required: "Say what you are correcting before saving.",
};

/**
 * 0045 — correct a report this clinician already submitted. Reports stay immutable
 * (§8): the RPC supersedes both the answers and the document with a new version
 * rather than overwriting either, so `reportId` below is a NEW id. Content is built
 * with the same builder `submitClinicalForm` uses, so a correction is as complete a
 * document as the original rather than a stub.
 */
export async function amendClinicalReport(input: {
  member_id: string;
  report_id: string;
  answers: Record<string, unknown>;
  reason: string;
}): Promise<ActionResult<{ reportId: string }>> {
  const parsed = amendSchema.safeParse(input);
  if (!parsed.success) {
    return actionFail(parsed.error.issues[0]?.message ?? "Check the correction and try again.");
  }
  const { member_id, report_id, answers, reason } = parsed.data;

  const supabase = await createClient();

  // The report's own row decides the type and cycle — never the caller's input, so
  // a tampered payload cannot retitle someone's report. RLS already limits this
  // read to reports the caller may see; the RPC re-checks authorship regardless.
  const { data: report } = await supabase
    .from("reports")
    .select("type, cycle_id")
    .eq("id", report_id)
    .maybeSingle();
  if (!report) return actionFail("That report could not be found.");

  const { data: member } = await supabase
    .from("members")
    .select("full_name")
    .eq("id", member_id)
    .maybeSingle();

  let cycleNumber: number | null = null;
  if (report.cycle_id) {
    const { data: cyc } = await supabase
      .from("cycles")
      .select("number")
      .eq("id", report.cycle_id)
      .maybeSingle();
    cycleNumber = cyc?.number ?? null;
  }

  const content = buildClinicalReport(report.type, {
    memberName: member?.full_name ?? "Member",
    answers,
    cycle: cycleNumber,
  });

  const { data: newReportId, error: rpcErr } = await supabase.rpc("amend_clinical_report", {
    p_report: report_id,
    p_answers: answers as unknown as Json,
    p_reason: reason,
    p_report_content: content as unknown as Json,
  });
  if (rpcErr) {
    return actionFromError(rpcErr, "Could not save the correction. Please try again.", AMEND_MESSAGES);
  }

  revalidatePath(`/clinician/clients/${member_id}`);
  revalidatePath(`/reports/${report_id}`);
  return actionOk({ reportId: newReportId as string });
}

// ============ W1.4 — cases ============
// A case is a clinical problem tracked across cycles. Authoring is mostly
// automatic (submit_clinical_form seeds cases from the doctor's problem list and
// appends to open ones at each review), so these actions cover the deliberate
// edits: opening one by hand, recording a note, closing it, and deciding whether
// the family sees it. Every write goes through a §6-style RPC that re-checks the
// caller is an admin or the assigned doctor.

const openCaseSchema = z.object({
  member_id: z.string().uuid(),
  title: z.string().trim().min(1, "Give the case a title.").max(160),
  detail: z.string().trim().max(2000).optional(),
  severity: z.enum(["low", "medium", "high"]),
});

export async function openCase(input: {
  member_id: string;
  title: string;
  detail?: string;
  severity: string;
}): Promise<ActionResult<string>> {
  const parsed = openCaseSchema.safeParse(input);
  if (!parsed.success) {
    return actionFail(parsed.error.issues[0]?.message ?? "Check the case details.");
  }
  const supabase = await createClient();
  const { data, error } = await supabase.rpc("open_case", {
    p_member: parsed.data.member_id,
    p_title: parsed.data.title,
    p_detail: parsed.data.detail ?? undefined,
    p_severity: parsed.data.severity,
  });
  if (error) {
    return actionFromError(error, "Could not open the case.", {
      not_allowed: "Only the assigned doctor can open a case for this member.",
    });
  }
  revalidatePath(`/clinician/clients/${parsed.data.member_id}`);
  return actionOk(data as unknown as string);
}

const caseNoteSchema = z.object({
  case_id: z.string().uuid(),
  member_id: z.string().uuid(),
  summary: z.string().trim().min(1, "Write a note before saving.").max(2000),
});

export async function addCaseNote(input: {
  case_id: string;
  member_id: string;
  summary: string;
}): Promise<ActionResult> {
  const parsed = caseNoteSchema.safeParse(input);
  if (!parsed.success) {
    return actionFail(parsed.error.issues[0]?.message ?? "Write a note before saving.");
  }
  const supabase = await createClient();
  const { error } = await supabase.rpc("add_case_note", {
    p_case: parsed.data.case_id,
    p_summary: parsed.data.summary,
  });
  if (error) return actionFromError(error, "Could not save the note.");
  revalidatePath(`/clinician/clients/${parsed.data.member_id}`);
  return actionOk(undefined);
}

const caseStatusSchema = z.object({
  case_id: z.string().uuid(),
  member_id: z.string().uuid(),
  status: z.enum(["open", "monitoring", "resolved"]),
  note: z.string().trim().max(2000).optional(),
});

export async function setCaseStatus(input: {
  case_id: string;
  member_id: string;
  status: string;
  note?: string;
}): Promise<ActionResult> {
  const parsed = caseStatusSchema.safeParse(input);
  if (!parsed.success) return actionFail("Pick a valid status.");
  const supabase = await createClient();
  const { error } = await supabase.rpc("set_case_status", {
    p_case: parsed.data.case_id,
    p_status: parsed.data.status,
    p_note: parsed.data.note ?? undefined,
  });
  if (error) return actionFromError(error, "Could not update the case.");
  revalidatePath(`/clinician/clients/${parsed.data.member_id}`);
  return actionOk(undefined);
}

const caseSharingSchema = z.object({
  case_id: z.string().uuid(),
  member_id: z.string().uuid(),
  shared: z.boolean(),
});

export async function setCaseSharing(input: {
  case_id: string;
  member_id: string;
  shared: boolean;
}): Promise<ActionResult> {
  const parsed = caseSharingSchema.safeParse(input);
  if (!parsed.success) return actionFail("Invalid request.");
  const supabase = await createClient();
  const { error } = await supabase.rpc("set_case_sharing", {
    p_case: parsed.data.case_id,
    p_shared: parsed.data.shared,
  });
  if (error) return actionFromError(error, "Could not change who can see this case.");
  revalidatePath(`/clinician/clients/${parsed.data.member_id}`);
  revalidatePath(`/portal/members/${parsed.data.member_id}`);
  return actionOk(undefined);
}

// ============ W1.6 — compile a progress summary on demand ============
// The cron generates one automatically at every cycle close. This is the doctor's
// "I want it now" path — before a consultation, or after correcting a form.
//
// Two clients on purpose: the ADMIN client reads the source data (the builder
// narrows to family-safe measures explicitly, in one file you can audit), while the
// USER's client performs the RPC so the database authorises the real caller and
// stamps created_by. A doctor who is not assigned to this member is refused by the
// RPC, not by this action.
const compileSchema = z.object({
  member_id: z.string().uuid(),
  cycle_id: z.string().uuid().nullable().optional(),
  force: z.boolean().optional(),
});

export async function compileProgressSummary(input: {
  member_id: string;
  cycle_id?: string | null;
  force?: boolean;
}): Promise<ActionResult<string>> {
  const parsed = compileSchema.safeParse(input);
  if (!parsed.success) return actionFail("Invalid request.");

  const { createAdminClient } = await import("@/lib/supabase/admin");
  const { generateProgressSummary } = await import("@/lib/reports/progress");
  const supabase = await createClient();

  const result = await generateProgressSummary(createAdminClient(), supabase, {
    memberId: parsed.data.member_id,
    cycleId: parsed.data.cycle_id ?? null,
    force: parsed.data.force ?? false,
  });
  if ("error" in result) {
    return actionFail(
      result.error.includes("not_allowed")
        ? "Only the assigned doctor or an admin can compile this summary."
        : "Could not compile the progress summary. Please try again.",
    );
  }
  revalidatePath(`/clinician/clients/${parsed.data.member_id}`);
  return actionOk(result.reportId);
}
