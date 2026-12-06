"use client";

import Link from "next/link";
import { useActionState, useState } from "react";
import { saveExpense, type ExpenseFormState } from "@/app/actions";
import { CATEGORIES, CATEGORY_LABELS } from "@/lib/categories";
import { parseAmount } from "@/lib/money";
import { describeSchedule, type Repeat } from "@/lib/schedule";
import { MAX_INSTALLMENTS, seriesLabel, type SeriesKind } from "@/lib/series";
import { buttonStyles, inputStyles } from "./ui";

interface ExpenseFormProps {
  /** Si viene, el formulario edita ese gasto. */
  expense?: {
    id: number;
    date: string;
    description: string;
    amount: string;
    category: string;
    series: { kind: SeriesKind; number: number; count: number | null } | null;
  };
  defaultDate: string;
  cancelHref?: string;
}

type Values = Record<"date" | "description" | "amount" | "category" | "repeat" | "installments", string>;

const REPEAT_OPTIONS: { value: Repeat; label: string }[] = [
  { value: "NONE", label: "Una vez" },
  { value: "RECURRING", label: "Recurrente" },
  { value: "INSTALLMENTS", label: "En cuotas" },
];
const QUICK_INSTALLMENTS = [3, 6, 12];

function FieldError({ messages }: { messages?: string[] }) {
  return messages?.[0] ? <p className="mt-1 text-xs text-rose-600">{messages[0]}</p> : null;
}

export function ExpenseForm({ expense, defaultDate, cancelHref }: ExpenseFormProps) {
  const [state, formAction, pending] = useActionState<ExpenseFormState, FormData>(saveExpense, { nonce: 0 });
  const initial: Values = state.values ?? {
    date: state.lastDate ?? expense?.date ?? defaultDate,
    description: expense?.description ?? "",
    amount: expense?.amount ?? "",
    category: expense?.category ?? "",
    repeat: "NONE",
    installments: "3",
  };

  return (
    // La key vuelve a montar el formulario en cada envío: queda vacío al agregar
    // y conserva lo escrito si hubo errores.
    <FormFields
      key={state.nonce}
      state={state}
      initial={initial}
      formAction={formAction}
      pending={pending}
      expense={expense}
      cancelHref={cancelHref}
    />
  );
}

