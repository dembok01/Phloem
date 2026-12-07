"use client";

// 0062 — the clinician records that their own meeting was held, so the consultation
// form opens without waiting for the coordinator to schedule it or mark it done.
import * as React from "react";
import { useRouter } from "next/navigation";
import { CalendarCheck } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useToast } from "@/components/ui/toast";
import { checkHeldOn, heldOnBounds } from "@/lib/meeting-record";
import { recordMeetingHeld } from "@/app/(app)/clinician/clients/[id]/actions";

export function RecordMeetingForm({
  memberId,
  consultationId,
  today,
  scheduledLabel,
  note,
}: {
  memberId: string;
  consultationId: string;
  /** today in India, YYYY-MM-DD (from the server, so the field and the check agree) */
  today: string;
  /** when the coordinator booked it, already formatted; null when never booked */
  scheduledLabel: string | null;
  /** an extra line under the field, e.g. that this date starts the program */
  note?: string;
}) {
  const router = useRouter();
  const { toast } = useToast();
  const [pending, start] = React.useTransition();
  const [heldOn, setHeldOn] = React.useState(today);
  const [problem, setProblem] = React.useState<string | null>(null);
  const { min, max } = heldOnBounds(today);
  const fieldId = React.useId();

  function submit(e: React.FormEvent) {
    e.preventDefault();
    const local = checkHeldOn(heldOn, today);
    setProblem(local);
    if (local) return;
    start(async () => {
      const res = await recordMeetingHeld({
        member_id: memberId,
        consultation_id: consultationId,
        held_on: heldOn,
      });
      if (!res.ok) {
        toast("error", res.error);
        if (res.code === "meeting_not_open") router.refresh();
        return;
      }
      toast("success", "Meeting recorded. Your form is open.");
      router.refresh();
    });
  }

  return (
    <form onSubmit={submit} className="flex w-full max-w-md flex-col items-center gap-4">
      <CalendarCheck className="size-6 text-primary" aria-hidden />
      <p className="text-sm text-muted-foreground">
        {scheduledLabel
          ? `Booked for ${scheduledLabel}. Once you've held it, record it here and your form opens.`
          : "Not booked in the dashboard yet. Already met them? Record the meeting and your form opens."}
      </p>
      <div className="flex w-full flex-col gap-2 text-left sm:flex-row sm:items-end">
        <div className="flex-1 space-y-1.5">
          <Label htmlFor={fieldId}>Date of the meeting</Label>
          <Input
            id={fieldId}
            type="date"
            min={min}
            max={max}
            required
            value={heldOn}
            onChange={(e) => setHeldOn(e.target.value)}
            aria-invalid={problem ? true : undefined}
          />
        </div>
        <Button type="submit" disabled={pending}>
          {pending ? "Recording…" : "Record meeting & open form"}
        </Button>
      </div>
      {problem ? <p className="w-full text-left text-sm text-danger">{problem}</p> : null}
      <p className="text-xs text-muted-foreground">
        {note ? `${note} ` : ""}The coordinator is told it&apos;s done.
      </p>
    </form>
  );
}
