// Motor de recetas recomendadas: cruza los productos comprados (tickets) con las recetas guardadas.
import { INGREDIENTES, type Ingrediente } from '../data/ingredientes';
import { RECETAS_DULCES } from '../data/recetas-dulces';
import { RECETAS_LIGERAS } from '../data/recetas-ligeras';
import { RECETAS_PRINCIPALES } from '../data/recetas-principales';

export type TipoReceta = 'D' | 'C' | 'N' | 'P' | 'A';
export const NOMBRE_TIPO: Record<TipoReceta, string> = {
  D: 'Desayuno',
  C: 'Comida',
  N: 'Cena',
  P: 'Postre',
  A: 'Aperitivo',
};

export type Receta = {
  id: number;
  nombre: string;
  tipos: TipoReceta[];
  minutos: number;
  ingredientes: { id: string; cantidad: string }[];
  pasos: string[];
};

export const INGREDIENTE_POR_ID: Record<string, Ingrediente> = Object.fromEntries(
  INGREDIENTES.map((i) => [i.id, i]),
);

// --- Lectura de las recetas (formato compacto de una línea) ---
let recetasCache: Receta[] | null = null;

export function todasLasRecetas(): Receta[] {
  if (recetasCache) return recetasCache;
  const lineas = [RECETAS_PRINCIPALES, RECETAS_LIGERAS, RECETAS_DULCES]
    .join('\n')
    .split('\n')
    .map((l) => l.trim())
    .filter(Boolean);
  recetasCache = lineas.map((linea, i) => {
    const [nombre, tipos, minutos, ingredientes, pasos] = linea.split('|');
    return {
      id: i + 1,
      nombre,
      tipos: tipos.split('') as TipoReceta[],
      minutos: Number(minutos),
      ingredientes: ingredientes.split(',').map((x) => {
        const [id, cantidad = ''] = x.split(':');
        return { id: id.trim(), cantidad: cantidad.trim() };
      }),
      pasos: pasos.split(';').map((p) => p.trim()),
    };
  });
  return recetasCache;
}

export function recetaPorId(id: number): Receta | undefined {
  return todasLasRecetas().find((r) => r.id === id);
}

// --- Reconocer ingredientes en el nombre de un producto del ticket ---

/** "Lacón Horno" → "LACON HORNO" (mayúsculas, sin tildes, solo letras y números). */
export function normalizarTexto(t: string): string {
  return ` ${t
    .toUpperCase()
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/[^A-Z0-9]+/g, ' ')
    .trim()} `;
}

const regexCache = new Map<string, RegExp>();
function regexDeClave(clave: string): RegExp {
  let r = regexCache.get(clave);
  if (!r) {
    // Cada palabra: con * acepta cualquier final; sin *, también su plural
    const palabras = clave
      .split(' ')
      .map((p) => (p.endsWith('*') ? `${p.slice(0, -1)}[A-Z0-9]*` : `${p}(?:S|ES)?`));
    // Entre palabras de la clave se admiten otras palabras cortas ("PAN DE MOLDE" ≈ "PAN MOLDE")
    const cuerpo = palabras.join(' (?:[A-Z]{1,3} )?');
    r = new RegExp(` ${cuerpo} `);
    regexCache.set(clave, r);
  }
  return r;
}

const coincide = (texto: string, claves: string[]) => claves.some((c) => regexDeClave(c).test(texto));

/** Ingredientes que corresponden a un producto (p. ej. "TOMATE FRITO" → tomate_frito). */
export function ingredientesDeProducto(nombreProducto: string): string[] {
  const texto = normalizarTexto(nombreProducto);
  return INGREDIENTES.filter(
    (i) => !i.basico && coincide(texto, i.claves) && !(i.excluye && coincide(texto, i.excluye)),
  ).map((i) => i.id);
}

// --- Recomendaciones ---

export type Recomendacion = {
  receta: Receta;
  tengo: string[];
  faltan: string[];
};

/**
 * Ordena las recetas según lo que tienes: primero las que puedes hacer ya,
 * luego las que les falta poco. Los básicos de despensa no cuentan como que falten.
 * Con `incluirTodas` también devuelve recetas en las que no tienes nada (para buscar).
 */
export function recomendar(tengo: Set<string>, maxFaltan = 2, incluirTodas = false): Recomendacion[] {
  const res: Recomendacion[] = [];
  for (const receta of todasLasRecetas()) {
    const necesarios = receta.ingredientes
      .map((i) => i.id)
      .filter((id) => !INGREDIENTE_POR_ID[id]?.basico);
    const tengoAqui = necesarios.filter((id) => tengo.has(id));
    const faltan = necesarios.filter((id) => !tengo.has(id));
    if (!incluirTodas && (tengoAqui.length === 0 || faltan.length > maxFaltan)) continue;
    res.push({ receta, tengo: tengoAqui, faltan });
  }
  return res.sort(
    (a, b) =>
      a.faltan.length - b.faltan.length ||
      b.tengo.length - a.tengo.length ||
      a.receta.minutos - b.receta.minutos,
  );
}