function FormFields({
  state,
  initial,
  formAction,
  pending,
  expense,
  cancelHref,
}: {
  state: ExpenseFormState;
  initial: Values;
  formAction: (formData: FormData) => void;
  pending: boolean;
  expense: ExpenseFormProps["expense"];
  cancelHref?: string;
}) {
  const errors = state.errors ?? {};
  const [date, setDate] = useState(initial.date);
  const [amount, setAmount] = useState(initial.amount);
  const [repeat, setRepeat] = useState<Repeat>(
    initial.repeat === "RECURRING" || initial.repeat === "INSTALLMENTS" ? initial.repeat : "NONE",
  );
  const [installments, setInstallments] = useState(initial.installments);
  const preview = describeSchedule(repeat, date, Number(installments), parseAmount(amount));
  const isError = !!(state.errors || state.values);

  return (
    <form action={formAction} className="grid gap-4">
      {expense && <input type="hidden" name="id" value={expense.id} />}

      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-[10rem_1fr_10rem_12rem] lg:items-start">
        <label className="text-sm font-medium">
          {repeat === "INSTALLMENTS" ? "Fecha de compra" : "Fecha"}
          <input
            name="date"
            type="date"
            required
            value={date}
            onChange={(e) => setDate(e.target.value)}
            aria-invalid={!!errors.date}
            className={inputStyles}
          />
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
          {repeat === "INSTALLMENTS" ? "Valor de cada cuota ($)" : "Monto ($)"}
          <input
            name="amount"
            required
            inputMode="decimal"
            autoComplete="off"
            placeholder="0,00"
            value={amount}
            onChange={(e) => setAmount(e.target.value)}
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
      </div>

      {!expense && (
        <div className="flex flex-wrap items-end gap-x-4 gap-y-3">
          <fieldset className="w-full sm:w-auto">
            <legend className="text-sm font-medium">¿Se repite?</legend>
            <div className="mt-1 grid grid-cols-3 rounded-lg bg-slate-100 p-1 sm:inline-flex">
              {REPEAT_OPTIONS.map((option) => (
                <label
                  key={option.value}
                  className="cursor-pointer rounded-md px-2 py-1.5 text-center text-sm whitespace-nowrap sm:px-3 font-medium text-slate-600 has-checked:bg-white has-checked:text-slate-900 has-checked:shadow-sm has-focus-visible:ring-2 has-focus-visible:ring-slate-400"
                >
                  <input
                    type="radio"
                    name="repeat"
                    value={option.value}
                    checked={repeat === option.value}
                    onChange={() => setRepeat(option.value)}
                    className="sr-only"
                  />
                  {option.label}
                </label>
              ))}
            </div>
          </fieldset>

          {repeat === "INSTALLMENTS" && (
            <div>
              <label className="text-sm font-medium" htmlFor="installments">
                Cantidad de cuotas
              </label>
              <div className="mt-1 flex items-center gap-1.5">
                <input
                  id="installments"
                  name="installments"
                  type="number"
                  inputMode="numeric"
                  min={2}
                  max={MAX_INSTALLMENTS}
                  step={1}
                  required
                  value={installments}
                  onChange={(e) => setInstallments(e.target.value)}
                  aria-invalid={!!errors.installments}
                  className="block w-20 rounded-lg border border-slate-300 bg-white px-3 py-2 text-base tabular-nums shadow-sm outline-none focus:border-slate-500 focus:ring-2 focus:ring-slate-200 aria-invalid:border-rose-400 md:text-sm"
                />
                {QUICK_INSTALLMENTS.map((n) => (
                  <button
                    key={n}
                    type="button"
                    onClick={() => setInstallments(String(n))}
                    aria-pressed={installments === String(n)}
                    className="rounded-md border border-slate-300 px-2.5 py-2 text-sm font-medium text-slate-600 hover:bg-slate-50 aria-pressed:border-slate-900 aria-pressed:bg-slate-900 aria-pressed:text-white"
                  >
                    {n}
                  </button>
                ))}
              </div>
              <FieldError messages={errors.installments} />
            </div>
          )}
        </div>
      )}

      {expense?.series && (
        <div className="rounded-lg bg-slate-50 px-3 py-2.5 text-sm text-slate-600">
          <p>
            Este gasto es parte de {expense.series.kind === "INSTALLMENTS" ? "una compra en cuotas" : "un gasto recurrente"} (
            {seriesLabel(expense.series.kind, expense.series.number, expense.series.count)}).
          </p>
          <label className="mt-2 flex items-start gap-2 font-medium text-slate-800">
            <input type="checkbox" name="applyToFollowing" className="mt-0.5 size-4" />
            Aplicar la descripción, el monto y la categoría también a {expense.series.kind === "INSTALLMENTS" ? "las cuotas siguientes" : "los meses siguientes"}
          </label>
        </div>
      )}

      {preview && <p className="-mt-1 text-sm text-sky-800">{preview}</p>}

      <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
        <div className="flex gap-2">
          <button type="submit" className={buttonStyles.primary} disabled={pending}>
            {pending ? "Guardando…" : expense ? "Guardar cambios" : "Agregar"}
          </button>
          {cancelHref && (
            <Link href={cancelHref} className={buttonStyles.secondary}>
              Cancelar
            </Link>
          )}
        </div>
        {state.message && (
          <p role="status" className={`text-sm ${isError ? "text-rose-600" : "text-emerald-700"}`}>
            {state.message}{" "}
            {state.goTo && (
              <Link href={`/?mes=${state.goTo.param}`} className="font-medium text-sky-700 underline">
                Ver {state.goTo.label}
              </Link>
            )}
          </p>
        )}
      </div>
    </form>
  );
}
