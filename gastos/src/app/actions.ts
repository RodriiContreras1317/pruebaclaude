"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { CATEGORIES } from "@/lib/categories";
import { prisma } from "@/lib/db";
import { isoToStoredDate, isValidISODate } from "@/lib/dates";
import { parseAmount } from "@/lib/money";

type Field = "date" | "description" | "amount" | "category";

export interface ExpenseFormState {
  errors?: Partial<Record<Field, string[]>>;
  message?: string;
  /** Lo que se envió, para no perderlo si hay errores. */
  values?: Record<Field, string>;
  /** Cambia en cada envío para que el formulario se vuelva a montar. */
  nonce: number;
  /** Fecha del último gasto guardado (se mantiene para cargar varios seguidos). */
  lastDate?: string;
}

const expenseSchema = z.object({
  date: z.string().refine(isValidISODate, "Elegí una fecha válida."),
  description: z
    .string()
    .trim()
    .min(1, "Escribí una descripción.")
    .max(120, "La descripción es demasiado larga."),
  amount: z.string().transform((value, ctx) => {
    const cents = parseAmount(value);
    if (cents === null) {
      ctx.addIssue({ code: "custom", message: "Monto inválido. Ejemplos: 1500, 1.500,50" });
      return z.NEVER;
    }
    return cents;
  }),
  category: z.enum(CATEGORIES, { message: "Elegí una categoría." }),
});

export async function saveExpense(prev: ExpenseFormState, formData: FormData): Promise<ExpenseFormState> {
  const values = {
    date: String(formData.get("date") ?? ""),
    description: String(formData.get("description") ?? ""),
    amount: String(formData.get("amount") ?? ""),
    category: String(formData.get("category") ?? ""),
  };
  const nonce = prev.nonce + 1;
  const parsed = expenseSchema.safeParse(values);

  if (!parsed.success) {
    return { errors: z.flattenError(parsed.error).fieldErrors, values, nonce };
  }

  const { date, description, amount, category } = parsed.data;
  const data = { date: isoToStoredDate(date), description, amountCents: amount, category };
  const id = Number(formData.get("id")) || null;

  if (id) {
    const { count } = await prisma.expense.updateMany({ where: { id }, data });
    if (count === 0) return { message: "Este gasto ya no existe.", values, nonce };
    revalidatePath("/");
    redirect(`/?mes=${date.slice(0, 7)}`);
  }

  await prisma.expense.create({ data });
  revalidatePath("/");
  return { message: "Gasto agregado.", nonce, lastDate: date };
}

export async function deleteExpense(id: number): Promise<{ ok: boolean }> {
  if (!Number.isInteger(id)) return { ok: false };
  await prisma.expense.deleteMany({ where: { id } });
  revalidatePath("/");
  return { ok: true };
}
