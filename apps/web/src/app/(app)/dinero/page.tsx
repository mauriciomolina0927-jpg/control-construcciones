import Link from "next/link";
import { HouseHeader } from "@/components/house-header";
import { Icon } from "@/components/icons";
import { Card, CategoryTile, Chip, Eyebrow, PageTitle } from "@/components/ui";
import { categoryStyle } from "@/lib/category-style";
import { dayHeading } from "@/lib/dates";
import { bogotaToday } from "@/lib/expenses";
import { requireMembership } from "@/lib/membership";
import { formatPesos, toPesos } from "@/lib/money";
import type { Stage } from "@/lib/stages";

type Row = {
  id: string;
  amount: number;
  spent_on: string;
  category: string;
  supplier_name: string | null;
  description: string | null;
  status: string;
  has_receipt: boolean;
  replaces_id: string | null;
  house: { name: string } | null;
  paid_by: { id: string; name: string } | null;
};

export default async function MoneyPage({ searchParams }: PageProps<"/dinero">) {
  const sp = await searchParams;
  const casa = typeof sp.casa === "string" ? sp.casa : undefined;
  const ver = typeof sp.ver === "string" ? sp.ver : "todos";
  const pago = typeof sp.pago === "string" ? sp.pago : undefined;
  const cat = typeof sp.cat === "string" ? sp.cat : undefined;
  const { supabase } = await requireMembership();

  let query = supabase
    .from("expenses")
    .select("id, amount, spent_on, category, supplier_name, description, status, has_receipt, replaces_id, house:houses (name), paid_by:partners (id, name)")
    .order("spent_on", { ascending: false })
    .order("created_at", { ascending: false })
    .limit(300);
  if (casa) query = query.eq("house_id", casa);
  if (pago) query = query.eq("paid_by_partner_id", pago);
  if (cat) query = query.eq("category", cat);
  if (ver === "sin-soporte") query = query.eq("status", "active").eq("has_receipt", false);
  else if (ver === "anulados") query = query.eq("status", "voided").neq("voided_reason", "Corregido por otro registro");
  else query = query.eq("status", "active");

  const [{ data: expenses }, { data: houses }, { data: partners }, { count: pending }] = await Promise.all([
    query,
    supabase.from("houses").select("id, name, stage, address").order("created_at"),
    supabase.from("partners").select("id, name").order("created_at"),
    supabase.from("expense_suggestions").select("id", { count: "exact", head: true }).eq("status", "pending"),
  ]);

  const house = (houses ?? []).find((h) => h.id === casa);
  const rows = (expenses ?? []) as unknown as Row[];
  const total = rows.reduce((sum, e) => sum + toPesos(e.amount), 0n);
  const today = bogotaToday();

  // Share of each category, biggest first, for the bar on top.
  const byCategory = new Map<string, bigint>();
  for (const r of rows) byCategory.set(r.category, (byCategory.get(r.category) ?? 0n) + toPesos(r.amount));
  const mix = [...byCategory].sort((a, b) => (b[1] > a[1] ? 1 : -1)).map(([name, sum]) => ({ name, sum, pct: total > 0n ? Number((sum * 1000n) / total) / 10 : 0 }));

  // Grouped by day.
  const days: { day: string; total: bigint; rows: Row[] }[] = [];
  for (const r of rows) {
    const last = days.at(-1);
    if (last?.day === r.spent_on) {
      last.rows.push(r);
      last.total += toPesos(r.amount);
    } else days.push({ day: r.spent_on, total: toPesos(r.amount), rows: [r] });
  }

  const link = (params: Record<string, string | undefined>) => {
    const merged = { casa, ver, pago, cat, ...params };
    const search = new URLSearchParams(Object.entries(merged).filter((e): e is [string, string] => !!e[1] && e[1] !== "todos"));
    const s = search.toString();
    return s ? `/dinero?${s}` : "/dinero";
  };
  const filters: { href: string; label: string; on: boolean }[] = [
    ...(house ? [] : [{ href: link({ casa: undefined }), label: "Todas las casas", on: !casa }]),
    ...(house ? [] : (houses ?? []).map((h) => ({ href: link({ casa: casa === h.id ? undefined : h.id }), label: h.name, on: casa === h.id }))),
    ...(partners ?? []).map((p) => ({ href: link({ pago: pago === p.id ? undefined : p.id }), label: `Pagó ${p.name}`, on: pago === p.id })),
    { href: link({ ver: ver === "sin-soporte" ? undefined : "sin-soporte" }), label: "Sin recibo", on: ver === "sin-soporte" },
    { href: link({ ver: ver === "anulados" ? undefined : "anulados" }), label: "Anulados", on: ver === "anulados" },
  ];

  return (
    <div className="mx-auto w-full max-w-3xl space-y-3 md:space-y-4">
      {house ? (
        <HouseHeader house={{ ...house, stage: house.stage as Stage }} active="gastos" />
      ) : (
        <PageTitle title="Dinero" subtitle="Todos los gastos, con su recibo y quién pagó." />
      )}

      {!!pending && (
        <Link href="/dinero/revisar" className="pulsable flex items-center gap-3 rounded-[22px] bg-accent-soft px-4 py-3 text-accent-ink">
          <Icon name="bot" size={20} />
          <span className="flex-1 text-sm font-medium">
            {pending === 1 ? "1 gasto de WhatsApp por revisar" : `${pending} gastos de WhatsApp por revisar`}
          </span>
          <Icon name="chevron" size={16} />
        </Link>
      )}

      <nav aria-label="Filtros" className="row-scroll -mx-4 flex gap-2 px-4 md:mx-0 md:flex-wrap md:px-0">
        {filters.map((f) => (
          <Link
            key={f.href + f.label}
            href={f.href}
            scroll={false}
            aria-current={f.on ? "true" : undefined}
            className={`pulsable flex min-h-10 shrink-0 items-center rounded-full px-3.5 text-[13px] font-medium whitespace-nowrap ${
              f.on ? "bg-foreground text-white" : "bg-white shadow-[0_0_0_1px_rgba(17,17,17,0.08)]"
            }`}
          >
            {f.label}
          </Link>
        ))}
        {cat && (
          <Link href={link({ cat: undefined })} className="flex min-h-10 shrink-0 items-center gap-1.5 rounded-full bg-foreground px-3.5 text-[13px] font-medium text-white">
            {cat}
            <Icon name="plus" size={14} className="rotate-45" />
          </Link>
        )}
      </nav>

      <Card className="space-y-3">
        <div>
          <p className="text-[13px] text-mute">
            {rows.length === 1 ? "1 gasto" : `${rows.length} gastos`}
            {ver === "anulados" ? " anulados" : ver === "sin-soporte" ? " sin recibo" : ""}
          </p>
          <p className={`mt-1.5 text-[30px] leading-none font-semibold tracking-[-0.045em] whitespace-nowrap ${ver === "anulados" ? "text-foreground/40 line-through" : ""}`}>
            {formatPesos(total)}
          </p>
        </div>
        {mix.length > 0 && ver !== "anulados" && (
          <>
            <div className="flex h-2.5 gap-0.5 overflow-hidden rounded-full">
              {mix.map((m) => (
                <span key={m.name} style={{ width: `${Math.max(m.pct, 1.5)}%`, background: categoryStyle(m.name).bar }} />
              ))}
            </div>
            <div className="flex flex-wrap gap-x-3 gap-y-1.5">
              {mix.slice(0, 6).map((m) => (
                <Link key={m.name} href={link({ cat: cat === m.name ? undefined : m.name })} scroll={false} className="flex items-center gap-1.5 text-xs text-mute">
                  <span className="size-2 rounded-[3px]" style={{ background: categoryStyle(m.name).bar }} />
                  {m.name} {m.pct.toLocaleString("es-CO", { maximumFractionDigits: 0 })} %
                </Link>
              ))}
            </div>
          </>
        )}
      </Card>

      {rows.length === 0 ? (
        <Card>
          <p className="py-6 text-center text-sm text-mute">No hay gastos con estos filtros.</p>
        </Card>
      ) : (
        <Card className="py-2">
          {days.map((d, di) => (
            <section key={d.day} className={di ? "mt-1 border-t border-line pt-3" : "pt-2"}>
              <div className="flex items-center justify-between pb-1">
                <Eyebrow>{dayHeading(d.day, today)}</Eyebrow>
                <span className="text-[13px] font-medium text-mute">{formatPesos(d.total)}</span>
              </div>
              <ul>
                {d.rows.map((e, i) => (
                  <li key={e.id} className={i ? "border-t border-line" : ""}>
                    <ExpenseRow e={e} showHouse={!casa && (houses?.length ?? 0) > 1} />
                  </li>
                ))}
              </ul>
            </section>
          ))}
        </Card>
      )}
    </div>
  );
}

function ExpenseRow({ e, showHouse }: { e: Row; showHouse: boolean }) {
  const voided = e.status === "voided";
  const sub = [e.category, showHouse ? e.house?.name : null, e.paid_by?.name].filter(Boolean).join(" · ");
  return (
    <Link href={`/dinero/${e.id}`} className={`flex items-center gap-3 py-3 ${voided ? "opacity-60" : ""}`}>
      <CategoryTile category={e.category} />
      <span className="min-w-0 flex-1">
        <span className="block truncate text-[15px] font-medium tracking-[-0.01em]">{e.supplier_name ?? e.description ?? e.category}</span>
        <span className="mt-0.5 flex flex-wrap items-center gap-1.5 text-[13px] text-mute">
          <span className="truncate">{sub}</span>
          {e.replaces_id && !voided && <Chip tone="accent" dot={false}>Editado</Chip>}
          {!e.has_receipt && !voided && <Chip tone="red" dot={false}>Sin recibo</Chip>}
        </span>
      </span>
      <span className={`shrink-0 text-[15px] font-semibold tracking-[-0.02em] whitespace-nowrap ${voided ? "line-through" : ""}`}>
        {formatPesos(toPesos(e.amount))}
      </span>
    </Link>
  );
}
