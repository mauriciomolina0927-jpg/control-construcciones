"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import type { ReactNode } from "react";

const DESKTOP = [
  { href: "/", label: "Inicio" },
  { href: "/casas", label: "Casas" },
  { href: "/dinero", label: "Dinero" },
  { href: "/ventas", label: "Ventas" },
  { href: "/mas", label: "Socios" },
];

function useActive() {
  const path = usePathname();
  return (href: string) => (href === "/" ? path === "/" : path.startsWith(href));
}

/** Desktop: one pill row in the top bar. */
export function TopNav() {
  const active = useActive();
  return (
    <nav aria-label="Menú principal" className="flex gap-0.5 rounded-full bg-white p-1 shadow-(--ring)">
      {DESKTOP.map((item) => (
        <Link
          key={item.href}
          href={item.href}
          aria-current={active(item.href) ? "page" : undefined}
          className={`rounded-full px-4 py-2 text-sm font-medium ${active(item.href) ? "bg-foreground text-white" : "text-mute hover:text-foreground"}`}
        >
          {item.label}
        </Link>
      ))}
    </nav>
  );
}

const ICONS: Record<string, ReactNode> = {
  "/": <path d="M3 11 12 4l9 7M6 10v10h12V10" />,
  "/casas": <path d="M2 20h20M4 20V10l5-4 5 4v10M14 20v-7l4-3 4 3v7" />,
  "/dinero": (
    <>
      <rect x="3" y="6" width="18" height="13" rx="2" />
      <path d="M3 10h18" />
    </>
  ),
  "/mas": (
    <>
      <circle cx="9" cy="8" r="3.5" />
      <path d="M3 20c0-3.5 2.7-6 6-6s6 2.5 6 6" />
      <circle cx="17" cy="9" r="2.5" />
      <path d="M16 14c3 0 5 2 5 5" />
    </>
  ),
};

/** Phone: four sections and, for whoever registers money, the "+" in the middle. */
export function BottomNav({ canRegister }: { canRegister: boolean }) {
  const active = useActive();
  const item = (href: string, label: string) => (
    <Link
      href={href}
      aria-current={active(href) ? "page" : undefined}
      className={`flex min-h-11 flex-col items-center justify-center gap-[3px] text-[11px] ${active(href) ? "font-semibold text-foreground" : "font-medium text-[#8a8a86]"}`}
    >
      <svg aria-hidden="true" width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={active(href) ? 2 : 1.7} strokeLinecap="round" strokeLinejoin="round">
        {ICONS[href]}
      </svg>
      {label}
    </Link>
  );

  return (
    <nav
      aria-label="Secciones"
      className="fixed inset-x-3 bottom-[calc(0.75rem+env(safe-area-inset-bottom))] z-20 grid grid-cols-5 items-center rounded-[28px] bg-white/85 px-2 py-[7px] shadow-[0_0_0_1px_rgba(17,17,17,0.06),0_12px_32px_-8px_rgba(17,17,17,0.18)] backdrop-blur-xl md:hidden"
    >
      {item("/", "Inicio")}
      {item("/casas", "Casas")}
      {canRegister ? (
        <Link
          href="/gastos/nuevo"
          aria-label="Registrar"
          className="pulsable flex size-[54px] items-center justify-center justify-self-center rounded-full bg-accent text-white shadow-[0_6px_16px_-4px_rgba(239,90,36,0.55)]"
        >
          <svg aria-hidden="true" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round">
            <path d="M12 5v14M5 12h14" />
          </svg>
        </Link>
      ) : (
        <span />
      )}
      {item("/dinero", "Dinero")}
      {item("/mas", "Socios")}
    </nav>
  );
}
