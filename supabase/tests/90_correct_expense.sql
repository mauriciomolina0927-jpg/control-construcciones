-- Editing an expense: one call registers the corrected copy and voids the old one.

set role authenticated;
select test.login('00000000-0000-0000-0000-0000000000b1');

insert into public.expenses (id, organization_id, house_id, amount, spent_on, kind, category, paid_by_partner_id, has_receipt)
values ('90000000-0000-0000-0000-000000000090', '10000000-0000-0000-0000-000000000001',
        '30000000-0000-0000-0000-000000000001', 850000, '2026-12-16', 'construction', 'Materiales',
        '20000000-0000-0000-0000-0000000000b1', true);

create temp table edited as
select public.correct_expense('90000000-0000-0000-0000-000000000090', 800000, '2026-12-16',
  '30000000-0000-0000-0000-000000000001', 'construction', 'Materiales',
  '20000000-0000-0000-0000-0000000000b1', ' Ferretería La 30 ', '', 'La factura decía 800 mil') as id;

select test.eq((select status from public.expenses where id = '90000000-0000-0000-0000-000000000090'), 'voided',
  'editing voids the old expense');
select test.eq((select amount from public.expenses where id = (select id from edited)), 800000::bigint,
  'the corrected copy has the new amount');
select test.eq((select replaces_id from public.expenses where id = (select id from edited)),
  '90000000-0000-0000-0000-000000000090'::uuid, 'the copy points to what it corrects');
select test.eq((select has_receipt from public.expenses where id = (select id from edited)), true,
  'the copy keeps the receipt');
select test.eq((select correction_note from public.expenses where id = (select id from edited)), 'La factura decía 800 mil',
  'the reason is kept');
select test.eq((select supplier_name from public.expenses where id = (select id from edited)), 'Ferretería La 30',
  'text is trimmed and empty text becomes null');
select test.eq((select description from public.expenses where id = (select id from edited)), null::text,
  'an empty note is null');

select test.throws(
  $$select public.correct_expense('90000000-0000-0000-0000-000000000090', 1, '2026-12-16',
      '30000000-0000-0000-0000-000000000001', 'construction', 'Materiales',
      '20000000-0000-0000-0000-0000000000b1', null, null, null)$$,
  'only an active expense', 'a voided expense cannot be edited again');

-- Undo: a correction back to the earlier values, on top of the chain.
select public.correct_expense((select id from edited), 850000, '2026-12-16',
  '30000000-0000-0000-0000-000000000001', 'construction', 'Materiales',
  '20000000-0000-0000-0000-0000000000b1', 'Ferretería La 30', null, 'Deshacer');
select test.eq((select count(*) from public.expenses
                 where status = 'active' and amount = 850000 and replaces_id = (select id from edited)), 1::bigint,
  'undoing leaves one active expense with the earlier amount');

-- A viewer can see but not edit.
select test.login('00000000-0000-0000-0000-0000000000c1');
select test.throws(
  $$select public.correct_expense((select id from public.expenses where replaces_id = (select id from edited)), 1,
      '2026-12-16', '30000000-0000-0000-0000-000000000001', 'construction', 'Materiales',
      '20000000-0000-0000-0000-0000000000b1', null, null, null)$$,
  '', 'a viewer cannot edit');
reset role;
