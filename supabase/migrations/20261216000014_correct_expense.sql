-- Editing an expense in one step. The record is never changed: correct_expense registers the
-- corrected copy, which voids the old one (expenses_replace trigger), keeps its receipt and says
-- why it changed. Undoing a correction is one more correction back to the earlier values, so the
-- whole chain stays in the history and in audit_log.

alter table public.expenses add column correction_note text
  check (correction_note is null or length(correction_note) <= 300);

create function public.correct_expense(
  p_expense_id uuid,
  p_amount bigint,
  p_spent_on date,
  p_house_id uuid,
  p_kind text,
  p_category text,
  p_paid_by uuid,
  p_supplier text,
  p_description text,
  p_note text
) returns uuid
language plpgsql
security invoker
set search_path = public
as $$
declare
  old public.expenses;
  new_id uuid;
begin
  -- Row level security applies: only someone who can see and write the expense gets here.
  select * into old from public.expenses where id = p_expense_id for update;
  if not found then
    raise exception 'expense not found' using errcode = 'P0001';
  end if;
  if old.status <> 'active' then
    raise exception 'only an active expense can be edited; it was already corrected or voided'
      using errcode = 'P0001';
  end if;

  insert into public.expenses (
    organization_id, house_id, amount, spent_on, kind, category, supplier_name, description,
    paid_by_partner_id, has_receipt, source, replaces_id, correction_note
  ) values (
    old.organization_id, p_house_id, p_amount, p_spent_on, p_kind, p_category,
    nullif(trim(p_supplier), ''), nullif(trim(p_description), ''), p_paid_by,
    -- The receipt stays with the chain; it is found through replaces_id.
    old.has_receipt, 'manual', old.id, nullif(trim(p_note), '')
  )
  returning id into new_id;

  return new_id;
end;
$$;

revoke execute on function public.correct_expense(uuid, bigint, date, uuid, text, text, uuid, text, text, text)
  from public, anon;
grant execute on function public.correct_expense(uuid, bigint, date, uuid, text, text, uuid, text, text, text)
  to authenticated;
