import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();

/** Gastos de ejemplo para el mes actual y el anterior. */
const SAMPLE: [day: number, description: string, pesos: number, category: string][] = [
  [1, "Alquiler", 450000, "VIVIENDA"],
  [2, "Supermercado", 68250.5, "SUPERMERCADO"],
  [3, "SUBE", 15000, "TRANSPORTE"],
  [4, "Luz", 32400, "SERVICIOS"],
  [4, "Internet", 24999, "SERVICIOS"],
  [5, "Cena con amigos", 38000, "COMIDA"],
  [6, "Farmacia", 12750, "SALUD"],
  [8, "Verdulería", 9800, "SUPERMERCADO"],
  [10, "Cine", 14000, "OCIO"],
  [12, "Zapatillas", 95000, "ROPA"],
];

function argentinaToday() {
  const [y, m, d] = new Intl.DateTimeFormat("en-CA", { timeZone: "America/Argentina/Buenos_Aires" })
    .format(new Date())
    .split("-")
    .map(Number);
  return { y, m, d };
}

async function main() {
  await prisma.expense.deleteMany();
  const { y, m, d: today } = argentinaToday();

  const data = [];
  for (const [offset, factor] of [[0, 1], [-1, 0.9]] as const) {
    for (const [day, description, pesos, category] of SAMPLE) {
      // En el mes actual solo cargamos los días que ya pasaron.
      if (offset === 0 && day > today) continue;
      data.push({
        date: new Date(Date.UTC(y, m - 1 + offset, day, 12)),
        description,
        amountCents: Math.round(pesos * factor * 100),
        category,
      });
    }
  }

  await prisma.expense.createMany({ data });
  console.log(`Se cargaron ${data.length} gastos de ejemplo.`);
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
