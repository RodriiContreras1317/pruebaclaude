"use client";

import { useState, useTransition } from "react";
import { deleteExpense } from "@/app/actions";
import { ConfirmDialog } from "./confirm-dialog";
import { TrashIcon } from "./icons";
import { buttonStyles } from "./ui";

export function DeleteExpenseButton({ id, description }: { id: number; description: string }) {
  const [open, setOpen] = useState(false);
  const [pending, startTransition] = useTransition();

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
        title="¿Eliminar gasto?"
        confirmLabel="Eliminar"
        pending={pending}
        onCancel={() => setOpen(false)}
        onConfirm={() =>
          startTransition(async () => {
            await deleteExpense(id);
            setOpen(false);
          })
        }
      >
        Se va a eliminar <strong>{description}</strong>. Esta acción no se puede deshacer.
      </ConfirmDialog>
    </>
  );
}
