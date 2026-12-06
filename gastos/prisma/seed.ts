import { prisma } from "../src/lib/db";
import { currentYearMonth, isoToStoredDate } from "../src/lib/dates";
import { occurrenceISO, toMonthIndex } from "../src/lib/series";
import { createSeries, generateAllThrough } from "../src/lib/series-store";

/** Gastos únicos de ejemplo: [día, descripción, pesos, categoría]. */
const ONE_OFF: [number, string, number, string][] = [
  [2, "Supermercado", 68250.5, "SUPERMERCADO"],
  [3, "Carga SUBE", 15000, "TRANSPORTE"],
  [4, "Luz", 32400, "SERVICIOS"],
  [5, "Cena con amigos", 38000, "COMIDA"],
  [6, "Farmacia", 12750, "SALUD"],
  [8, "Verdulería", 9800, "SUPERMERCADO"],
  [10, "Cine", 14000, "OCIO"],
];

async function main() {
  await prisma.expense.deleteMany();
  await prisma.series.deleteMany();

  const now = currentYearMonth();
  const today = Number(new Intl.DateTimeFormat("en-CA", { timeZone: "America/Argentina/Buenos_Aires", day: "2-digit" }).format(new Date()));
  const current = toMonthIndex(now.year, now.month);
  const previous = current - 1;

  // Gastos únicos del mes anterior (completo) y del actual (hasta hoy).
  const data = [];
  for (const [monthIndex, factor] of [[previous, 0.9], [current, 1]] as const) {
    for (const [day, description, pesos, category] of ONE_OFF) {
      if (monthIndex === current && day > today) continue;
      data.push({
        date: isoToStoredDate(occurrenceISO(monthIndex, day, 1)),
        description,
        amountCents: Math.round(pesos * factor * 100),
        category,
      });
    }
  }
  await prisma.expense.createMany({ data });

  // Recurrentes desde el mes anterior.
  const recurring = { kind: "RECURRING", startMonth: previous, count: null };
  await createSeries({ ...recurring, description: "Alquiler", amountCents: 45000000, category: "VIVIENDA", day: 1 }, current);
  await createSeries({ ...recurring, description: "Internet", amountCents: 2499900, category: "SERVICIOS", day: 4 }, current);

  // Zapatillas compradas el mes anterior en 3 cuotas (la primera cae este mes).
  await createSeries(
    { kind: "INSTALLMENTS", description: "Zapatillas", amountCents: 3500000, category: "ROPA", day: 12, startMonth: current, count: 3 },
    current + 2,
  );

  await generateAllThrough(current);
  console.log(`Se cargaron ${await prisma.expense.count()} gastos de ejemplo.`);
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
