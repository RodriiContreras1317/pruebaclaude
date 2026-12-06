import { describe, expect, it } from "vitest";
import { describeSchedule } from "@/lib/schedule";
import { lastOccurrence, occurrenceISO, occurrencesThrough, seriesLabel, toMonthIndex } from "@/lib/series";

const dic2026 = toMonthIndex(2026, 12);

describe("occurrenceISO", () => {
  it("avanza de mes y de año manteniendo el día", () => {
    expect(occurrenceISO(dic2026, 6, 1)).toBe("2026-12-06");
    expect(occurrenceISO(dic2026, 6, 2)).toBe("2027-01-06");
    expect(occurrenceISO(dic2026, 6, 14)).toBe("2028-01-06");
  });

  it("usa el último día en los meses más cortos", () => {
    expect(occurrenceISO(toMonthIndex(2027, 1), 31, 2)).toBe("2027-02-28");
    expect(occurrenceISO(toMonthIndex(2028, 1), 31, 2)).toBe("2028-02-29");
    expect(occurrenceISO(toMonthIndex(2027, 1), 31, 3)).toBe("2027-03-31");
  });
});

describe("occurrencesThrough", () => {
  it("recurrente: una por mes hasta el mes pedido", () => {
    expect(occurrencesThrough(dic2026, null, dic2026 - 1)).toBe(0);
    expect(occurrencesThrough(dic2026, null, dic2026)).toBe(1);
    expect(occurrencesThrough(dic2026, null, dic2026 + 5)).toBe(6);
  });

  it("cuotas: no se pasa de la cantidad", () => {
    expect(occurrencesThrough(dic2026, 3, dic2026 + 1)).toBe(2);
    expect(occurrencesThrough(dic2026, 3, dic2026 + 10)).toBe(3);
  });
});

describe("lastOccurrence", () => {
  it("tiene en cuenta si la serie se cortó", () => {
    expect(lastOccurrence(null, null)).toBeNull();
    expect(lastOccurrence(null, 4)).toBe(4);
    expect(lastOccurrence(3, null)).toBe(3);
    expect(lastOccurrence(3, 1)).toBe(1);
  });
});

describe("textos", () => {
  it("etiqueta de la serie", () => {
    expect(seriesLabel("INSTALLMENTS", 2, 3)).toBe("Cuota 2 de 3");
    expect(seriesLabel("RECURRING", 5, null)).toBe("Todos los meses");
  });

  it("cuotas empiezan el mes siguiente a la compra", () => {
    expect(describeSchedule("INSTALLMENTS", "2026-12-06", 3, 3000000)).toBe(
      "3 cuotas de $ 30.000,00, de ene 2027 a mar 2027. Total: $ 90.000,00.",
    );
    expect(describeSchedule("INSTALLMENTS", "2026-12-06", 3, null)).toBe("3 cuotas, de ene 2027 a mar 2027.");
  });

  it("recurrente desde el mes de la fecha", () => {
    expect(describeSchedule("RECURRING", "2026-12-06", 0, null)).toBe("Se carga el día 6 de cada mes, desde dic 2026.");
    expect(describeSchedule("RECURRING", "2026-12-31", 0, null)).toContain("el último día");
  });

  it("sin repetición o datos inválidos no muestra nada", () => {
    expect(describeSchedule("NONE", "2026-12-06", 3, 100)).toBeNull();
    expect(describeSchedule("INSTALLMENTS", "2026-12-06", 1, 100)).toBeNull();
    expect(describeSchedule("RECURRING", "", 0, null)).toBeNull();
  });
});
