import { describe, expect, it } from "vitest";
import { dayHeading, longDate, momentLabel, shortDate } from "../src/lib/dates";
import { changesBetween, type ExpenseVersion } from "../src/lib/expense-history";

describe("dates", () => {
  it("shows calendar days without shifting them", () => {
    expect(shortDate("2026-12-16")).toBe("16 dic");
    expect(longDate("2026-01-01")).toBe("1 ene 2026");
  });
  it("names today and yesterday", () => {
    expect(dayHeading("2026-12-16", "2026-12-16")).toBe("Hoy");
    expect(dayHeading("2026-12-15", "2026-12-16")).toBe("Ayer");
    expect(dayHeading("2026-12-14", "2026-12-16")).toMatch(/14 dic/);
  });
  it("reads moments in Bogotá time", () => {
    // 21:12 UTC is 4:12 p. m. in Bogotá.
    expect(momentLabel("2026-12-16T21:12:00Z", "2026-12-16")).toMatch(/^Hoy · 4:12/);
    // 03:00 UTC on the 17th is still the 16th in Bogotá.
    expect(momentLabel("2026-12-17T03:00:00Z", "2026-12-17")).toMatch(/^16 dic/);
  });
});

describe("changesBetween", () => {
  const base: ExpenseVersion = {
    id: "a",
    amount: 850000n,
    spentOn: "2026-12-16",
    category: "Materiales",
    houseName: "Casa 5",
    paidByName: "Miguel",
    supplier: "Ferretería La 30",
    description: null,
    source: "whatsapp",
    note: null,
    createdAt: "",
    createdBy: null,
    replacesId: null,
  };
  const money = (v: bigint) => `$ ${v}`;
  it("lists only what changed", () => {
    const after = { ...base, id: "b", amount: 800000n, replacesId: "a" };
    expect(changesBetween(base, after, money, (d) => d)).toEqual([{ label: "Monto", before: "$ 850000", after: "$ 800000" }]);
  });
  it("treats an empty supplier like none", () => {
    expect(changesBetween({ ...base, supplier: null }, { ...base, supplier: null }, money, (d) => d)).toEqual([]);
  });
});
