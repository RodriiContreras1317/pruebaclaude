import { Prisma } from "@prisma/client";
import { prisma } from "./db";
import { isoToStoredDate } from "./dates";
import { lastOccurrence, occurrenceISO, occurrencesThrough } from "./series";

type SeriesRow = Prisma.SeriesGetPayload<object>;

function isConflict(e: unknown) {
  return e instanceof Prisma.PrismaClientKnownRequestError && (e.code === "P2002" || e.code === "P2025");
}

/** Crea las repeticiones que falten de una serie, hasta el mes `throughMonth` inclusive. */
async function generate(series: SeriesRow, throughMonth: number) {
  const target = occurrencesThrough(series.startMonth, lastOccurrence(series.count, series.stoppedAfter), throughMonth);
  for (let n = series.generated + 1; n <= target; n++) {
    try {
      // El update con `generated: n - 1` evita duplicados si dos pedidos generan a la vez.
      await prisma.$transaction([
        prisma.expense.create({
          data: {
            date: isoToStoredDate(occurrenceISO(series.startMonth, series.day, n)),
            description: series.description,
            amountCents: series.amountCents,
            category: series.category,
            seriesId: series.id,
            seriesNumber: n,
          },
        }),
        prisma.series.update({ where: { id: series.id, generated: n - 1 }, data: { generated: n } }),
      ]);
    } catch (e) {
      if (isConflict(e)) return; // otro pedido ya la generó
      throw e;
    }
  }
}

/** Asegura que todos los gastos recurrentes y cuotas estén creados hasta ese mes. */
export async function generateAllThrough(throughMonth: number) {
  const pending = await prisma.series.findMany({ where: { startMonth: { lte: throughMonth } } });
  for (const series of pending) {
    const last = lastOccurrence(series.count, series.stoppedAfter);
    if (last !== null && series.generated >= last) continue;
    await generate(series, throughMonth);
  }
}

export async function createSeries(data: Omit<SeriesRow, "id" | "generated" | "createdAt" | "stoppedAfter">, throughMonth: number) {
  const series = await prisma.series.create({ data });
  await generate(series, throughMonth);
  return series;
}

/**
 * Corta la serie antes de la repetición `n`: borra esa y las siguientes,
 * y deja de generar nuevas.
 */
export async function stopSeriesFrom(seriesId: number, n: number) {
  await prisma.$transaction(async (tx) => {
    await tx.expense.deleteMany({ where: { seriesId, seriesNumber: { gte: n } } });
    if (n <= 1) {
      await tx.series.deleteMany({ where: { id: seriesId } });
    } else {
      const series = await tx.series.findUnique({ where: { id: seriesId } });
      if (!series) return;
      await tx.series.update({
        where: { id: seriesId },
        data: { stoppedAfter: n - 1, generated: Math.min(series.generated, n - 1) },
      });
    }
  });
}

/** Cambia descripción, monto y categoría desde la repetición `n` en adelante (y las futuras). */
export async function updateSeriesFrom(
  seriesId: number,
  n: number,
  data: { description: string; amountCents: number; category: string },
) {
  await prisma.$transaction([
    prisma.expense.updateMany({ where: { seriesId, seriesNumber: { gte: n } }, data }),
    prisma.series.updateMany({ where: { id: seriesId }, data }),
  ]);
}
