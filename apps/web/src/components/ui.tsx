import Link from "next/link";
import type { ComponentProps, ReactNode } from "react";
import { categoryStyle } from "@/lib/category-style";
import { Icon } from "./icons";

export function Card({ children, className = "" }: { children: ReactNode; className?: string }) {
  return <section className={`min-w-0 rounded-[22px] bg-white p-5 shadow-(--ring) ${className}`}>{children}</section>;
}

const buttonBase =
  "pulsable inline-flex min-h-12 items-center justify-center gap-2 rounded-2xl px-5 py-3 text-[15px] font-semibold whitespace-nowrap disabled:opacity-50";
const buttonTone = {
  primary: "bg-foreground text-white shadow-[0_1px_2px_rgba(17,17,17,0.2),0_8px_20px_-8px_rgba(17,17,17,0.45)]",
  secondary: "bg-white text-foreground shadow-[0_0_0_1px_rgba(17,17,17,0.08)]",
  danger: "bg-white text-red-700 shadow-[0_0_0_1px_rgba(17,17,17,0.08)]",
};

export function Button({
  className = "",
  tone = "primary",
  ...props
}: ComponentProps<"button"> & { tone?: keyof typeof buttonTone }) {
  return <button className={`w-full ${buttonBase} ${buttonTone[tone]} ${className}`} {...props} />;
}

export function LinkButton({
  className = "",
  tone = "primary",
  ...props
}: ComponentProps<typeof Link> & { tone?: keyof typeof buttonTone }) {
  return <Link className={`${buttonBase} ${buttonTone[tone]} ${className}`} {...props} />;
}

/** 16px on touch screens so the iPhone does not zoom in while typing. */
export const inputClass =
  "w-full rounded-2xl border-0 bg-soft px-4 py-3.5 text-base outline-none ring-1 ring-transparent transition-shadow focus:bg-white focus:ring-foreground";

export function Field({ label, ...props }: ComponentProps<"input"> & { label: string }) {
  return (
    <label className="block">
      <span className="mb-1.5 block text-[13px] font-medium text-mute">{label}</span>
      <input className={inputClass} {...props} />
    </label>
  );
}

export function Message({ tone = "error", children }: { tone?: "error" | "info"; children: ReactNode }) {
  if (!children) return null;
  const color = tone === "error" ? "bg-red-50 text-red-700" : "bg-soft text-foreground/70";
  return (
    <p role={tone === "error" ? "alert" : "status"} className={`rounded-xl px-3 py-2 text-sm ${color}`}>
      {children}
    </p>
  );
}

export const selectClass = `${inputClass} appearance-none bg-[url('data:image/svg+xml;utf8,<svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="%236f6f6b" stroke-width="2" stroke-linecap="round"><path d="M6 9l6 6 6-6"/></svg>')] bg-[position:right_14px_center] bg-no-repeat pr-10`;

export function Select({ label, children, ...props }: ComponentProps<"select"> & { label: string }) {
  return (
    <label className="block">
      <span className="mb-1.5 block text-[13px] font-medium text-mute">{label}</span>
      <select className={selectClass} {...props}>
        {children}
      </select>
    </label>
  );
}

const chipTone = {
  neutral: "bg-soft text-foreground/60 [--dot:#a3a3a3]",
  accent: "bg-accent-soft text-accent-ink [--dot:var(--accent)]",
  red: "bg-[#fdecea] text-red-700 [--dot:#c8261d]",
  green: "bg-[#e8f5ec] text-green-700 [--dot:#15803d]",
  amber: "bg-[#fdf3e1] text-amber-800 [--dot:#d58a1a]",
};
export type ChipTone = keyof typeof chipTone;

export function Chip({ tone = "neutral", children, dot = true }: { tone?: ChipTone; children: ReactNode; dot?: boolean }) {
  return (
    <span className={`inline-flex items-center gap-1.5 rounded-full px-2 py-0.5 text-xs font-medium whitespace-nowrap ${chipTone[tone]}`}>
      {dot && <span className="size-1.5 rounded-full bg-(--dot)" />}
      {children}
    </span>
  );
}

