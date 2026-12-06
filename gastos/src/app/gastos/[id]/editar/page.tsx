import { notFound } from "next/navigation";
import { ExpenseForm } from "@/components/expense-form";
import { Card } from "@/components/ui";
import { parseMonthParam } from "@/lib/dates";
import { getExpense } from "@/lib/expenses";
import { centsToInput } from "@/lib/money";

export const dynamic = "force-dynamic";

export default async function EditExpensePage({ params, searchParams }: PageProps<"/gastos/[id]/editar">) {
  const { id } = await params;
  const { mes } = await searchParams;
  const expense = /^\d+$/.test(id) ? await getExpense(Number(id)) : null;
  if (!expense) notFound();

  const backMonth = typeof mes === "string" && parseMonthParam(mes) ? mes : expense.iso.slice(0, 7);

  return (
    <>
      <h1 className="mb-5 text-2xl font-semibold tracking-tight">Editar gasto</h1>
      <Card>
        <ExpenseForm
          defaultDate={expense.iso}
          cancelHref={`/?mes=${backMonth}`}
          expense={{
            id: expense.id,
            date: expense.iso,
            description: expense.description,
            amount: centsToInput(expense.amountCents),
            category: expense.category,
            series: expense.series,
          }}
        />
      </Card>
    </>
  );
}
