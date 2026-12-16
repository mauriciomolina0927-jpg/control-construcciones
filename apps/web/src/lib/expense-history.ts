import type { SupabaseClient } from "@supabase/supabase-js";
import { toPesos } from "@/lib/money";

export type ExpenseVersion = {
  id: string;
  amount: bigint;
  spentOn: string;
  category: string;
  houseName: string;
  paidByName: string;
  supplier: string | null;
  description: string | null;
  source: string;
  note: string | null;
  createdAt: string;
  createdBy: string | null;
  replacesId: string | null;
};

const COLUMNS =
  "id, amount, spent_on, category, supplier_name, description, source, correction_note, created_at, created_by, replaces_id, house:houses (name), paid_by:partners (name)";

type Row = {
  id: string;
  amount: number;
  spent_on: string;
  category: string;
  supplier_name: string | null;
  description: string | null;
  source: string;
  correction_note: string | null;
  created_at: string;
  created_by: string | null;
  replaces_id: string | null;
  house: { name: string } | null;
  paid_by: { name: string } | null;
};

function toVersion(r: Row): ExpenseVersion {
  return {
    id: r.id,
    amount: toPesos(r.amount),
    spentOn: r.spent_on,
    category: r.category,
    houseName: r.house?.name ?? "",
    paidByName: r.paid_by?.name ?? "",
    supplier: r.supplier_name,
    description: r.description,
    source: r.source,
    note: r.correction_note,
    createdAt: r.created_at,
    createdBy: r.created_by,
    replacesId: r.replaces_id,
  };
}

/** The expense and every earlier version it corrected, newest first. Stops after 20 steps. */
export async function loadExpenseChain(supabase: SupabaseClient, id: string): Promise<ExpenseVersion[]> {
  const chain: ExpenseVersion[] = [];
  let next: string | null = id;
  while (next && chain.length < 20) {
    const { data }: { data: Row | null } = await supabase.from("expenses").select(COLUMNS).eq("id", next).maybeSingle();
    if (!data) break;
    const version = toVersion(data);
    chain.push(version);
    next = version.replacesId;
  }
  return chain;
}

export type HistoryChange = { label: string; before: string; after: string };

/** What changed between two versions, in words a person reads. Money is formatted by the caller. */
export function changesBetween(before: ExpenseVersion, after: ExpenseVersion, money: (v: bigint) => string, date: (d: string) => string): HistoryChange[] {
  const changes: HistoryChange[] = [];
  if (before.amount !== after.amount) changes.push({ label: "Monto", before: money(before.amount), after: money(after.amount) });
  if (before.spentOn !== after.spentOn) changes.push({ label: "Fecha", before: date(before.spentOn), after: date(after.spentOn) });
  if (before.category !== after.category) changes.push({ label: "Categoría", before: before.category, after: after.category });
  if (before.houseName !== after.houseName) changes.push({ label: "Casa", before: before.houseName, after: after.houseName });
  if (before.paidByName !== after.paidByName) changes.push({ label: "Pagó", before: before.paidByName, after: after.paidByName });
  if ((before.supplier ?? "") !== (after.supplier ?? "")) {
    changes.push({ label: "Proveedor", before: before.supplier ?? "—", after: after.supplier ?? "—" });
  }
  if ((before.description ?? "") !== (after.description ?? "")) {
    changes.push({ label: "Nota", before: before.description ?? "—", after: after.description ?? "—" });
  }
  return changes;
}
