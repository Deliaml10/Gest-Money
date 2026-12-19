const formatter = new Intl.NumberFormat('es-ES', { style: 'currency', currency: 'EUR' });

export function formatEuros(cantidad: number): string {
  return formatter.format(cantidad);
}

/** Convierte "12,50" o "12.50" en 12.5. Devuelve NaN si no es válido. */
export function parseImporte(texto: string): number {
  const limpio = texto.trim().replace(/\s/g, '').replace(',', '.');
  if (!/^\d+(\.\d{1,2})?$/.test(limpio)) return NaN;
  return Number(limpio);
}

const MESES = [
  'enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio',
  'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre',
];

export function nombreMes(fecha: Date): string {
  return `${MESES[fecha.getMonth()]} ${fecha.getFullYear()}`;
}

export function esMismoMes(isoFecha: string, ref: Date): boolean {
  const f = new Date(isoFecha);
  return f.getFullYear() === ref.getFullYear() && f.getMonth() === ref.getMonth();
}

// --- Meses: se identifican con una clave "AAAA-MM" (p. ej. "2026-11") ---

export function claveMes(fecha: Date = new Date()): string {
  return `${fecha.getFullYear()}-${String(fecha.getMonth() + 1).padStart(2, '0')}`;
}

export function claveMesDeIso(isoFecha: string): string {
  return claveMes(new Date(isoFecha));
}

/** Primer día del mes de una clave "AAAA-MM". */
export function fechaDeClave(clave: string): Date {
  const [a, m] = clave.split('-').map(Number);
  return new Date(a, m - 1, 1);
}

export function nombreMesClave(clave: string): string {
  return nombreMes(fechaDeClave(clave));
}

/** Suma (o resta) meses a una clave: sumarMeses("2026-01", -1) = "2025-12". */
export function sumarMeses(clave: string, n: number): string {
  const f = fechaDeClave(clave);
  return claveMes(new Date(f.getFullYear(), f.getMonth() + n, 1));
}

/**
 * Fecha para un gasto que se apunta mientras se ve un mes: hoy si es el mes actual;
 * si es un mes pasado, el mismo día de ese mes (o su último día).
 */
export function fechaParaMes(clave: string): string {
  const hoy = new Date();
  if (clave === claveMes(hoy)) return hoy.toISOString();
  const f = fechaDeClave(clave);
  const ultimoDia = new Date(f.getFullYear(), f.getMonth() + 1, 0).getDate();
  return new Date(f.getFullYear(), f.getMonth(), Math.min(hoy.getDate(), ultimoDia), 12).toISOString();
}

export function formatFecha(isoFecha: string): string {
  const f = new Date(isoFecha);
  return f.toLocaleDateString('es-ES', { day: 'numeric', month: 'short' });
}

export function nuevoId(): string {
  return `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`;
}
