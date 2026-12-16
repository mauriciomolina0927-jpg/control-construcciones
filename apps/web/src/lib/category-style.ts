import type { IconName } from "@/components/icons";

/** Icon and colors for each expense category: background, foreground. Unknown ones look like "Otros de obra". */
const STYLES: Record<string, { icon: IconName; bg: string; fg: string; bar: string }> = {
  Materiales: { icon: "bricks", bg: "#eef1f6", fg: "#3b4a63", bar: "#3b4a63" },
  "Mano de obra": { icon: "helmet", bg: "#f3eefc", fg: "#5b3fa0", bar: "#6d4fc0" },
  "Herramientas y equipos": { icon: "wrench", bg: "#eaf4f6", fg: "#1f6673", bar: "#2a8597" },
  "Transporte y acarreos": { icon: "truck", bg: "#e8f5ec", fg: "#15803d", bar: "#1f9d4f" },
  "Servicios públicos": { icon: "bolt", bg: "#fdf3e1", fg: "#a15c07", bar: "#d58a1a" },
  "Diseño, planos y licencias": { icon: "plan", bg: "#fdeef3", fg: "#a3305b", bar: "#c94a7a" },
  "Otros de obra": { icon: "box", bg: "#f1f1ee", fg: "#55554f", bar: "#9a9a92" },
  "Compra del lote": { icon: "land", bg: "#fff0e8", fg: "#b23c0e", bar: "#ef5a24" },
  "Escrituras e impuestos del lote": { icon: "stamp", bg: "#fff0e8", fg: "#b23c0e", bar: "#f39a72" },
  "Comisión de venta": { icon: "handshake", bg: "#e9f1fb", fg: "#1d4f8f", bar: "#3a73bd" },
  "Notaría y registro de la venta": { icon: "stamp", bg: "#e9f1fb", fg: "#1d4f8f", bar: "#7aa3d6" },
  "Otros de la venta": { icon: "box", bg: "#e9f1fb", fg: "#1d4f8f", bar: "#a9c1e0" },
};

export function categoryStyle(category: string) {
  return STYLES[category] ?? STYLES["Otros de obra"]!;
}
