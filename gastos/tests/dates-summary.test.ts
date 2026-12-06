import { describe, expect, it } from "vitest";
import { dayTitle, isoToStoredDate, isValidISODate, monthRange, shiftMonth, storedDateToISO } from "@/lib/dates";
import { groupByDay, totalsByCategory } from "@/lib/summary";

describe("fechas", () => {
  it("ida y vuelta de la fecha guardada", () => {
    expect(storedDateToISO(isoToStoredDate("2026-12-31"))).toBe("2026-12-31");
  });

  it("el último día del mes queda dentro del rango del mes", () => {
    const { gte, lt } = monthRange(2026, 2);
    const last = isoToStoredDate("2026-02-28");
    expect(last >= gte && last < lt).toBe(true);
    expect(isoToStoredDate("2026-03-01") < lt).toBe(false);
  });

  it("valida fechas", () => {
    expect(isValidISODate("2026-02-28")).toBe(true);
    expect(isValidISODate("2026-02-30")).toBe(false);
    expect(isValidISODate("hola")).toBe(false);
  });

  it("cambia de mes y de año", () => {
    expect(shiftMonth(2026, 1, -1)).toEqual({ year: 2025, month: 12 });
    expect(shiftMonth(2026, 12, 1)).toEqual({ year: 2027, month: 1 });
  });

  it("título del día", () => {
    expect(dayTitle("2026-12-06")).toBe("Domingo 6");
  });
});

describe("resumen", () => {
  it("suma por categoría y ordena de mayor a menor", () => {
    const result = totalsByCategory([
      { category: "COMIDA", amountCents: 100 },
      { category: "VIVIENDA", amountCents: 300 },
      { category: "COMIDA", amountCents: 100 },
      { category: "inventada", amountCents: 500 },
    ]);
    expect(result.map((r) => [r.category, r.cents])).toEqual([
      ["OTROS", 500],
      ["VIVIENDA", 300],
      ["COMIDA", 200],
    ]);
    expect(result.reduce((s, r) => s + r.percent, 0)).toBeCloseTo(100);
  });

  it("agrupa por día", () => {
    const groups = groupByDay([{ iso: "2026-12-06" }, { iso: "2026-12-06" }, { iso: "2026-12-05" }]);
    expect(groups.map((g) => [g.iso, g.items.length])).toEqual([
      ["2026-12-06", 2],
      ["2026-12-05", 1],
    ]);
  });
});
