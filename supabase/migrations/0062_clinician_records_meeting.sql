-- PHLOEM migration 0062_clinician_records_meeting.sql — a clinician records that their
-- own meeting was held, so their consultation form opens without the coordinator.
--
-- WHY (owner request 2026-12-07; changes the §3 row "schedule / mark meeting done").
-- A form opened only after the coordinator scheduled the meeting AND marked it done.
-- Coordinators are often busy or forget: the doctor and the family had met, the report
-- stayed locked, and the program (which starts the day after the doctor's first meeting,
-- 0046) waited with it. The care team must be able to carry on without the coordinator,
-- whether the coordinator did nothing or scheduled and never marked done.
--
-- WHAT
--   1. record_meeting_held(cons, held_on)  the assigned clinician of the consultation's
--                                          type records it as held, dated held_on (today
--                                          back to 14 days — the window submit_clinical_form
--                                          already uses for the program start). From
--                                          'to_schedule' or 'scheduled', report pending.
--                                          The same row change mark_meeting_done makes, so
--                                          everything keyed on 'done' follows unchanged:
--                                          the doctor's initial report starts the program
--                                          from the day after held_on; a month-2+ doctor
--                                          meeting opens the round (0053 trigger); uploads;
--                                          report-overdue hygiene. Coordinators are told.
--   2. set_consultation_schedule           refuses a meeting already done — a coordinator
--                                          page opened before the clinician recorded it
--                                          must not put it back to 'scheduled' (and lock
--                                          the form again).
--
-- UNCHANGED. Clinicians do not book meetings (owner: recording only). Assigning the care
-- team, mark_meeting_done, the trainer's clearance gate and admin's read-only borrowed
-- desks stay as they were. The family is not notified (mark_meeting_done does not either).

-- ============ 1. record_meeting_held ============
create or replace function record_meeting_held(p_cons uuid, p_held_on date)
returns void language plpgsql security definer set search_path = public as $$
declare
  v_cons consultations%rowtype; v_name text; v_at timestamptz;
  v_today date := (now() at time zone 'Asia/Kolkata')::date;
begin
  -- 0017 discipline: a NULL role (suspended / anon) is a refusal, not a pass.
  if auth_role() is null then raise exception 'not_allowed'; end if;
  select * into v_cons from consultations where id = p_cons for update;
  if not found then raise exception 'not_found'; end if;
  -- The same check submit_clinical_form makes: your own type, an active assignment.
  if auth_role()::text <> v_cons.type::text or not is_assigned_to(v_cons.member_id) then
    raise exception 'not_allowed';
  end if;
  if v_cons.meeting_status not in ('to_schedule', 'scheduled') or v_cons.report_status <> 'pending' then
    raise exception 'meeting_not_open';
  end if;
  if p_held_on is null or p_held_on > v_today or p_held_on < v_today - 14 then
    raise exception 'bad_meeting_date';
  end if;

  -- Held today: now. Held earlier: midday in India that day (no time was given).
  v_at := case when p_held_on = v_today then now()
               else (p_held_on + time '12:00') at time zone 'Asia/Kolkata' end;
  -- scheduled_at keeps every done meeting dated, as mark_meeting_done's always were (the
  -- family's schedule page lists meetings by it). A meeting held before the time it was
  -- booked for takes the time it was held, or it would still read as upcoming.
  update consultations
     set meeting_status = 'done', completed_at = v_at, marked_done_by = auth.uid(),
         scheduled_at = case when scheduled_at is null or scheduled_at > v_at then v_at
                             else scheduled_at end
   where id = p_cons;

  select full_name into v_name from members where id = v_cons.member_id;
  perform _notify_roles(array['coordinator']::user_role[], 'meeting_recorded', 'Meeting recorded',
    'The ' || v_cons.type::text || ' recorded their meeting with ' || v_name || ' — held '
      || to_char(p_held_on, 'DD Mon') || '. Their form is open.',
    '/coordinator/members/' || v_cons.member_id, 'meetrec:' || p_cons);
  perform _audit(auth.uid(), 'consultation.done', 'consultation', p_cons,
                 jsonb_build_object('recorded_by_role', v_cons.type, 'held_on', p_held_on));
end $$;

-- ============ 2. set_consultation_schedule ============
-- Reproduced from 0017; only the block marked 0062 differs.
create or replace function set_consultation_schedule(
  p_cons uuid, p_at timestamptz, p_mode consult_mode, p_link text default null
) returns void language plpgsql security definer set search_path = public as $$
declare v_cons consultations%rowtype; v_pro uuid; v_cg uuid; v_name text;
begin
  if auth_role() is null then raise exception 'not_allowed'; end if;
  if auth_role() not in ('admin','coordinator') then raise exception 'not_allowed'; end if;
  -- ============ 0062: a held meeting is not scheduled back ============
  update consultations
     set scheduled_at = p_at, mode = p_mode, meeting_link = p_link, meeting_status = 'scheduled'
   where id = p_cons and meeting_status <> 'done' returning * into v_cons;
  if not found then
    if exists (select 1 from consultations where id = p_cons) then
      raise exception 'meeting_already_done';
    end if;
    raise exception 'not_found';
  end if;
  -- ============ end 0062 ============
  select full_name, caregiver_id into v_name, v_cg from members where id = v_cons.member_id;
  select care_user_id into v_pro from assignments
   where member_id = v_cons.member_id and care_role = v_cons.type and active;
  if v_pro is not null then
    perform _notify(v_pro, 'consult_scheduled', 'Consultation scheduled',
                    initcap(v_cons.type::text) || ' consultation for ' || v_name || '.',
                    '/clinician/clients/' || v_cons.member_id,
                    'sched:' || p_cons || ':' || extract(epoch from p_at)::bigint || ':' || v_pro);
  end if;
  if v_cg is not null then
    perform _notify(v_cg, 'consult_scheduled', 'Consultation scheduled',
                    initcap(v_cons.type::text) || ' consultation for ' || v_name || '.',
                    '/portal/members/' || v_cons.member_id || '/schedule',
                    'sched:' || p_cons || ':' || extract(epoch from p_at)::bigint || ':' || v_cg);
  end if;
  perform _audit(auth.uid(), 'consultation.scheduled', 'consultation', p_cons,
                 jsonb_build_object('at', p_at, 'mode', p_mode));
end $$;

revoke execute on function record_meeting_held(uuid, date) from public, anon;
grant  execute on function record_meeting_held(uuid, date) to authenticated;
