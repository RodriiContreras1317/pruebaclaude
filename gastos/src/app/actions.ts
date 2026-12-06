"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { CATEGORIES } from "@/lib/categories";
import { prisma } from "@/lib/db";
import { currentYearMonth, isoToStoredDate, isValidISODate, shortMonthTitle } from "@/lib/dates";
import { parseAmount } from "@/lib/money";
import { fromMonthIndex, MAX_INSTALLMENTS, monthIndexOfISO, toMonthIndex } from "@/lib/series";
import { createSeries, stopSeriesFrom, updateSeriesFrom } from "@/lib/series-store";

type Field = "date" | "description" | "amount" | "category" | "repeat" | "installments";

export interface ExpenseFormState {
  errors?: Partial<Record<Field, string[]>>;
  message?: string;
  /** Lo que se envió, para no perderlo si hay errores. */
  values?: Record<Field, string>;
  /** Cambia en cada envío para que el formulario se vuelva a montar. */
  nonce: number;
  /** Fecha del último gasto guardado (se mantiene para cargar varios seguidos). */
  lastDate?: string;
  /** Mes al que conviene ir para ver lo que se cargó (ej. la primera cuota). */
  goTo?: { param: string; label: string };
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

const repeatSchema = z.discriminatedUnion("repeat", [
  z.object({ repeat: z.literal("NONE") }),
  z.object({ repeat: z.literal("RECURRING") }),
  z.object({
    repeat: z.literal("INSTALLMENTS"),
    installments: z.coerce
      .number({ message: "Indicá la cantidad de cuotas." })
      .int("La cantidad de cuotas tiene que ser un número entero.")
      .min(2, "Tienen que ser al menos 2 cuotas.")
      .max(MAX_INSTALLMENTS, `Como máximo ${MAX_INSTALLMENTS} cuotas.`),
  }),
]);

function readValues(formData: FormData): Record<Field, string> {
  const get = (name: string) => String(formData.get(name) ?? "");
  return {
    date: get("date"),
    description: get("description"),
    amount: get("amount"),
    category: get("category"),
    repeat: get("repeat") || "NONE",
    installments: get("installments"),
  };
}

function monthGoTo(monthIndex: number) {
  const { year, month } = fromMonthIndex(monthIndex);
  return { param: `${year}-${String(month).padStart(2, "0")}`, label: shortMonthTitle(year, month) };
}

export async function saveExpense(prev: ExpenseFormState, formData: FormData): Promise<ExpenseFormState> {
  const values = readValues(formData);
  const nonce = prev.nonce + 1;
  const id = Number(formData.get("id")) || null;

  const parsed = expenseSchema.safeParse(values);
  const parsedRepeat = id ? null : repeatSchema.safeParse(values);
  if (!parsed.success || (parsedRepeat && !parsedRepeat.success)) {
    const errors = {
      ...(parsed.success ? {} : z.flattenError(parsed.error).fieldErrors),
      ...(parsedRepeat && !parsedRepeat.success ? z.flattenError(parsedRepeat.error).fieldErrors : {}),
    };
    return { errors, values, nonce };
  }

  const { date, description, amount, category } = parsed.data;
  const fields = { description, amountCents: amount, category };

  if (id) {
    const existing = await prisma.expense.findUnique({ where: { id } });
    if (!existing) return { message: "Este gasto ya no existe.", values, nonce };
    await prisma.expense.update({ where: { id }, data: { ...fields, date: isoToStoredDate(date) } });
    if (formData.get("applyToFollowing") === "on" && existing.seriesId && existing.seriesNumber) {
      await updateSeriesFrom(existing.seriesId, existing.seriesNumber + 1, fields);
    }
    revalidatePath("/");
    redirect(`/?mes=${date.slice(0, 7)}`);
  }

  const repeat = parsedRepeat!.data;
  const dateMonth = monthIndexOfISO(date);
  const day = Number(date.slice(8, 10));
  const now = currentYearMonth();
  const currentMonth = toMonthIndex(now.year, now.month);

  if (repeat.repeat === "RECURRING") {
    await createSeries(
      { ...fields, kind: "RECURRING", day, startMonth: dateMonth, count: null },
      Math.max(currentMonth, dateMonth),
    );
    revalidatePath("/");
    return { message: `Gasto recurrente agregado: se carga el día ${day} de cada mes.`, nonce, lastDate: date };
  }

  if (repeat.repeat === "INSTALLMENTS") {
    const n = repeat.installments;
    const startMonth = dateMonth + 1; // la primera cuota cae el mes siguiente a la compra
    await createSeries({ ...fields, kind: "INSTALLMENTS", day, startMonth, count: n }, startMonth + n - 1);
    revalidatePath("/");
    const first = monthGoTo(startMonth);
    const last = monthGoTo(startMonth + n - 1);
    return {
      message: `Se cargaron ${n} cuotas, de ${first.label} a ${last.label}.`,
      nonce,
      lastDate: date,
      goTo: first,
    };
  }

  await prisma.expense.create({ data: { ...fields, date: isoToStoredDate(date) } });
  revalidatePath("/");
  return { message: "Gasto agregado.", nonce, lastDate: date };
}

/** `scope`: "one" borra solo este gasto; "following" también los siguientes de su serie (y la corta). */
export async function deleteExpense(id: number, scope: "one" | "following" = "one"): Promise<{ ok: boolean }> {
  if (!Number.isInteger(id)) return { ok: false };
  const existing = await prisma.expense.findUnique({ where: { id } });
  if (!existing) return { ok: true };

  if (scope === "following" && existing.seriesId && existing.seriesNumber) {
    await stopSeriesFrom(existing.seriesId, existing.seriesNumber);
  } else {
    await prisma.expense.deleteMany({ where: { id } });
  }
  revalidatePath("/");
  return { ok: true };
}
