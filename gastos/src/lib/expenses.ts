import { prisma } from "./db";
import { isCategory, type Category } from "./categories";
import { monthRange, storedDateToISO } from "./dates";

export interface ExpenseRow {
  id: number;
  iso: string;
  description: string;
  amountCents: number;
  category: Category;
}

function toRow(e: { id: number; date: Date; description: string; amountCents: number; category: string }): ExpenseRow {
  return {
    id: e.id,
    iso: storedDateToISO(e.date),
    description: e.description,
    amountCents: e.amountCents,
    category: isCategory(e.category) ? e.category : "OTROS",
  };
}

export async function getMonthExpenses(year: number, month: number): Promise<ExpenseRow[]> {
  const rows = await prisma.expense.findMany({
    where: { date: monthRange(year, month) },
    orderBy: [{ date: "desc" }, { id: "desc" }],
  });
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
  const row = await prisma.expense.findUnique({ where: { id } });
  return row ? toRow(row) : null;
}
