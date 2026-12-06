"use client";

import { useState, useTransition } from "react";
import { deleteExpense } from "@/app/actions";
import type { SeriesKind } from "@/lib/series";
import { ConfirmDialog } from "./confirm-dialog";
import { TrashIcon } from "./icons";
import { buttonStyles } from "./ui";

interface DeleteExpenseButtonProps {
  id: number;
  description: string;
  /** Si el gasto es parte de un recurrente o de cuotas. */
  seriesKind?: SeriesKind;
}

export function DeleteExpenseButton({ id, description, seriesKind }: DeleteExpenseButtonProps) {
  const [open, setOpen] = useState(false);
  const [pending, startTransition] = useTransition();

  const remove = (scope: "one" | "following") =>
    startTransition(async () => {
      await deleteExpense(id, scope);
      setOpen(false);
    });

  const following = seriesKind === "INSTALLMENTS" ? "Esta y las siguientes" : "Este y los siguientes";

  return (
    <>
      <button
        type="button"
        className={`${buttonStyles.icon} hover:bg-rose-50 hover:text-rose-600`}
        onClick={() => setOpen(true)}
        aria-label={`Eliminar ${description}`}
        title="Eliminar"
      >
        <TrashIcon className="size-4.5" />
      </button>
      <ConfirmDialog
        open={open}
        title={seriesKind === "INSTALLMENTS" ? "¿Eliminar cuota?" : "¿Eliminar gasto?"}
        confirmLabel={seriesKind ? "Solo este mes" : "Eliminar"}
        pending={pending}
        onCancel={() => setOpen(false)}
        onConfirm={() => remove("one")}
        extraAction={seriesKind ? { label: following, onClick: () => remove("following") } : undefined}
      >
        {seriesKind === "INSTALLMENTS" ? (
          <>
            <strong>{description}</strong> es una compra en cuotas. Podés borrar solo la cuota de este mes, o esta y
            todas las que siguen.
          </>
        ) : seriesKind ? (
          <>
            <strong>{description}</strong> se repite todos los meses. Podés borrar solo el de este mes, o este y los
            siguientes (deja de repetirse).
          </>
        ) : (
          <>
            Se va a eliminar <strong>{description}</strong>. Esta acción no se puede deshacer.
          </>
        )}
      </ConfirmDialog>
    </>
  );
}
