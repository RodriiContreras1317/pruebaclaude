const MAX_CENTS = 100_000_000_000; // $ 1.000.000.000,00

/**
 * Convierte lo que escribe el usuario a centavos, con formato argentino.
 * Acepta "1500", "1500,5", "1.500,50", "$ 1.500", y también "1500.50" (punto decimal).
 * Devuelve null si no es un monto válido y positivo.
 */
export function parseAmount(input: string): number | null {
  const s = input.replace(/[\s$]/g, "");
  if (s === "") return null;

  let normalized: string;
  if (s.includes(",")) {
    // Coma decimal: los puntos son separadores de miles.
    if (!/^\d{1,3}(\.\d{3})*,\d{1,2}$|^\d+,\d{1,2}$/.test(s)) return null;
    normalized = s.replace(/\./g, "").replace(",", ".");
  } else if (/^\d{1,3}(\.\d{3})+$/.test(s)) {
    // "1.500" o "1.500.000": puntos de miles.
    normalized = s.replace(/\./g, "");
  } else if (/^\d+(\.\d{1,2})?$/.test(s)) {
    normalized = s;
  } else {
    return null;
  }

  const [int, dec = ""] = normalized.split(".");
  const cents = Number(int) * 100 + Number(dec.padEnd(2, "0"));
  if (!Number.isSafeInteger(cents) || cents <= 0 || cents > MAX_CENTS) return null;
  return cents;
}

const formatter = new Intl.NumberFormat("es-AR", {
  style: "currency",
  currency: "ARS",
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});

/** 150050 -> "$ 1.500,50" */
export function formatMoney(cents: number): string {
  return formatter.format(cents / 100);
}

/** 150050 -> "1500,50" (para precargar el campo de monto al editar). */
export function centsToInput(cents: number): string {
  const int = Math.floor(cents / 100);
  const dec = cents % 100;
  return dec === 0 ? String(int) : `${int},${String(dec).padStart(2, "0")}`;
}
