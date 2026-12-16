"use client";

import { useActionState, useRef, useState } from "react";
import { Icon } from "@/components/icons";
import { ReceiptInput } from "@/components/receipt-input";
import { Button, Field, Message } from "@/components/ui";
import { addReceipt, voidExpense, type ActionState } from "../../gastos/actions";

export function AddReceiptForm({ id }: { id: string }) {
  const [state, action, pending] = useActionState<ActionState, FormData>(addReceipt, {});
  const [busy, setBusy] = useState(false);
  return (
    <form action={action} className="space-y-3">
      <input type="hidden" name="id" value={id} />
      <ReceiptInput onBusyChange={setBusy} />
      <Message>{state.error}</Message>
      <Message tone="info">{state.ok}</Message>
      <Button tone="secondary" disabled={pending || busy}>
        {pending ? "Subiendo…" : "Guardar recibo"}
      </Button>
    </form>
  );
}

/** Trash button that opens a sheet asking why the expense is voided. */
export function VoidForm({ id }: { id: string }) {
  const [state, action, pending] = useActionState<ActionState, FormData>(voidExpense, {});
  const dialog = useRef<HTMLDialogElement>(null);
  return (
    <>
      <button
        type="button"
        aria-label="Anular gasto"
        onClick={() => dialog.current?.showModal()}
        className="pulsable grid size-12 shrink-0 place-items-center rounded-2xl bg-white text-red-700 shadow-[0_0_0_1px_rgba(17,17,17,0.08)] md:w-auto md:px-5"
      >
        <span className="flex items-center gap-2 text-[15px] font-semibold">
          <Icon name="trash" size={19} />
          <span className="hidden md:inline">Anular</span>
        </span>
      </button>
      <dialog
        ref={dialog}
        aria-label="Anular gasto"
        className="m-0 mt-auto w-full max-w-none rounded-t-[28px] bg-white p-0 backdrop:bg-black/40 md:m-auto md:max-w-md md:rounded-[28px]"
      >
        <form action={action} className="space-y-4 p-5 pb-[calc(20px+env(safe-area-inset-bottom))]">
          <span className="mx-auto block h-1.5 w-10 rounded-full bg-foreground/15 md:hidden" />
          <div>
            <h2 className="text-lg font-semibold tracking-[-0.02em]">¿Anular este gasto?</h2>
            <p className="mt-1 text-sm text-mute">Deja de contar en la casa, pero queda en el historial. Si solo un dato está mal, mejor edítalo.</p>
          </div>
          <input type="hidden" name="id" value={id} />
          <Field label="¿Por qué se anula?" name="reason" placeholder="Quedó repetido" required />
          <Message>{state.error}</Message>
          <div className="flex gap-2">
            <Button type="button" tone="secondary" onClick={() => dialog.current?.close()}>
              Cancelar
            </Button>
            <Button disabled={pending} className="bg-red-700">
              {pending ? "Anulando…" : "Anular"}
            </Button>
          </div>
        </form>
      </dialog>
    </>
  );
}
