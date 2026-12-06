import { CATEGORIES, isCategory, type Category } from "./categories";

export interface CategoryTotal {
  category: Category;
  cents: number;
  /** 0 a 100 */
  percent: number;
}

/** Totales por categoría, de mayor a menor, sin las categorías vacías. */
export function totalsByCategory(expenses: { category: string; amountCents: number }[]): CategoryTotal[] {
  const totals = new Map<Category, number>();
  for (const e of expenses) {
    const category = isCategory(e.category) ? e.category : "OTROS";
    totals.set(category, (totals.get(category) ?? 0) + e.amountCents);
  }
  const total = [...totals.values()].reduce((a, b) => a + b, 0);
  return CATEGORIES.filter((c) => totals.has(c))
    .map((category) => {
      const cents = totals.get(category)!;
      return { category, cents, percent: total > 0 ? (cents / total) * 100 : 0 };
    })
    .sort((a, b) => b.cents - a.cents);
}

/** Agrupa por día manteniendo el orden recibido. */
export function groupByDay<T extends { iso: string }>(items: T[]): { iso: string; items: T[] }[] {
  const groups: { iso: string; items: T[] }[] = [];
  for (const item of items) {
    const last = groups.at(-1);
    if (last?.iso === item.iso) last.items.push(item);
    else groups.push({ iso: item.iso, items: [item] });
  }
  return groups;
}
