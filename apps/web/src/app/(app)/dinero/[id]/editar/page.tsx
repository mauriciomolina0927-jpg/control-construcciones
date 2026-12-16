import { notFound, redirect } from "next/navigation";
import { Icon } from "@/components/icons";
import { IconLink } from "@/components/ui";
import { bogotaToday } from "@/lib/expenses";
import { openHouseOptions } from "@/lib/houses";
import { requireMembership } from "@/lib/membership";
import { toPesos } from "@/lib/money";
import { EditExpenseForm } from "./edit-form";

export default async function EditExpensePage({ params }: PageProps<"/dinero/[id]/editar">) {
  const { id } = await params;
  const { supabase, membership } = await requireMembership();
  if (membership?.role !== "admin" && membership?.role !== "partner") redirect(`/dinero/${id}`);

  const [{ data: e }, houses] = await Promise.all([
    supabase
      .from("expenses")
      .select("id, amount, spent_on, house_id, category, paid_by_partner_id, supplier_name, description, status")
      .eq("id", id)
      .maybeSingle(),
    openHouseOptions(supabase),
  ]);
  if (!e) notFound();
  if (e.status !== "active") redirect(`/dinero/${id}`);

  return (
    <div className="mx-auto w-full max-w-xl space-y-3">
      <header className="flex items-center justify-between">
        <IconLink href={`/dinero/${id}`} label="Cancelar y volver al gasto">
          <Icon name="back" size={20} />
        </IconLink>
        <h1 className="text-[15px] font-semibold">Editar gasto</h1>
        <span className="size-11" />
      </header>
      <EditExpenseForm
        houses={houses}
        today={bogotaToday()}
        expense={{
          id: e.id,
          amount: toPesos(e.amount).toString(),
          spentOn: e.spent_on,
          houseId: e.house_id,
          category: e.category,
          paidBy: e.paid_by_partner_id,
          supplier: e.supplier_name ?? "",
          description: e.description ?? "",
        }}
      />
    </div>
  );
}