/** One headline figure in a white card. */
export function Kpi({
  label,
  value,
  foot,
  children,
  featured = false,
}: {
  label: string;
  value: string;
  foot?: ReactNode;
  children?: ReactNode;
  /** The one figure that matters most on the screen: a dark card. */
  featured?: boolean;
}) {
  return (
    <section
      className={`@container flex min-w-0 flex-col gap-2.5 rounded-[22px] p-4 md:p-5 ${
        featured ? "bg-foreground text-white shadow-[0_18px_40px_-20px_rgba(17,17,17,0.6)] [&_.kpi-mute]:text-white/60" : "bg-white shadow-(--ring) [&_.kpi-mute]:text-mute"
      }`}
    >
      <p className="kpi-mute text-[13px]">{label}</p>
      {/* Full peso amounts are long: shrink the figure to fit a half-width card on a phone, never above 26px. */}
      <p className="leading-none font-semibold tracking-[-0.04em] whitespace-nowrap" style={{ fontSize: `min(26px, ${(175 / value.length).toFixed(1)}cqi)` }}>
        {value}
      </p>
      {children}
      {foot && <p className="kpi-mute text-xs">{foot}</p>}
    </section>
  );
}

/** A thin bar; `percent` is clamped to 0–100. */
export function Bar({ percent, tone = "ink" }: { percent: number; tone?: "ink" | "red" | "accent" | "green" }) {
  const color = { ink: "bg-foreground", red: "bg-red-600", accent: "bg-accent", green: "bg-green-700" }[tone];
  return (
    <div className="h-2 overflow-hidden rounded-full bg-foreground/10">
      <div className={`h-full rounded-full ${color}`} style={{ width: `${Math.max(0, Math.min(100, percent))}%` }} />
    </div>
  );
}

export function PageTitle({ title, subtitle, actions }: { title: string; subtitle?: ReactNode; actions?: ReactNode }) {
  return (
    <div className="flex flex-wrap items-end justify-between gap-4">
      <div className="min-w-0">
        <h1 className="text-[28px] leading-[1.1] font-semibold tracking-[-0.04em] md:text-[34px]">{title}</h1>
        {subtitle && <p className="mt-1.5 text-[15px] text-mute">{subtitle}</p>}
      </div>
      {actions && <div className="flex gap-2">{actions}</div>}
    </div>
  );
}

export function BackLink({ href, children }: { href: string; children: ReactNode }) {
  return (
    <Link href={href} className="inline-flex min-h-9 items-center gap-1 text-sm font-medium text-mute">
      <Icon name="back" size={16} />
      {children}
    </Link>
  );
}

/** Small uppercase label above a group. */
export function Eyebrow({ children, className = "" }: { children: ReactNode; className?: string }) {
  return <p className={`text-xs font-semibold tracking-[0.06em] text-mute uppercase ${className}`}>{children}</p>;
}

/** The colored square that tells categories apart at a glance. */
export function CategoryTile({ category, size = 40 }: { category: string; size?: number }) {
  const s = categoryStyle(category);
  return (
    <span
      className="grid shrink-0 place-items-center"
      style={{ width: size, height: size, borderRadius: size * 0.3, background: s.bg, color: s.fg }}
    >
      <Icon name={s.icon} size={Math.round(size * 0.45)} />
    </span>
  );
}

/** Initials of a person. `dark` for whoever matters most on the screen. */
export function Avatar({ name, dark = false, size = 32 }: { name: string; dark?: boolean; size?: number }) {
  const initials = name.trim().slice(0, 2);
  return (
    <span
      aria-hidden="true"
      className={`grid shrink-0 place-items-center rounded-full font-semibold ${dark ? "bg-foreground text-white" : "bg-[#e4e4df] text-foreground"}`}
      style={{ width: size, height: size, fontSize: size * 0.38 }}
    >
      {initials.charAt(0).toUpperCase() + initials.slice(1)}
    </span>
  );
}

/** A round icon button. */
export function IconLink({ href, label, children }: { href: string; label: string; children: ReactNode }) {
  return (
    <Link href={href} aria-label={label} className="pulsable grid size-11 place-items-center rounded-full bg-white shadow-(--ring)">
      {children}
    </Link>
  );
}
