export const TIME_ZONE = "America/Argentina/Buenos_Aires";

/** Fecha civil "YYYY-MM-DD". */
export type ISODate = string;

const isoFormatter = new Intl.DateTimeFormat("en-CA", {
  timeZone: TIME_ZONE,
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
});

export function todayISO(): ISODate {
  return isoFormatter.format(new Date());
}

export function currentYearMonth() {
  const [year, month] = todayISO().split("-").map(Number);
  return { year, month };
}

/**
 * Los gastos se guardan a las 12:00 UTC de su día, así la fecha civil
 * es la misma en cualquier zona horaria.
 */
export function isoToStoredDate(iso: ISODate): Date {
  const [y, m, d] = iso.split("-").map(Number);
  return new Date(Date.UTC(y, m - 1, d, 12));
}

export function storedDateToISO(date: Date): ISODate {
  return date.toISOString().slice(0, 10);
}

export function isValidISODate(value: string): boolean {
  const match = value.match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if (!match) return false;
  const [y, m, d] = match.slice(1).map(Number);
  if (y < 2000 || y > 2100) return false;
  const date = new Date(Date.UTC(y, m - 1, d));
  return date.getUTCMonth() === m - 1 && date.getUTCDate() === d;
}

/** Rango [desde, hasta) de un mes, para filtrar por fecha guardada. */
export function monthRange(year: number, month: number) {
  return { gte: new Date(Date.UTC(year, month - 1, 1)), lt: new Date(Date.UTC(year, month, 1)) };
}

export function shiftMonth(year: number, month: number, delta: number) {
  const index = year * 12 + (month - 1) + delta;
  return { year: Math.floor(index / 12), month: (index % 12) + 1 };
}

const MONTHS = [
  "enero", "febrero", "marzo", "abril", "mayo", "junio",
  "julio", "agosto", "septiembre", "octubre", "noviembre", "diciembre",
];
const WEEKDAYS = ["domingo", "lunes", "martes", "miércoles", "jueves", "viernes", "sábado"];

export function monthTitle(year: number, month: number): string {
  const name = MONTHS[month - 1];
  return `${name[0].toUpperCase()}${name.slice(1)} ${year}`;
}

/** "2026-12-06" -> "Domingo 6" */
export function dayTitle(iso: ISODate): string {
  const [y, m, d] = iso.split("-").map(Number);
  const weekday = WEEKDAYS[new Date(Date.UTC(y, m - 1, d)).getUTCDay()];
  return `${weekday[0].toUpperCase()}${weekday.slice(1)} ${d}`;
}

/** Parámetro de URL "2026-10" -> { year, month } o null. */
export function parseMonthParam(value: string | undefined) {
  const match = value?.match(/^(\d{4})-(\d{2})$/);
  if (!match) return null;
  const year = Number(match[1]);
  const month = Number(match[2]);
  if (month < 1 || month > 12 || year < 2000 || year > 2100) return null;
  return { year, month };
}

export function monthParam(year: number, month: number): string {
  return `${year}-${String(month).padStart(2, "0")}`;
}

const SHORT_MONTHS = MONTHS.map((m) => m.slice(0, 3));

/** "ene 2027" */
export function shortMonthTitle(year: number, month: number): string {
  return `${SHORT_MONTHS[month - 1]} ${year}`;
}
