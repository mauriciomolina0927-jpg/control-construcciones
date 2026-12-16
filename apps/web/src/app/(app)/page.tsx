import Link from "next/link";
import { Icon, type IconName } from "@/components/icons";
import { Avatar, Card, CategoryTile, Chip, Eyebrow, Kpi, LinkButton } from "@/components/ui";
import { dayHeading } from "@/lib/dates";
import { bogotaToday, spentByMonth } from "@/lib/expenses";
import { loadHouseFinance } from "@/lib/houses";
import { requireMembership } from "@/lib/membership";
import { formatPesos, toPesos } from "@/lib/money";
import { STAGE_LABELS, type Stage } from "@/lib/stages";

const LONG_DATE = new Intl.DateTimeFormat("es-CO", { timeZone: "America/Bogota", weekday: "long", day: "numeric", month: "long" });

/** Percent of a over b with one decimal, for widths. */
const pct = (a: bigint, b: bigint) => (b > 0n ? Number((a * 1000n) / b) / 10 : 0);

export default async function HomePage({ searchParams }: PageProps<"/">) {
  const { casa } = await searchParams;
  const { supabase, membership } = await requireMembership();
  const today = bogotaToday();

  // Explicit foreign keys: sale_payments links houses and sales, so "sales" alone would be ambiguous.
  const [{ data: houses }, { count: toReview }] = await Promise.all([
    supabase
      .from("houses")
      .select(
        "id, name, stage, expected_price, sales!sales_organization_id_house_id_fkey (agreed_price, status), sale_payments!sale_payments_organization_id_house_id_fkey (amount, status)",
      )
      .neq("stage", "settled")
      .order("created_at"),
    supabase.from("expense_suggestions").select("id", { count: "exact", head: true }).eq("status", "pending"),
  ]);

  type HouseRow = {
    id: string;
    name: string;
    stage: Stage;
    expected_price: number | null;
    sales: { agreed_price: number; status: string }[];
    sale_payments: { amount: number; status: string }[];
  };
  const list = (houses ?? []) as unknown as HouseRow[];
  // The house on screen: the one picked, else the first under construction, else the first open one.
  const current = list.find((h) => h.id === casa) ?? list.find((h) => h.stage === "construction") ?? list[0];
  const date = LONG_DATE.format(new Date());

  if (!current) {
    return (
      <div className="mx-auto w-full max-w-xl space-y-4">
        <Eyebrow>{date}</Eyebrow>
        <Card className="space-y-3 text-center">
          <p className="text-lg font-semibold">Todavía no hay casas activas</p>
          <p className="text-sm text-mute">Cuando crees una casa, aquí verás cómo va la plata.</p>
          {membership?.role === "admin" && <LinkButton href="/casas/nueva">Crear casa</LinkButton>}
        </Card>
      </div>
    );
  }

  const sale = current.sales.find((s) => s.status !== "cancelled");
  const price = sale ? toPesos(sale.agreed_price) : toPesos(current.expected_price);
  const received = current.sale_payments.filter((p) => p.status === "active").reduce((sum, p) => sum + toPesos(p.amount), 0n);

  const [finance, { data: expenses }] = await Promise.all([
    loadHouseFinance(supabase, current.id, price > 0n ? price : null),
    supabase
      .from("expenses")
      .select("id, amount, spent_on, category, supplier_name, description, has_receipt, replaces_id, paid_by:partners (name)")
      .eq("house_id", current.id)
      .eq("status", "active")
      .order("spent_on", { ascending: false })
      .order("created_at", { ascending: false })
      .limit(400),
  ]);

  type ExpenseRow = NonNullable<typeof expenses>[number] & { paid_by: { name: string } | null };
  const spent = (expenses ?? []) as unknown as ExpenseRow[];
  const byMonth = spentByMonth(
    spent.map((e) => ({ amount: toPesos(e.amount), spentOn: e.spent_on })),
    today,
  );
  const thisMonth = byMonth.at(-1)!;
  const thisMonthCount = spent.filter((e) => e.spent_on.startsWith(thisMonth.key)).length;
  const tallest = byMonth.reduce((max, m) => (m.total > max ? m.total : max), 1n);

  const s = finance.settlement;
  const invested = s.totalCapital + s.totalSaleCosts;
  const profit = price - invested;
  const names = new Map(finance.partners.map((p) => [p.id, p.name]));
  const projectedEach = finance.projected?.partners.map((p) => ({ name: names.get(p.partnerId) ?? "", profit: p.profit })) ?? [];
  const toCollect = sale ? toPesos(sale.agreed_price) - received : 0n;
  const contributions = s.partners
    .map((p) => ({ id: p.partnerId, name: names.get(p.partnerId) ?? "Socio", contributed: p.contributed }))
    .sort((a, b) => (b.contributed > a.contributed ? 1 : -1));

  type Pending = { key: string; icon: IconName; tone: string; title: string; detail: string; href: string };
  const pending: Pending[] = [];
  if (toReview) {
    pending.push({
      key: "bot",
      icon: "bot",
      tone: "bg-accent-soft text-accent-ink",
      title: toReview === 1 ? "1 gasto del bot por revisar" : `${toReview} gastos del bot por revisar`,
      detail: "Llegaron por WhatsApp y no cuentan hasta confirmarlos",
      href: "/dinero/revisar",
    });
  }
  const noReceipt = spent.filter((e) => !e.has_receipt);
  if (noReceipt.length) {
    pending.push({
      key: "receipts",
      icon: "camera",
      tone: "bg-[#fdecea] text-red-700",
      title: noReceipt.length === 1 ? "1 gasto sin recibo" : `${noReceipt.length} gastos sin recibo`,
      detail: `${formatPesos(noReceipt.reduce((sum, e) => sum + toPesos(e.amount), 0n))} sin foto del soporte`,
      href: `/dinero?casa=${current.id}&ver=sin-soporte`,
    });
  }
  for (const p of s.partners.filter((p) => p.balance > 0n)) {
    pending.push({
      key: p.partnerId,
      icon: "coins",
      tone: "bg-[#fdf3e1] text-amber-800",
      title: `A ${names.get(p.partnerId)} le deben ${formatPesos(p.balance)}`,
      detail: "Plata de la venta que recibió otro socio",
      href: `/casas/${current.id}/liquidacion`,
    });
  }

  const hero = (
    <section className="flex flex-col gap-4 rounded-[26px] bg-foreground p-5 text-white shadow-[0_18px_40px_-20px_rgba(17,17,17,0.6)] md:p-6">
      <div className="flex items-center justify-between gap-3">
        <p className="text-xs font-semibold tracking-[0.06em] text-white/60 uppercase">{price > 0n ? (profit >= 0n ? "Utilidad esperada" : "Pérdida esperada") : "Invertido en la casa"}</p>
        <span className="inline-flex items-center gap-1.5 rounded-full bg-white/10 px-2 py-0.5 text-xs font-medium text-white/85">
          <span className="size-1.5 rounded-full bg-accent" />
          {STAGE_LABELS[current.stage]}
        </span>
      </div>
      <div>
        <p className={`text-[clamp(2.1rem,11vw,3rem)] leading-none font-semibold tracking-[-0.045em] whitespace-nowrap ${profit < 0n && price > 0n ? "text-[#ff9a72]" : ""}`}>
          {formatPesos(price > 0n ? (profit < 0n ? -profit : profit) : invested)}
        </p>
        <p className="mt-2 text-sm text-white/60">
          {price === 0n
            ? "Pon el precio esperado de la casa para ver cuánto quedaría."
            : profit >= 0n && projectedEach.length
              ? `${projectedEach.map((p) => `${formatPesos(p.profit)} para ${p.name}`).join(" y ")}, después de devolver lo que cada uno puso.`
              : "Lo invertido supera el precio. Cada socio pierde en proporción a lo que puso."}
        </p>
      </div>
      {price > 0n && (
        <div>
          <div className="flex h-3.5 gap-0.5 overflow-hidden rounded-full bg-white/10">
            <span className="bg-white" style={{ width: `${Math.min(100, pct(invested, price))}%` }} />
            {profit > 0n && <span className="bg-accent" style={{ width: `${pct(profit, price)}%` }} />}
          </div>
          <p className="mt-2 text-xs text-white/50">
            {sale ? "Precio pactado" : "Precio esperado"} {formatPesos(price)}
          </p>
        </div>
      )}
      <div className="grid grid-cols-2 gap-3 border-t border-white/10 pt-4">
        <div>
          <p className="flex items-center gap-1.5 text-xs text-white/55">
            <span className="size-2 rounded-[3px] bg-white" />
            Invertido
          </p>
          <p className="mt-1 text-[15px] font-semibold tracking-[-0.02em] whitespace-nowrap">{formatPesos(invested)}</p>
        </div>
        <div>
          <p className="flex items-center gap-1.5 text-xs text-white/55">
            <span className="size-2 rounded-[3px] bg-accent" />
            {sale ? "Recibido del comprador" : "Queda si se vende"}
          </p>
          <p className="mt-1 text-[15px] font-semibold tracking-[-0.02em] whitespace-nowrap">{formatPesos(sale ? received : profit > 0n ? profit : 0n)}</p>
        </div>
      </div>
    </section>
  );

  const kpis = (
    <div className="grid grid-cols-2 gap-3">
      <Link href={`/dinero?casa=${current.id}`} className="pulsable block">
        <Kpi label="Gastado este mes" value={formatPesos(thisMonth.total)} foot={thisMonthCount === 1 ? "1 gasto" : `${thisMonthCount} gastos`}>
          <div className="flex h-9 items-end gap-1" aria-hidden="true">
            {byMonth.map((m, i) => (
              <span
                key={m.key}
                className={`flex-1 rounded-[4px] ${i === byMonth.length - 1 ? "bg-accent" : "bg-foreground/12"}`}
                style={{ height: `${Math.max(8, Number((m.total * 100n) / tallest))}%` }}
              />
            ))}
          </div>
        </Kpi>
      </Link>
      {sale ? (
        <Link href={`/ventas/${current.id}`} className="pulsable block">
          <Kpi label="Por cobrar" value={formatPesos(toCollect > 0n ? toCollect : 0n)} foot={`Recibido ${formatPesos(received)}`}>
            <div className="flex h-9 items-center gap-1" aria-hidden="true">
              <span className="h-2 rounded-full bg-green-700" style={{ flex: Math.max(1, pct(received, price)) }} />
              <span className="h-2 rounded-full bg-foreground/10" style={{ flex: Math.max(1, 100 - pct(received, price)) }} />
            </div>
          </Kpi>
        </Link>
      ) : (
        <Link href={`/dinero?casa=${current.id}&ver=sin-soporte`} className="pulsable block">
          <Kpi label="Gastos sin recibo" value={String(noReceipt.length)} foot={noReceipt.length ? "Falta la foto del soporte" : "Todo tiene soporte"}>
            <div className="flex h-9 items-center gap-1" aria-hidden="true">
              <span className="h-2 rounded-full bg-green-700" style={{ flex: Math.max(1, spent.length - noReceipt.length) }} />
              {noReceipt.length > 0 && <span className="h-2 rounded-full bg-red-600" style={{ flex: noReceipt.length }} />}
            </div>
          </Kpi>
        </Link>
      )}
    </div>
  );

  const partnersCard = (
    <Card className="space-y-4">
      <div className="flex items-center justify-between">
        <h2 className="text-base font-semibold tracking-[-0.02em]">Plata de los socios</h2>
        <Link href={`/casas/${current.id}/liquidacion`} className="flex items-center gap-0.5 text-[13px] font-medium text-mute">
          Reparto <Icon name="chevron" size={13} />
        </Link>
      </div>
      {s.totalCapital > 0n ? (
        <>
          <div className="flex h-2.5 gap-0.5 overflow-hidden rounded-full">
            {contributions.map((c, i) => (
              <span key={c.id} className={i === 0 ? "bg-foreground" : i === 1 ? "bg-[#c9c9c4]" : "bg-accent"} style={{ width: `${pct(c.contributed, s.totalCapital)}%` }} />
            ))}
          </div>
          <div className="grid grid-cols-2 gap-3">
            {contributions.map((c, i) => (
              <div key={c.id} className="flex items-start gap-2.5">
                <Avatar name={c.name} dark={i === 0} />
                <div className="min-w-0">
                  <p className="text-[13px] text-mute">{c.name} puso</p>
                  <p className="mt-0.5 text-[15px] font-semibold tracking-[-0.02em] whitespace-nowrap">{formatPesos(c.contributed)}</p>
                  <p className="text-xs text-mute">{Math.round(pct(c.contributed, s.totalCapital))} %</p>
                </div>
              </div>
            ))}
          </div>
          <p className="text-[13px] leading-relaxed text-mute">Lo que paga cada socio cuenta como su aporte. Al vender, primero se devuelve lo que cada uno puso y después la utilidad se reparte según el acuerdo.</p>
        </>
      ) : (
        <p className="text-sm text-mute">Todavía no hay aportes en esta casa.</p>
      )}
    </Card>
  );

  const pendingCard = (
    <Card className="pb-2">
      <div className="mb-1 flex items-center justify-between">
        <h2 className="text-base font-semibold tracking-[-0.02em]">Pendiente</h2>
        {pending.length > 0 && <span className="grid h-6 min-w-6 place-items-center rounded-full bg-foreground px-2 text-xs font-semibold text-white">{pending.length}</span>}
      </div>
      {pending.length === 0 && (
        <p className="flex items-center gap-2 py-3 text-sm text-mute">
          <Icon name="check" size={16} className="text-green-700" />
          Nada pendiente. Todo está al día.
        </p>
      )}
      <ul>
        {pending.map((p, i) => (
          <li key={p.key} className={i ? "border-t border-line" : ""}>
            <Link href={p.href} className="flex items-center gap-3 py-3">
              <span className={`grid size-10 shrink-0 place-items-center rounded-xl ${p.tone}`}>
                <Icon name={p.icon} size={18} />
              </span>
              <span className="min-w-0 flex-1">
                <span className="block text-[15px] font-medium">{p.title}</span>
                <span className="mt-0.5 block text-[13px] text-mute">{p.detail}</span>
              </span>
              <Icon name="chevron" size={16} className="shrink-0 text-foreground/30" />
            </Link>
          </li>
        ))}
      </ul>
    </Card>
  );

  const latestCard = (
    <Card className="pb-2">
      <div className="mb-1 flex items-center justify-between">
        <h2 className="text-base font-semibold tracking-[-0.02em]">Últimos gastos</h2>
        <Link href={`/dinero?casa=${current.id}`} className="flex items-center gap-0.5 text-[13px] font-medium text-mute">
          Ver todo <Icon name="chevron" size={13} />
        </Link>
      </div>
      {spent.length === 0 && <p className="py-3 text-sm text-mute">Todavía no hay gastos en esta casa.</p>}
      <ul>
        {spent.slice(0, 5).map((e, i) => (
          <li key={e.id} className={i ? "border-t border-line" : ""}>
            <Link href={`/dinero/${e.id}`} className="flex items-center gap-3 py-3">
              <CategoryTile category={e.category} />
              <span className="min-w-0 flex-1">
                <span className="block truncate text-[15px] font-medium tracking-[-0.01em]">{e.supplier_name ?? e.description ?? e.category}</span>
                <span className="mt-0.5 flex flex-wrap items-center gap-1.5 text-[13px] text-mute">
                  {dayHeading(e.spent_on, today)} · {e.paid_by?.name}
                  {e.replaces_id && <Chip tone="accent" dot={false}>Editado</Chip>}
                  {!e.has_receipt && <Chip tone="red" dot={false}>Sin recibo</Chip>}
                </span>
              </span>
              <span className="shrink-0 text-[15px] font-semibold tracking-[-0.02em] whitespace-nowrap">{formatPesos(toPesos(e.amount))}</span>
            </Link>
          </li>
        ))}
      </ul>
    </Card>
  );

  return (
    <>
      <header className="flex items-end justify-between gap-4">
        <div className="min-w-0">
          <Eyebrow>{date}</Eyebrow>
          <h1 className="mt-1 text-[30px] leading-none font-semibold tracking-[-0.045em] md:text-[36px]">{current.name}</h1>
        </div>
      </header>

      {list.length > 1 && (
        <nav aria-label="Casas" className="row-scroll -mx-4 flex gap-2 px-4 md:mx-0 md:px-0">
          {list.map((h) => (
            <Link
              key={h.id}
              href={`/?casa=${h.id}`}
              aria-current={h.id === current.id ? "true" : undefined}
              className={`pulsable flex min-h-10 shrink-0 items-center rounded-full px-3.5 text-[13px] font-medium ${
                h.id === current.id ? "bg-foreground text-white" : "bg-white shadow-[0_0_0_1px_rgba(17,17,17,0.08)]"
              }`}
            >
              {h.name}
            </Link>
          ))}
        </nav>
      )}

      <div className="grid grid-cols-[minmax(0,1fr)] gap-3 md:grid-cols-[minmax(0,1.35fr)_minmax(0,1fr)] md:gap-4">
        <div className="space-y-3 md:space-y-4">
          {hero}
          {kpis}
          <div className="hidden md:block">{latestCard}</div>
        </div>
        <div className="space-y-3 md:space-y-4">
          {partnersCard}
          {pendingCard}
          <div className="md:hidden">{latestCard}</div>
        </div>
      </div>

    </>
  );
}
