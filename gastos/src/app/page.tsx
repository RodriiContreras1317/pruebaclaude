import Link from "next/link";
import { DeleteExpenseButton } from "@/components/delete-expense-button";
import { ExpenseForm } from "@/components/expense-form";
import { ChevronLeftIcon, ChevronRightIcon, PencilIcon, RepeatIcon } from "@/components/icons";
import { Card, buttonStyles } from "@/components/ui";
import { CATEGORY_COLORS, CATEGORY_LABELS } from "@/lib/categories";
import { currentYearMonth, dayTitle, monthParam, monthTitle, parseMonthParam, shiftMonth, todayISO } from "@/lib/dates";
import { getMonthExpenses, getMonthTotal } from "@/lib/expenses";
import { formatMoney } from "@/lib/money";
import { seriesLabel } from "@/lib/series";
import { groupByDay, totalsByCategory } from "@/lib/summary";

export const dynamic = "force-dynamic";

export default async function HomePage({ searchParams }: PageProps<"/">) {
  const { mes } = await searchParams;
  const current = currentYearMonth();
  const { year, month } = parseMonthParam(typeof mes === "string" ? mes : undefined) ?? current;
  const prev = shiftMonth(year, month, -1);
  const next = shiftMonth(year, month, 1);
  const isCurrent = year === current.year && month === current.month;

  const [expenses, prevTotal] = await Promise.all([getMonthExpenses(year, month), getMonthTotal(prev.year, prev.month)]);
  const total = expenses.reduce((sum, e) => sum + e.amountCents, 0);
  const byCategory = totalsByCategory(expenses);
  const days = groupByDay(expenses);
  const editQuery = `?mes=${monthParam(year, month)}`;

  return (
    <>
      <header className="mb-5 flex items-center justify-between gap-2">
        <Link href={`/?mes=${monthParam(prev.year, prev.month)}`} className={buttonStyles.icon} aria-label="Mes anterior">
          <ChevronLeftIcon className="size-5" />
        </Link>
        <div className="text-center">
          <p className="text-xs font-medium tracking-wide text-slate-500 uppercase">Gastos de</p>
          <h1 className="text-2xl font-semibold tracking-tight md:text-3xl">{monthTitle(year, month)}</h1>
          {!isCurrent && (
            <Link href="/" className="text-xs font-medium text-sky-700 hover:underline">
              Ir al mes actual
            </Link>
          )}
        </div>
        <Link href={`/?mes=${monthParam(next.year, next.month)}`} className={buttonStyles.icon} aria-label="Mes siguiente">
          <ChevronRightIcon className="size-5" />
        </Link>
      </header>

      <Card className="mb-4">
        <h2 className="mb-3 text-sm font-semibold text-slate-700">Nuevo gasto</h2>
        <ExpenseForm key={monthParam(year, month)} defaultDate={isCurrent ? todayISO() : `${monthParam(year, month)}-01`} />
      </Card>

      <div className="grid gap-4 md:grid-cols-[18rem_1fr] md:items-start">
        <Card>
          <p className="text-sm text-slate-500">Total del mes</p>
          <p className="mt-1 text-3xl font-semibold tabular-nums">{formatMoney(total)}</p>
          <p className="mt-1 text-xs text-slate-500">
            {expenses.length} {expenses.length === 1 ? "gasto" : "gastos"} · Mes anterior: {formatMoney(prevTotal)}
          </p>

          {byCategory.length > 0 && (
            <ul className="mt-5 space-y-3">
              {byCategory.map(({ category, cents, percent }) => (
                <li key={category}>
                  <div className="flex items-baseline justify-between gap-2 text-sm">
                    <span className="flex items-center gap-2">
                      <span className={`size-2 rounded-full ${CATEGORY_COLORS[category]}`} />
                      {CATEGORY_LABELS[category]}
                    </span>
                    <span className="tabular-nums">{formatMoney(cents)}</span>
                  </div>
                  <div className="mt-1 flex items-center gap-2">
                    <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-slate-100">
                      <div className={`h-full rounded-full ${CATEGORY_COLORS[category]}`} style={{ width: `${percent}%` }} />
                    </div>
                    <span className="w-9 text-right text-xs text-slate-500 tabular-nums">{Math.round(percent)}%</span>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </Card>

        <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
          {days.length === 0 ? (
            <p className="p-8 text-center text-sm text-slate-500">Todavía no hay gastos en este mes.</p>
          ) : (
            <ol>
              {days.map((day) => (
                <li key={day.iso} className="border-b border-slate-100 last:border-0">
                  <div className="flex justify-between bg-slate-50 px-4 py-1.5 text-xs font-medium text-slate-500 md:px-5">
                    <span>{dayTitle(day.iso)}</span>
                    <span className="tabular-nums">{formatMoney(day.items.reduce((s, e) => s + e.amountCents, 0))}</span>
                  </div>
                  <ul>
                    {day.items.map((e) => (
                      <li key={e.id} className="flex items-center gap-3 py-2 pr-2 pl-4 md:pl-5">
                        <span className={`size-2 shrink-0 rounded-full ${CATEGORY_COLORS[e.category]}`} />
                        <div className="min-w-0 flex-1">
                          <p className="truncate text-sm font-medium">{e.description}</p>
                          <p className="text-xs text-slate-500">
                            {CATEGORY_LABELS[e.category]}
                            {e.series && (
                              <span className="ml-1.5 inline-flex items-center gap-1 rounded-full bg-slate-100 px-1.5 py-px font-medium text-slate-600">
                                {e.series.kind === "RECURRING" && <RepeatIcon className="size-3" />}
                                {seriesLabel(e.series.kind, e.series.number, e.series.count)}
                              </span>
                            )}
                          </p>
                        </div>
                        <span className="text-sm font-medium tabular-nums">{formatMoney(e.amountCents)}</span>
                        <div className="flex">
                          <Link href={`/gastos/${e.id}/editar${editQuery}`} className={buttonStyles.icon} aria-label={`Editar ${e.description}`} title="Editar">
                            <PencilIcon className="size-4.5" />
                          </Link>
                          <DeleteExpenseButton id={e.id} description={e.description} seriesKind={e.series?.kind} />
                        </div>
                      </li>
                    ))}
                  </ul>
                </li>
              ))}
            </ol>
          )}
        </section>
      </div>
    </>
  );
}
