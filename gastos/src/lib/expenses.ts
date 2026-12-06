import { prisma } from "./db";
import { isCategory, type Category } from "./categories";
import { currentYearMonth, monthRange, storedDateToISO } from "./dates";
import type { SeriesKind } from "./series";
import { generateAllThrough } from "./series-store";
import { toMonthIndex } from "./series";

export interface ExpenseRow {
  id: number;
  iso: string;
  description: string;
  amountCents: number;
  category: Category;
  series: { id: number; kind: SeriesKind; number: number; count: number | null } | null;
}

type DbExpense = Awaited<ReturnType<typeof findWithSeries>>[number];

function findWithSeries(where: { date?: { gte: Date; lt: Date }; id?: number }) {
  return prisma.expense.findMany({
    where,
    include: { series: true },
    orderBy: [{ date: "desc" }, { id: "desc" }],
  });
}

function toRow(e: DbExpense): ExpenseRow {
  return {
    id: e.id,
    iso: storedDateToISO(e.date),
    description: e.description,
    amountCents: e.amountCents,
    category: isCategory(e.category) ? e.category : "OTROS",
    series:
      e.series && e.seriesNumber
        ? {
            id: e.series.id,
            kind: e.series.kind === "INSTALLMENTS" ? "INSTALLMENTS" : "RECURRING",
            number: e.seriesNumber,
            count: e.series.count,
          }
        : null,
  };
}

/** Crea los recurrentes que falten hasta el mes actual o el que se consulta (el que sea posterior). */
async function ensureGenerated(year: number, month: number) {
  const current = currentYearMonth();
  await generateAllThrough(Math.max(toMonthIndex(year, month), toMonthIndex(current.year, current.month)));
}

export async function getMonthExpenses(year: number, month: number): Promise<ExpenseRow[]> {
  await ensureGenerated(year, month);
  const rows = await findWithSeries({ date: monthRange(year, month) });
  return rows.map(toRow);
}

export async function getMonthTotal(year: number, month: number): Promise<number> {
  const { _sum } = await prisma.expense.aggregate({
    where: { date: monthRange(year, month) },
    _sum: { amountCents: true },
  });
  return _sum.amountCents ?? 0;
}

export async function getExpense(id: number): Promise<ExpenseRow | null> {
  const [row] = await findWithSeries({ id });
  return row ? toRow(row) : null;
}
