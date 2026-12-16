import Link from "next/link";
import { notFound } from "next/navigation";
import { Icon } from "@/components/icons";
import { Toast } from "@/components/toast";
import { Avatar, Card, CategoryTile, Chip, IconLink, LinkButton, Message } from "@/components/ui";
import { categoryStyle } from "@/lib/category-style";
import { longDate, momentLabel } from "@/lib/dates";
import { changesBetween, loadExpenseChain } from "@/lib/expense-history";
import { bogotaToday, KIND_LABELS, type ExpenseKind } from "@/lib/expenses";
import { requireMembership } from "@/lib/membership";
import { formatPesos, toPesos } from "@/lib/money";
import { undoCorrection } from "../../gastos/actions";
import { AddReceiptForm, VoidForm } from "./forms";

export default async function ExpensePage({ params, searchParams }: PageProps<"/dinero/[id]">) {
  const { id } = await params;
  const { aviso } = await searchParams;
  const { supabase, membership, user } = await requireMembership();

  const { data: e } = await supabase
    .from("expenses")
    .select(
      "id, amount, spent_on, kind, category, supplier_name, description, status, voided_reason, has_receipt, replaces_id, source, created_at, house:houses (id, name, stage), paid_by:partners (name)",
    )
    .eq("id", id)
    .maybeSingle();
  if (!e) notFound();

  const [chain, { data: newer }, { data: people }] = await Promise.all([
    loadExpenseChain(supabase, id),
    supabase.from("expenses").select("id").eq("replaces_id", id).maybeSingle(),
    supabase.from("partners").select("name, user_id"),
  ]);
  // The receipt belongs to the whole chain: an edited expense keeps the photo of the first version.
  const { data: files } = await supabase
    .from("attachments")
    .select("storage_path, mime_type")
    .eq("owner_type", "expense")
    .in(
      "owner_id",
      chain.map((v) => v.id),
    )
    .order("created_at");
  const receipts = await Promise.all(
    (files ?? []).map(async (f) => {
      const { data } = await supabase.storage.from("receipts").createSignedUrl(f.storage_path, 10 * 60);
      return { url: data?.signedUrl, mime: f.mime_type as string };
    }),
  );

  const today = bogotaToday();
  const house = e.house as unknown as { id: string; name: string; stage: string };
  const paidBy = e.paid_by as unknown as { name: string } | null;
  const canEdit = (membership?.role === "admin" || membership?.role === "partner") && house.stage !== "settled";
  const active = e.status === "active";
  const amount = toPesos(e.amount);
  const nameOf = (userId: string | null) => {
    if (!userId) return "Alguien";
    if (userId === user.id) return "Tú";
    return people?.find((p) => p.user_id === userId)?.name ?? "El administrador";
  };

  // History, newest first: each correction compared with the version before it, then how it started.
  const history = chain.map((v, i) => {
    const before = chain[i + 1];
    if (!before) {
      return {
        key: v.id,
        icon: v.source === "whatsapp" ? ("bot" as const) : ("plus" as const),
        who: nameOf(v.createdBy),
        what: v.source === "whatsapp" ? "lo registró por WhatsApp" : "lo registró",
        changes: [],
        start: formatPesos(v.amount),
        note: null,
        when: momentLabel(v.createdAt, today),
      };
    }
    return {
      key: v.id,
      icon: "pen" as const,
      who: nameOf(v.createdBy),
      what: v.note === "Se deshizo el cambio anterior" ? "deshizo el cambio anterior" : "lo editó",
      changes: changesBetween(before, v, formatPesos, longDate),
      start: null,
      note: v.note === "Se deshizo el cambio anterior" ? null : v.note,
      when: momentLabel(v.createdAt, today),
    };
  });
  const lastChange = chain.length > 1 ? changesBetween(chain[1]!, chain[0]!, formatPesos, longDate) : [];

  const notice =
    aviso === "corregido"
      ? { title: "Gasto editado", detail: lastChange.map((c) => `${c.before} → ${c.after}`).join(" · ") || undefined, undo: true }
      : aviso === "deshecho"
        ? { title: "Cambio deshecho", detail: `Volvió a ${formatPesos(amount)}`, undo: false }
        : aviso === "guardado"
          ? { title: "Gasto guardado", detail: formatPesos(amount), undo: false }
          : aviso === "anulado"
            ? { title: "Gasto anulado", detail: "Ya no cuenta en la casa", undo: false }
            : null;

  return (
    <div className="mx-auto w-full max-w-xl space-y-3 pb-24 md:pb-0">
      <header className="flex items-center justify-between">
        <IconLink href={`/dinero?casa=${house.id}`} label="Volver a Dinero">
          <Icon name="back" size={20} />
        </IconLink>
        <p className="text-[15px] font-semibold">Gasto</p>
        <span className="size-11" />
      </header>

      {aviso === "sin-foto" && <Message>El gasto quedó guardado, pero la foto no subió. Agrégala abajo.</Message>}
      {aviso === "no-deshecho" && <Message>No pudimos deshacer el cambio. Intenta de nuevo.</Message>}

      {!active && (
        <div className="flex items-center justify-between gap-3 rounded-2xl bg-[#fdecea] px-4 py-3 text-sm text-red-800">
          <span>{newer ? "Esta es una versión anterior: el gasto se editó." : `Anulado: ${e.voided_reason}`}</span>
          {newer && (
            <Link href={`/dinero/${newer.id}`} className="shrink-0 font-semibold underline">
              Ver la actual
            </Link>
          )}
        </div>
      )}

      <Card className="space-y-4">
        <div className="flex items-start gap-4">
          <div className="min-w-0 flex-1">
            <CategoryTile category={e.category} size={44} />
            <h1 className="mt-3 text-xl font-semibold tracking-[-0.025em]">{e.supplier_name ?? e.category}</h1>
            <p className={`mt-2 text-[38px] leading-none font-semibold tracking-[-0.045em] whitespace-nowrap ${active ? "" : "text-foreground/40 line-through"}`}>
              {formatPesos(amount)}
            </p>
          </div>
          {receipts[0]?.url && receipts[0].mime !== "application/pdf" ? (
            <a href={receipts[0].url} target="_blank" rel="noreferrer" className="block shrink-0 -rotate-3" aria-label="Ver la foto del recibo">
              {/* eslint-disable-next-line @next/next/no-img-element -- short-lived signed URL from private storage */}
              <img src={receipts[0].url} alt="" className="h-[104px] w-[84px] rounded-xl object-cover shadow-[0_0_0_1px_rgba(17,17,17,0.08),0_6px_14px_-8px_rgba(17,17,17,0.3)]" />
            </a>
          ) : (
            receipts.length === 0 && (
              <span className="grid h-[104px] w-[84px] shrink-0 place-items-center rounded-xl border-2 border-dashed border-foreground/10 text-center text-xs text-mute">
                <span>
                  <Icon name="camera" size={20} className="mx-auto mb-1" />
                  Sin recibo
                </span>
              </span>
            )
          )}
        </div>
        <div className="flex flex-wrap gap-1.5">
          <Chip dot={false}>{house.name}</Chip>
          <span className="inline-flex items-center rounded-full px-2 py-0.5 text-xs font-medium" style={{ background: categoryStyle(e.category).bg, color: categoryStyle(e.category).fg }}>
            {e.category}
          </span>
          <Chip dot={false}>{longDate(e.spent_on)}</Chip>
          <Chip dot={false}>{KIND_LABELS[e.kind as ExpenseKind]}</Chip>
        </div>
        <div className="grid grid-cols-2 gap-3 border-t border-line pt-4">
          <div className="flex items-center gap-2.5">
            <Avatar name={paidBy?.name ?? "?"} dark />
            <div className="min-w-0">
              <p className="text-xs text-mute">Pagó</p>
              <p className="text-sm font-medium">{paidBy?.name}</p>
            </div>
          </div>
          <div className="flex items-center gap-2.5">
            <span className="grid size-8 shrink-0 place-items-center rounded-full bg-soft text-foreground/70">
              <Icon name="store" size={15} />
            </span>
            <div className="min-w-0">
              <p className="text-xs text-mute">Proveedor</p>
              <p className="truncate text-sm font-medium">{e.supplier_name ?? "Sin proveedor"}</p>
            </div>
          </div>
        </div>
        {e.description && <p className="rounded-xl bg-soft px-3 py-2.5 text-sm text-foreground/80">{e.description}</p>}
      </Card>

      <Card>
        <div className="mb-3 flex items-center justify-between">
          <h2 className="text-base font-semibold tracking-[-0.02em]">Historial</h2>
          <span className="text-[13px] text-mute">{chain.length === 1 ? "Sin cambios" : chain.length === 2 ? "1 cambio" : `${chain.length - 1} cambios`}</span>
        </div>
        <ol>
          {history.map((h, i) => (
            <li key={h.key} className="flex gap-3">
              <div className="flex flex-col items-center">
                <span className={`grid size-7 shrink-0 place-items-center rounded-full ${h.icon === "pen" ? "bg-accent-soft text-accent-ink" : "bg-soft text-mute"}`}>
                  <Icon name={h.icon} size={14} />
                </span>
                {i < history.length - 1 && <span className="my-1 w-0.5 flex-1 bg-line" />}
              </div>
              <div className={`min-w-0 flex-1 ${i < history.length - 1 ? "pb-4" : ""}`}>
                <p className="text-sm">
                  <b className="font-semibold">{h.who}</b> {h.what}
                </p>
                {h.changes.map((c) => (
                  <p key={c.label} className="mt-1.5 flex flex-wrap items-center gap-x-2 gap-y-1 text-sm">
                    <span className="text-mute">{c.label}</span>
                    <s className="text-foreground/40">{c.before}</s>
                    <Icon name="chevron" size={13} className="text-foreground/30" />
                    <b className="font-semibold">{c.after}</b>
                  </p>
                ))}
                {h.note && <p className="mt-2 rounded-[10px] bg-soft px-2.5 py-2 text-[13px] text-foreground/80">“{h.note}”</p>}
                <p className="mt-1 text-xs text-mute">
                  {h.when}
                  {h.start ? ` · ${h.start}` : ""}
                </p>
              </div>
            </li>
          ))}
        </ol>
      </Card>

      {receipts.length > 0 && (
        <Card className="space-y-3">
          <h2 className="text-base font-semibold tracking-[-0.02em]">Recibo</h2>
          {receipts.map((r, i) =>
            !r.url ? null : r.mime === "application/pdf" ? (
              <a key={i} href={r.url} target="_blank" rel="noreferrer" className="block text-sm font-semibold underline">
                Abrir PDF
              </a>
            ) : (
              <a key={i} href={r.url} target="_blank" rel="noreferrer">
                {/* eslint-disable-next-line @next/next/no-img-element -- short-lived signed URL from private storage */}
                <img src={r.url} alt="Foto del recibo" className="max-h-96 w-full rounded-xl object-contain" />
              </a>
            ),
          )}
        </Card>
      )}
      {canEdit && active && !e.has_receipt && (
        <Card className="space-y-3">
          <h2 className="text-base font-semibold tracking-[-0.02em]">Agregar el recibo</h2>
          <AddReceiptForm id={e.id} />
        </Card>
      )}

      {canEdit && active && (
        <div className="fixed inset-x-4 bottom-[calc(98px+env(safe-area-inset-bottom))] z-30 flex gap-2.5 md:static md:inset-auto md:pt-2">
          <VoidForm id={e.id} />
          <LinkButton href={`/dinero/${e.id}/editar`} className="flex-1">
            <Icon name="pen" size={18} />
            Editar gasto
          </LinkButton>
        </div>
      )}

      {notice && (
        <Toast
          key={aviso as string}
          raised={canEdit && active}
          title={notice.title}
          detail={notice.detail}
          action={
            notice.undo && canEdit ? (
              <form action={undoCorrection}>
                <input type="hidden" name="id" value={e.id} />
                <button className="pulsable flex min-h-11 items-center gap-1.5 rounded-xl bg-white/15 px-3 text-[13px] font-semibold">
                  <Icon name="undo" size={15} />
                  Deshacer
                </button>
              </form>
            ) : undefined
          }
        />
      )}
    </div>
  );
}
