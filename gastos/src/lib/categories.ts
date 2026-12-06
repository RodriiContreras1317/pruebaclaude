export const CATEGORIES = [
  "COMIDA",
  "SUPERMERCADO",
  "TRANSPORTE",
  "VIVIENDA",
  "SERVICIOS",
  "SALUD",
  "EDUCACION",
  "OCIO",
  "ROPA",
  "OTROS",
] as const;

export type Category = (typeof CATEGORIES)[number];

export const CATEGORY_LABELS: Record<Category, string> = {
  COMIDA: "Comida y salidas",
  SUPERMERCADO: "Supermercado",
  TRANSPORTE: "Transporte",
  VIVIENDA: "Vivienda",
  SERVICIOS: "Servicios",
  SALUD: "Salud",
  EDUCACION: "Educación",
  OCIO: "Ocio",
  ROPA: "Ropa",
  OTROS: "Otros",
};

/** Clase de Tailwind para el punto/barra de cada categoría. */
export const CATEGORY_COLORS: Record<Category, string> = {
  COMIDA: "bg-orange-500",
  SUPERMERCADO: "bg-emerald-500",
  TRANSPORTE: "bg-sky-500",
  VIVIENDA: "bg-indigo-500",
  SERVICIOS: "bg-amber-500",
  SALUD: "bg-rose-500",
  EDUCACION: "bg-violet-500",
  OCIO: "bg-pink-500",
  ROPA: "bg-teal-500",
  OTROS: "bg-slate-400",
};

export function isCategory(value: unknown): value is Category {
  return typeof value === "string" && (CATEGORIES as readonly string[]).includes(value);
}
