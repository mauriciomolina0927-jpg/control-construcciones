"use client";

import { useActionState, useState } from "react";
import { Icon } from "@/components/icons";
import { Avatar, Button, Card, Field, Message, Select } from "@/components/ui";
import { categoryStyle } from "@/lib/category-style";
import { CATEGORIES } from "@/lib/expenses";
import type { HouseOption } from "@/lib/houses";
import { correctExpense, type ActionState } from "../../../gastos/actions";

type Editable = {
  id: string;
  amount: string;
  spentOn: string;
  houseId: string;
  category: string;
  paidBy: string;
  supplier: string;
  description: string;
};

const group = (digits: string) => digits.replace(/\D/g, "").replace(/^0+(?=\d)/, "").replace(/\B(?=(\d{3})+(?!\d))/g, ".");
const pesos = (digits: string) => (digits ? `$ ${group(digits)}` : "$ 0");

export function EditExpenseForm({ expense, houses, today }: { expense: Editable; houses: HouseOption[]; today: string }) {
  const [state, action, pending] = useActionState<ActionState, FormData>(correctExpense, {});
  const [amount, setAmount] = useState(group(expense.amount));
  const [category, setCategory] = useState(expense.category);
  const [houseId, setHouseId] = useState(expense.houseId);
  const [paidBy, setPaidBy] = useState(expense.paidBy);
  const partners = houses.find((h) => h.id === houseId)?.partners ?? [];

  const before = BigInt(expense.amount);
  const now = BigInt(amount.replace(/\D/g, "") || "0");
  const diff = now - before;

  return (
    <form action={action} className="space-y-3">
      <input type="hidden" name="id" value={expense.id} />
      <input type="hidden" name="category" value={category} />

      <Card className="text-center">
        <label htmlFor="amount" className="text-xs font-semibold tracking-[0.06em] text-mute uppercase">
          Monto
        </label>
        <div className="mt-1.5 flex items-baseline justify-center gap-1">
          <span className="text-[28px] font-medium text-foreground/30">$</span>
          <input
            id="amount"
            name="amount"
            inputMode="numeric"
            autoComplete="off"
            value={amount}
            onChange={(e) => setAmount(group(e.target.value))}
            required
            className="w-full max-w-[260px] bg-transparent text-[44px] leading-none font-semibold tracking-[-0.045em] outline-none"
          />
        </div>
        <p className="mt-2 inline-flex min-h-6 flex-wrap items-center justify-center gap-2 text-[13px] text-mute">
          {diff === 0n ? "Toca el número para cambiarlo" : <>Antes <s>{pesos(expense.amount)}</s></>}
          {diff !== 0n && (
            <span className={`rounded-full px-2 py-0.5 text-xs font-semibold ${diff < 0n ? "bg-[#e8f5ec] text-green-700" : "bg-[#fdecea] text-red-700"}`}>
              {diff < 0n ? "−" : "+"} {pesos((diff < 0n ? -diff : diff).toString())}
            </span>
          )}
        </p>
      </Card>

      <Card className="space-y-4">
        <fieldset className="min-w-0">
          <legend className="mb-2 text-[13px] font-medium text-mute">Categoría</legend>
          <div className="row-scroll -mx-5 flex gap-2 px-5 pb-1">
            {CATEGORIES.map((c) => {
              const s = categoryStyle(c.name);
              const on = c.name === category;
              return (
                <button
                  type="button"
                  key={c.name}
                  aria-pressed={on}
                  onClick={() => setCategory(c.name)}
                  className={`pulsable flex min-h-10 shrink-0 items-center gap-1.5 rounded-full py-2 pr-3.5 pl-2 text-[13px] font-medium whitespace-nowrap ${
                    on ? "bg-foreground text-white" : "bg-white shadow-[0_0_0_1px_rgba(17,17,17,0.08)]"
                  }`}
                >
                  <span className="grid size-6 place-items-center rounded-full" style={on ? undefined : { background: s.bg, color: s.fg }}>
                    <Icon name={s.icon} size={14} />
                  </span>
                  {c.name}
                </button>
              );
            })}
          </div>
        </fieldset>

        <div className="grid grid-cols-2 gap-3">
          <Field label="Fecha" name="spent_on" type="date" defaultValue={expense.spentOn} max={today} required />
          {houses.length === 1 ? (
            <div>
              <span className="mb-1.5 block text-[13px] font-medium text-mute">Casa</span>
              <p className="rounded-2xl bg-soft px-4 py-3.5">{houses[0]!.name}</p>
              <input type="hidden" name="house_id" value={houses[0]!.id} />
            </div>
          ) : (
            <Select label="Casa" name="house_id" value={houseId} onChange={(e) => setHouseId(e.target.value)} required>
              {houses.map((h) => (
                <option key={h.id} value={h.id}>
                  {h.name}
                </option>
              ))}
            </Select>
          )}
        </div>

        <fieldset className="min-w-0">
          <legend className="mb-2 text-[13px] font-medium text-mute">¿Quién pagó?</legend>
          <div className="flex gap-2">
            {partners.map((p) => (
              <label
                key={p.id}
                className="pulsable flex min-h-12 flex-1 items-center justify-center gap-2 rounded-2xl bg-white px-3 shadow-[0_0_0_1px_rgba(17,17,17,0.08)] has-checked:bg-foreground has-checked:text-white has-checked:shadow-none"
              >
                <input type="radio" name="paid_by" value={p.id} checked={paidBy === p.id} onChange={() => setPaidBy(p.id)} className="sr-only" required />
                <Avatar name={p.name} size={24} />
                {p.name}
              </label>
            ))}
          </div>
        </fieldset>

        <Field label="Proveedor" name="supplier" defaultValue={expense.supplier} placeholder="Ferretería" />
        <Field label="Nota del gasto" name="description" defaultValue={expense.description} placeholder="Opcional" />
      </Card>

      <Card className="space-y-3">
        <Field label="¿Por qué el cambio? (opcional)" name="note" maxLength={300} placeholder="La factura decía otro valor" />
        <Message>{state.error}</Message>
        <Button disabled={pending}>{pending ? "Guardando…" : "Guardar cambios"}</Button>
        <p className="text-center text-xs text-mute">Lo anterior queda en el historial y puedes deshacerlo.</p>
      </Card>
    </form>
  );
}
