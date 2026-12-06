import type { ISODate } from "./dates";

export const SERIES_KINDS = ["RECURRING", "INSTALLMENTS"] as const;
export type SeriesKind = (typeof SERIES_KINDS)[number];

export const MAX_INSTALLMENTS = 60;

/** Mes como número correlativo: año * 12 + (mes - 1). */
export function toMonthIndex(year: number, month: number): number {
  return year * 12 + (month - 1);
}

export function fromMonthIndex(index: number) {
  return { year: Math.floor(index / 12), month: (index % 12) + 1 };
}

export function monthIndexOfISO(iso: ISODate): number {
  const [y, m] = iso.split("-").map(Number);
  return toMonthIndex(y, m);
}

/**
 * Fecha de la repetición número `n` (empezando en 1) de una serie.
 * Si el mes no tiene ese día (ej. 31 en febrero), usa el último día del mes.
 */
export function occurrenceISO(startMonth: number, day: number, n: number): ISODate {
  const { year, month } = fromMonthIndex(startMonth + n - 1);
  const lastDay = new Date(Date.UTC(year, month, 0)).getUTCDate();
  const d = Math.min(day, lastDay);
  return `${year}-${String(month).padStart(2, "0")}-${String(d).padStart(2, "0")}`;
}

/** Hasta qué repetición llega la serie (null = sin fin), teniendo en cuenta si se cortó. */
export function lastOccurrence(count: number | null, stoppedAfter: number | null): number | null {
  if (count === null) return stoppedAfter;
  return stoppedAfter === null ? count : Math.min(count, stoppedAfter);
}

/**
 * Cuántas repeticiones de la serie caen hasta el mes `throughMonth` inclusive
 * (sin pasarse de `count` si tiene fin).
 */
export function occurrencesThrough(startMonth: number, count: number | null, throughMonth: number): number {
  const upTo = Math.max(0, throughMonth - startMonth + 1);
  return count === null ? upTo : Math.min(count, upTo);
}

/** Texto corto para mostrar junto a un gasto que es parte de una serie. */
export function seriesLabel(kind: SeriesKind, number: number, count: number | null): string {
  return kind === "INSTALLMENTS" ? `Cuota ${number} de ${count ?? "?"}` : "Todos los meses";
}
