"use client";

import { useEffect, useState, type ReactNode } from "react";
import { Icon } from "./icons";

/**
 * A message after saving, floating above the bottom bar. Hides itself after a few seconds;
 * `action` (for example a Deshacer button) stays usable meanwhile.
 */
export function Toast({
  title,
  detail,
  tone = "ok",
  action,
  seconds = 8,
  raised = false,
}: {
  title: string;
  detail?: string;
  tone?: "ok" | "error";
  action?: ReactNode;
  seconds?: number;
  /** Above a bar of buttons that is already fixed at the bottom. */
  raised?: boolean;
}) {
  const [open, setOpen] = useState(true);
  useEffect(() => {
    const t = setTimeout(() => setOpen(false), seconds * 1000);
    // The message was read: drop it from the address so a reload does not show it again.
    const url = new URL(window.location.href);
    if (url.searchParams.has("aviso")) {
      url.searchParams.delete("aviso");
      window.history.replaceState(window.history.state, "", url);
    }
    return () => clearTimeout(t);
  }, [seconds]);
  if (!open) return null;
  return (
    <div
      className={`pointer-events-none fixed inset-x-4 z-40 flex justify-center md:bottom-8 ${raised ? "bottom-[calc(160px+env(safe-area-inset-bottom))]" : "bottom-[calc(98px+env(safe-area-inset-bottom))]"}`}
    >
      <div
        role="status"
        className="rise pointer-events-auto flex w-full max-w-md items-center gap-3 rounded-[18px] bg-foreground py-2.5 pr-2.5 pl-3 text-white shadow-[0_14px_34px_-10px_rgba(17,17,17,0.5)]"
      >
        <span className={`grid size-7 shrink-0 place-items-center rounded-full ${tone === "ok" ? "bg-green-700" : "bg-red-600"}`}>
          <Icon name={tone === "ok" ? "check" : "plus"} size={14} strokeWidth={2.8} className={tone === "ok" ? "" : "rotate-45"} />
        </span>
        <span className="min-w-0 flex-1 text-sm leading-snug">
          <b className="font-semibold">{title}</b>
          {detail && <span className="block text-[13px] text-white/60">{detail}</span>}
        </span>
        {action}
        <button type="button" onClick={() => setOpen(false)} aria-label="Cerrar aviso" className="grid size-9 shrink-0 place-items-center rounded-full text-white/60">
          <Icon name="plus" size={16} className="rotate-45" />
        </button>
      </div>
    </div>
  );
}
