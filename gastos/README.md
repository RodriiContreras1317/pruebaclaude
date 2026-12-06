# Gastos del mes

Anotador de gastos mensuales. Es una app independiente del CRM que vive en la raíz del repo: tiene sus propias dependencias y su propia base de datos.

Hecho con **Next.js 16**, **TypeScript**, **Tailwind CSS 4** y **Prisma + SQLite**.

## Qué hace

- Cargar gastos con fecha, descripción, monto y categoría.
- Ver los gastos de cada mes agrupados por día, con el total diario.
- Total del mes, comparado con el mes anterior, y desglose por categoría con porcentajes.
- **Gastos recurrentes**: se cargan solos el mismo día de todos los meses siguientes (alquiler, internet, gimnasio…).
- **Compras en cuotas**: escribís el valor de cada cuota y la cantidad, y se cargan en los meses siguientes. La primera cuota cae el mes siguiente a la compra.
- Editar y eliminar gastos. En los recurrentes y las cuotas podés borrar solo el de ese mes, o ese y los siguientes. Al editar, podés aplicar el cambio también a los meses siguientes (por ejemplo, si aumenta el alquiler).
- Navegar entre meses (`/?mes=2026-11`).

El monto acepta formato argentino: `1500`, `1.500`, `1.500,50` o `1500.50`. Se guarda en centavos para no tener errores de redondeo.

## Uso

Todos los comandos se corren dentro de la carpeta `gastos/`:

```bash
cd gastos
npm install        # instala dependencias y genera el cliente de Prisma
npm run db:setup   # crea la base SQLite y carga gastos de ejemplo
npm run dev        # http://localhost:3001
```

Usa el puerto **3001** para poder correr al mismo tiempo que el CRM (3000).

| Comando | Qué hace |
| --- | --- |
| `npm test` | Tests unitarios (Vitest) |
| `npm run typecheck` | Chequeo de tipos |
| `npm run lint` | ESLint |
| `npm run build` y `npm start` | Build de producción y servidor |
| `npm run db:seed` | Vuelve a cargar los gastos de ejemplo (**borra los existentes**) |
| `npm run db:reset` | Borra la base, la recrea y carga el seed |

La base se guarda en `gastos/prisma/dev.db` y está en `.gitignore`. Para arrancar sin datos de ejemplo, usá `npx prisma migrate deploy` en lugar de `npm run db:setup`.

## Estructura

- `src/app/page.tsx`: pantalla principal (mes, formulario, resumen y lista).
- `src/app/gastos/[id]/editar/page.tsx`: edición de un gasto.
- `src/app/actions.ts`: server actions para guardar y eliminar.
- `src/lib/money.ts`: parseo y formato de montos.
- `src/lib/categories.ts`: categorías, nombres y colores.
- `src/lib/summary.ts`: totales por categoría y agrupado por día.
- `src/lib/series.ts` y `src/lib/series-store.ts`: gastos recurrentes y en cuotas. Cada repetición se guarda como un gasto común; las de los recurrentes se crean a medida que llega (o se consulta) cada mes.

## Actualizar a una versión nueva

Si ya tenías la app instalada, después de bajar los cambios corré esto para actualizar la base **sin perder tus gastos**:

```bash
npm install
npx prisma migrate deploy
```
