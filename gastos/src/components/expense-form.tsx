"use client";

import Link from "next/link";
import { useActionState } from "react";
import { saveExpense, type ExpenseFormState } from "@/app/actions";
import { CATEGORIES, CATEGORY_LABELS } from "@/lib/categories";
import { buttonStyles, inputStyles } from "./ui";

interface ExpenseFormProps {
  /** Si viene, el formulario edita ese gasto. */
  expense?: { id: number; date: string; description: string; amount: string; category: string };
  defaultDate: string;
  cancelHref?: string;
}

function FieldError({ messages }: { messages?: string[] }) {
  return messages?.[0] ? <p className="mt-1 text-xs text-rose-600">{messages[0]}</p> : null;
}

export function ExpenseForm({ expense, defaultDate, cancelHref }: ExpenseFormProps) {
  const [state, formAction, pending] = useActionState<ExpenseFormState, FormData>(saveExpense, { nonce: 0 });
  const initial = state.values ?? {
    date: state.lastDate ?? expense?.date ?? defaultDate,
    description: expense?.description ?? "",
    amount: expense?.amount ?? "",
    category: expense?.category ?? "",
  };
  const errors = state.errors ?? {};

  return (
    // La key vuelve a montar el formulario en cada envío: queda vacío al agregar
    // y conserva lo escrito si hubo errores.
    <form key={state.nonce} action={formAction} className="grid gap-3 sm:grid-cols-2 lg:grid-cols-[9rem_1fr_9rem_11rem_auto] lg:items-start">
      {expense && <input type="hidden" name="id" value={expense.id} />}

      <label className="text-sm font-medium">
        Fecha
        <input name="date" type="date" required defaultValue={initial.date} aria-invalid={!!errors.date} className={inputStyles} />
        <FieldError messages={errors.date} />
      </label>

      <label className="text-sm font-medium">
        Descripción
        <input
          name="description"
          required
          maxLength={120}
          placeholder="Ej: Verdulería"
          defaultValue={initial.description}
          aria-invalid={!!errors.description}
          autoFocus={state.nonce > 0 && !state.errors}
          className={inputStyles}
        />
        <FieldError messages={errors.description} />
      </label>

      <label className="text-sm font-medium">
        Monto ($)
        <input
          name="amount"
          required
          inputMode="decimal"
          autoComplete="off"
          placeholder="0,00"
          defaultValue={initial.amount}
          aria-invalid={!!errors.amount}
          className={`${inputStyles} tabular-nums`}
        />
        <FieldError messages={errors.amount} />
      </label>

      <label className="text-sm font-medium">
        Categoría
        <select name="category" required defaultValue={initial.category} aria-invalid={!!errors.category} className={inputStyles}>
          <option value="" disabled>
            Elegí…
          </option>
          {CATEGORIES.map((c) => (
            <option key={c} value={c}>
              {CATEGORY_LABELS[c]}
            </option>
          ))}
        </select>
        <FieldError messages={errors.category} />
      </label>

      <div className="flex gap-2 sm:col-span-2 lg:col-span-1 lg:mt-6">
        <button type="submit" className={`${buttonStyles.primary} flex-1 lg:flex-none`} disabled={pending}>
          {pending ? "Guardando…" : expense ? "Guardar cambios" : "Agregar"}
        </button>
        {cancelHref && (
          <Link href={cancelHref} className={buttonStyles.secondary}>
            Cancelar
          </Link>
        )}
      </div>

      {state.message && (
        <p role="status" className={`text-sm sm:col-span-2 lg:col-span-5 ${state.errors || state.values ? "text-rose-600" : "text-emerald-700"}`}>
          {state.message}
        </p>
      )}
    </form>
  );
}
