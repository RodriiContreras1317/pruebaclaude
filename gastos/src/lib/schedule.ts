import { isValidISODate, shortMonthTitle } from "./dates";
import { formatMoney } from "./money";
import { fromMonthIndex, monthIndexOfISO } from "./series";

export type Repeat = "NONE" | "RECURRING" | "INSTALLMENTS";

/**
 * Explica qué se va a cargar, para mostrar debajo del formulario.
 * Las cuotas empiezan el mes siguiente a la fecha de compra.
 */
export function describeSchedule(repeat: Repeat, iso: string, installments: number, amountCents: number | null): string | null {
  if (repeat === "NONE" || !isValidISODate(iso)) return null;
  const start = monthIndexOfISO(iso);
  const day = Number(iso.slice(8, 10));

  if (repeat === "RECURRING") {
    const { year, month } = fromMonthIndex(start);
    const shortMonths = day > 28 ? " (o el último día, en los meses más cortos)" : "";
    return `Se carga el día ${day} de cada mes${shortMonths}, desde ${shortMonthTitle(year, month)}.`;
  }

  if (!Number.isInteger(installments) || installments < 2) return null;
  const first = fromMonthIndex(start + 1);
  const last = fromMonthIndex(start + installments);
  const range = `de ${shortMonthTitle(first.year, first.month)} a ${shortMonthTitle(last.year, last.month)}`;
  if (amountCents === null) return `${installments} cuotas, ${range}.`;
  return `${installments} cuotas de ${formatMoney(amountCents)}, ${range}. Total: ${formatMoney(amountCents * installments)}.`;
}
