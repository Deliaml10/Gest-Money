import { createContext, ReactNode, useContext, useEffect, useMemo, useState } from 'react';
import { claveMes, claveMesDeIso, fechaParaMes, nuevoId, sumarMeses } from '../utils/format';
import { apartarIlegible, guardarDatos, leerDatos } from '../utils/almacen';
import { borrarFoto } from '../utils/fotos';
import { Tema, TEMA_POR_DEFECTO, TemaId, TEMAS } from '../utils/tema';

/** Apartado dentro de una categoría (p. ej. Casa → Alquiler) */
export type Subcategoria = { id: string; nombre: string };
export type Categoria = {
  id: string;
  nombre: string;
  color: string;
  emoji: string;
  subcategorias: Subcategoria[];
};
/** Línea de un ticket de compra */
export type Producto = { nombre: string; precio: number };
/** Datos de un ticket de compra (solo en la sección Compra) */
export type Ticket = { supermercado: string; productos: Producto[]; foto?: string };

/** La sección Compra es fija: no se puede borrar. */
export const ID_COMPRA = 'compra';

export type Gasto = {
  id: string;
  categoriaId: string;
  subcategoriaId?: string;
  importe: number;
  descripcion: string;
  fecha: string; // ISO
  ticket?: Ticket;
};

/** Aporte (importe positivo) o retirada (negativo) de la sección Ahorros */
export type MovimientoAhorro = { id: string; importe: number; nota: string; fecha: string };

/**
 * Dinero que te devuelven (un Bizum por tu parte de una cena, etc.).
 * Solo suma a lo disponible del mes en que llega: no cambia lo gastado en ninguna sección.
 */
export type Reembolso = {
  id: string;
  importe: number;
  nota: string;
  fecha: string;
  /** Gasto con el que está relacionado (solo para saber de dónde viene) */
  gastoId?: string;
};
export type DatosReembolso = { importe: number; nota: string; gastoId?: string };

/** Resumen de ahorro de un mes */
export type AhorroMes = {
  mes: string; // "AAAA-MM"
  /** dinero aportado a mano ese mes */
  aportes: number;
  /** dinero retirado ese mes (en positivo) */
  retiradas: number;
  /** aportes − retiradas */
  total: number;
};

/** Aviso cuando queda poco presupuesto en el mes */
export type Avisos = {
  activo: boolean;
  /** Avisar cuando lo disponible baje de esta cantidad (€) */
  umbral: number;
  /** Mes ("AAAA-MM") en el que ya se avisó, para no repetir */
  avisadoMes?: string;
};
const AVISOS_INICIALES: Avisos = { activo: true, umbral: 100 };

type Datos = {
  avisos: Avisos;
  /** Presupuesto actual (el último fijado) */
  presupuesto: number;
  /** Presupuesto de cada mes ("AAAA-MM" → importe). Un mes sin valor usa el del mes anterior más cercano. */
  presupuestosMes: Record<string, number>;
  temaId: TemaId;
  categorias: Categoria[];
  gastos: Gasto[];
  ahorros: MovimientoAhorro[];
  reembolsos: Reembolso[];
  /** Primer mes con datos ("AAAA-MM"): desde aquí se cuentan los ahorros */
  inicio: string;
};

/** Colores para las secciones, ordenados por tono (como un arcoíris). */
export const COLORES = [
  '#fa5252', // rojo
  '#ff922b', // naranja
  '#fcc419', // amarillo
  '#51cf66', // verde
  '#20c997', // turquesa
  '#4dabf7', // azul
  '#5c7cfa', // índigo
  '#7c5cff', // violeta
  '#cc5de8', // morado
  '#f06595', // rosa
];

export const EMOJIS = [
  '🛒', '🏠', '💡', '💧', '🚗', '⛽', '🍔', '🎉', '👕', '💊',
  '🐶', '🎓', '📱', '✈️', '🎁', '💪', '🧸', '💼', '🍷', '📦',
];

const CLAVE = 'gestor-dinero/datos-v1';

const sub = (nombre: string): Subcategoria => ({ id: nuevoId(), nombre });

const DATOS_INICIALES: Datos = {
  avisos: AVISOS_INICIALES,
  presupuesto: 0,
  presupuestosMes: {},
  ahorros: [],
  reembolsos: [],
  inicio: claveMes(),
  temaId: TEMA_POR_DEFECTO,
  categorias: [
    {
      id: 'compra',
      nombre: 'Compra',
      color: '#20c997',
      emoji: '🛒',
      subcategorias: [sub('Supermercado'), sub('Droguería'), sub('Carnicería'), sub('Frutería')],
    },
    {
      id: 'casa',
      nombre: 'Casa',
      color: '#7c5cff',
      emoji: '🏠',
      subcategorias: [sub('Alquiler'), sub('Luz'), sub('Agua'), sub('Gas'), sub('Internet'), sub('Comunidad')],
    },
    {
      id: 'transporte',
      nombre: 'Transporte',
      color: '#4dabf7',
      emoji: '🚗',
      subcategorias: [sub('Gasolina'), sub('Transporte público'), sub('Parking')],
    },
    {
      id: 'ocio',
      nombre: 'Ocio',
      color: '#f06595',
      emoji: '🎉',
      subcategorias: [sub('Restaurantes'), sub('Planes'), sub('Suscripciones')],
    },
  ],
  gastos: [],
};

/** Completa datos guardados con versiones anteriores de la app. */
function normalizar(guardado: Partial<Datos>): Datos {
  const presupuesto = guardado.presupuesto ?? 0;
  const gastos = guardado.gastos ?? [];
  const meses = [claveMes(), ...gastos.map((g) => claveMesDeIso(g.fecha))].sort();
  const inicio = guardado.inicio ?? meses[0];
  return {
    avisos: { ...AVISOS_INICIALES, ...guardado.avisos },
    presupuesto,
    // Datos de versiones sin historial: el presupuesto que había vale desde el primer mes
    presupuestosMes: guardado.presupuestosMes ?? (presupuesto > 0 ? { [inicio]: presupuesto } : {}),
    ahorros: guardado.ahorros ?? [],
    reembolsos: guardado.reembolsos ?? [],
    inicio,
    temaId: guardado.temaId && TEMAS[guardado.temaId] ? guardado.temaId : TEMA_POR_DEFECTO,
    gastos,
    categorias: conCompra(
      (guardado.categorias ?? DATOS_INICIALES.categorias).map((c, i) => ({
        ...c,
        emoji: c.emoji ?? EMOJIS[i % EMOJIS.length],
        subcategorias: c.subcategorias ?? [],
      })),
    ),
  };
}

/** Asegura que la sección fija Compra existe (la añade al principio si falta). */
function conCompra(categorias: Categoria[]): Categoria[] {
  if (categorias.some((c) => c.id === ID_COMPRA)) return categorias;
  const compra = DATOS_INICIALES.categorias.find((c) => c.id === ID_COMPRA)!;
  return [compra, ...categorias];
}

type Ctx = Datos & {
  cargado: boolean;
  /** Mensaje si no se han podido abrir los datos guardados */
  errorCarga: string;
  /** Mes actual ("AAAA-MM") */
  mesActual: string;
  /** Mes que se está viendo en Inicio y en las secciones */
  mesVisto: string;
  setMesVisto: (mes: string) => void;
  /** Presupuesto del mes visto */
  presupuestoMes: number;
  /** Gastos del mes visto */
  gastosMes: Gasto[];
  /** Total gastado en el mes visto (sin contar ahorros) */
  totalMes: number;
  /** Aportes − retiradas a Ahorros en el mes visto */
  ahorradoMes: number;
  /** Reembolsos recibidos en el mes visto */
  reembolsosMes: Reembolso[];
  totalReembolsosMes: number;
  /** Presupuesto − gastos − aportes + reembolsos del mes visto */
  disponible: number;
  /** Ahorro de cada mes desde el inicio y total acumulado (solo se muestra en Ahorros) */
  resumenAhorros: { meses: AhorroMes[]; total: number };
  presupuestoDe: (mes: string) => number;
  /** Presupuesto y disponible del mes ACTUAL (aunque se esté viendo otro mes) */
  presupuestoActual: number;
  disponibleActual: number;
  setAvisos: (cambios: Partial<Avisos>) => void;
  /** Aporte (importe > 0) o retirada (importe < 0); por defecto en el mes actual */
  addMovimientoAhorro: (importe: number, nota: string, mes?: string) => void;
  updateMovimientoAhorro: (id: string, cambios: { importe?: number; nota?: string }) => void;
  deleteMovimientoAhorro: (id: string) => void;
  addReembolso: (r: DatosReembolso) => void;
  updateReembolso: (id: string, r: DatosReembolso) => void;
  deleteReembolso: (id: string) => void;
  totalPorCategoria: Record<string, number>;
  /** Totales del mes por subcategoría (clave: id de subcategoría, o "sin:<idCategoria>") */
  totalPorSubcategoria: Record<string, number>;
  tema: Tema;
  /** Fija el presupuesto de un mes (por defecto, el que se está viendo) */
  setPresupuesto: (cantidad: number, mes?: string) => void;
  setTema: (id: TemaId) => void;
  addCategoria: (nombre: string, color: string, emoji: string) => void;
  updateCategoria: (id: string, cambios: Partial<Pick<Categoria, 'nombre' | 'color' | 'emoji'>>) => void;
  deleteCategoria: (id: string) => void;
  /** Crea un apartado (o reutiliza uno con el mismo nombre) y devuelve su id. */
  addSubcategoria: (categoriaId: string, nombre: string) => string;
  /** Cambia el nombre de un apartado. */
  renameSubcategoria: (categoriaId: string, subId: string, nombre: string) => void;
  deleteSubcategoria: (categoriaId: string, subId: string) => void;
  addGasto: (g: Omit<Gasto, 'id' | 'fecha'> & { fecha?: string }) => void;
  /** Cambia datos de un gasto ya guardado (p. ej. su apartado). */
  updateGasto: (id: string, cambios: Partial<Omit<Gasto, 'id'>>) => void;
  deleteGasto: (id: string) => void;
  /** Borra todos los gastos (mantiene secciones y presupuesto). */
  borrarGastos: () => void;
  /** Vuelve la app a como estaba al instalarla. */
  restablecerTodo: () => void;
};

const DataContext = createContext<Ctx | null>(null);

export function DataProvider({ children }: { children: ReactNode }) {
  const [datos, setDatos] = useState<Datos>(DATOS_INICIALES);
  const [cargado, setCargado] = useState(false);
  const [errorCarga, setErrorCarga] = useState('');
  const [mesVisto, setMesVisto] = useState(claveMes());

  // Los datos se guardan cifrados (ver utils/almacen.ts). Los de versiones anteriores,
  // que estaban sin cifrar, se leen y se vuelven a guardar cifrados en cuanto se abre la app.
  useEffect(() => {
    (async () => {
      const lectura = await leerDatos(CLAVE);
      if (lectura.estado === 'ok') {
        const leidos = normalizar(JSON.parse(lectura.json));
        if (lectura.sinCifrar) await guardarDatos(CLAVE, JSON.stringify(leidos));
        setDatos(leidos);
      } else if (lectura.estado === 'ilegible') {
        // Se guarda una copia aparte y se empieza de cero
        await apartarIlegible(CLAVE);
        setErrorCarga('No se han podido abrir los datos guardados en este móvil. La app empieza de cero.');
      }
      setCargado(true);
    })().catch(() => {
      // Si falla el almacén seguro no se guarda nada, para no tapar los datos que haya
      setErrorCarga('No se han podido abrir tus datos. Cierra la app y vuelve a abrirla.');
    });
  }, []);

  useEffect(() => {
    if (cargado) guardarDatos(CLAVE, JSON.stringify(datos)).catch(() => undefined);
  }, [datos, cargado]);

  const valor = useMemo<Ctx>(() => {
    const mesActual = claveMes();
    const gastosMes = datos.gastos.filter((g) => claveMesDeIso(g.fecha) === mesVisto);

    // Presupuesto de un mes: el fijado para ese mes o, si no hay, el del mes anterior más cercano
    const clavesPresupuesto = Object.keys(datos.presupuestosMes).sort();
    const presupuestoDe = (mes: string) => {
      const clave = [...clavesPresupuesto].reverse().find((k) => k <= mes);
      return clave ? datos.presupuestosMes[clave] : 0;
    };
    const sumaPorMes = (lista: { importe: number; fecha: string }[]) => {
      const r: Record<string, number> = {};
      for (const x of lista) r[claveMesDeIso(x.fecha)] = (r[claveMesDeIso(x.fecha)] ?? 0) + x.importe;
      return r;
    };
    const gastadoPorMes = sumaPorMes(datos.gastos);
    const ahorradoPorMes = sumaPorMes(datos.ahorros);
    const reembolsadoPorMes = sumaPorMes(datos.reembolsos);
    const reembolsosMes = datos.reembolsos
      .filter((r) => claveMesDeIso(r.fecha) === mesVisto)
      .sort((a, b) => b.fecha.localeCompare(a.fecha));
    const totalReembolsosMes = Math.round((reembolsadoPorMes[mesVisto] ?? 0) * 100) / 100;

    // Ahorros: solo lo que se aporta o retira a mano (nada se suma automáticamente).
    // Un registro por mes desde el inicio hasta el actual.
    const primerMes = [datos.inicio, ...Object.keys(ahorradoPorMes), ...Object.keys(gastadoPorMes)].sort()[0];
    const mesesAhorro: AhorroMes[] = [];
    for (let m = primerMes; m <= mesActual; m = sumarMeses(m, 1)) {
      const delMes = datos.ahorros.filter((a) => claveMesDeIso(a.fecha) === m);
      const aportes = delMes.filter((a) => a.importe > 0).reduce((acc, a) => acc + a.importe, 0);
      const retiradas = delMes.filter((a) => a.importe < 0).reduce((acc, a) => acc - a.importe, 0);
      mesesAhorro.push({ mes: m, aportes, retiradas, total: aportes - retiradas });
    }
    const totalAhorros = mesesAhorro.reduce((acc, m) => acc + m.total, 0);
    const presupuestoMes = presupuestoDe(mesVisto);
    const ahorradoMes = ahorradoPorMes[mesVisto] ?? 0;

    const totalPorCategoria: Record<string, number> = {};
    const totalPorSubcategoria: Record<string, number> = {};
    let totalMes = 0;
    for (const g of gastosMes) {
      totalPorCategoria[g.categoriaId] = (totalPorCategoria[g.categoriaId] ?? 0) + g.importe;
      const claveSub = g.subcategoriaId ?? `sin:${g.categoriaId}`;
      totalPorSubcategoria[claveSub] = (totalPorSubcategoria[claveSub] ?? 0) + g.importe;
      totalMes += g.importe;
    }
    const cambiarCategoria = (id: string, f: (c: Categoria) => Categoria) =>
      setDatos((d) => ({ ...d, categorias: d.categorias.map((c) => (c.id === id ? f(c) : c)) }));

    return {
      ...datos,
      cargado,
      errorCarga,
      mesActual,
      mesVisto,
      setMesVisto,
      presupuestoMes,
      gastosMes,
      totalMes,
      ahorradoMes,
      reembolsosMes,
      totalReembolsosMes,
      disponible: presupuestoMes - totalMes - ahorradoMes + totalReembolsosMes,
      presupuestoDe,
      presupuestoActual: presupuestoDe(mesActual),
      disponibleActual:
        presupuestoDe(mesActual) -
        (gastadoPorMes[mesActual] ?? 0) -
        (ahorradoPorMes[mesActual] ?? 0) +
        (reembolsadoPorMes[mesActual] ?? 0),
      setAvisos: (cambios) => setDatos((d) => ({ ...d, avisos: { ...d.avisos, ...cambios } })),
      resumenAhorros: { meses: mesesAhorro, total: Math.round(totalAhorros * 100) / 100 },
      addMovimientoAhorro: (importe, nota, mes = mesActual) =>
        setDatos((d) => ({
          ...d,
          ahorros: [
            { id: nuevoId(), importe: Math.round(importe * 100) / 100, nota: nota.trim(), fecha: fechaParaMes(mes) },
            ...d.ahorros,
          ],
        })),
      updateMovimientoAhorro: (id, cambios) =>
        setDatos((d) => ({
          ...d,
          ahorros: d.ahorros.map((a) =>
            a.id === id
              ? {
                  ...a,
                  ...(cambios.importe !== undefined && { importe: Math.round(cambios.importe * 100) / 100 }),
                  ...(cambios.nota !== undefined && { nota: cambios.nota.trim() }),
                }
              : a,
          ),
        })),
      // Un reembolso cuenta en el mes en que llega el dinero (hoy)
      addReembolso: ({ importe, nota, gastoId }) =>
        setDatos((d) => ({
          ...d,
          reembolsos: [
            { id: nuevoId(), importe: Math.round(importe * 100) / 100, nota: nota.trim(), gastoId, fecha: new Date().toISOString() },
            ...d.reembolsos,
          ],
        })),
      updateReembolso: (id, { importe, nota, gastoId }) =>
        setDatos((d) => ({
          ...d,
          reembolsos: d.reembolsos.map((r) =>
            r.id === id ? { ...r, importe: Math.round(importe * 100) / 100, nota: nota.trim(), gastoId } : r,
          ),
        })),
      deleteReembolso: (id) => setDatos((d) => ({ ...d, reembolsos: d.reembolsos.filter((r) => r.id !== id) })),
      deleteMovimientoAhorro: (id) => setDatos((d) => ({ ...d, ahorros: d.ahorros.filter((a) => a.id !== id) })),
      totalPorCategoria,
      totalPorSubcategoria,
      tema: TEMAS[datos.temaId],
      // Fija el presupuesto del mes que se está viendo (y de los siguientes que no tengan uno propio)
      setPresupuesto: (cantidad, mes = mesVisto) =>
        setDatos((d) => ({
          ...d,
          presupuesto: mes === mesActual ? cantidad : d.presupuesto,
          presupuestosMes: { ...d.presupuestosMes, [mes]: cantidad },
        })),
      setTema: (id) => setDatos((d) => ({ ...d, temaId: id })),
      addCategoria: (nombre, color, emoji) =>
        setDatos((d) => ({
          ...d,
          categorias: [
            ...d.categorias,
            { id: nuevoId(), nombre: nombre.trim(), color, emoji, subcategorias: [] },
          ],
        })),
      updateCategoria: (id, cambios) =>
        cambiarCategoria(id, (c) => ({ ...c, ...cambios, ...(cambios.nombre !== undefined && { nombre: cambios.nombre.trim() }) })),
      deleteCategoria: (id) => {
        if (id === ID_COMPRA) return;
        setDatos((d) => {
          d.gastos.filter((g) => g.categoriaId === id).forEach((g) => borrarFoto(g.ticket?.foto));
          return {
          ...d,
          categorias: d.categorias.filter((c) => c.id !== id),
          gastos: d.gastos.filter((g) => g.categoriaId !== id),
          reembolsos: d.reembolsos.map((r) =>
            d.gastos.some((g) => g.id === r.gastoId && g.categoriaId === id) ? { ...r, gastoId: undefined } : r,
          ),
          };
        });
      },
      addSubcategoria: (categoriaId, nombre) => {
        const limpio = nombre.trim();
        const existente = datos.categorias
          .find((c) => c.id === categoriaId)
          ?.subcategorias.find((s) => s.nombre.toLowerCase() === limpio.toLowerCase());
        if (existente) return existente.id;
        const nuevo = sub(limpio);
        cambiarCategoria(categoriaId, (c) => ({ ...c, subcategorias: [...c.subcategorias, nuevo] }));
        return nuevo.id;
      },
      renameSubcategoria: (categoriaId, subId, nombre) =>
        cambiarCategoria(categoriaId, (c) => ({
          ...c,
          subcategorias: c.subcategorias.map((s) => (s.id === subId ? { ...s, nombre: nombre.trim() } : s)),
        })),
      // Los gastos de un apartado borrado pasan a "Sin apartado" dentro de la misma categoría.
      deleteSubcategoria: (categoriaId, subId) =>
        setDatos((d) => ({
          ...d,
          categorias: d.categorias.map((c) =>
            c.id === categoriaId
              ? { ...c, subcategorias: c.subcategorias.filter((s) => s.id !== subId) }
              : c,
          ),
          gastos: d.gastos.map((g) =>
            g.subcategoriaId === subId ? { ...g, subcategoriaId: undefined } : g,
          ),
        })),
      addGasto: ({ fecha, ...g }) =>
        setDatos((d) => ({
          ...d,
          gastos: [{ ...g, id: nuevoId(), fecha: fecha ?? fechaParaMes(mesVisto) }, ...d.gastos],
        })),
      updateGasto: (id, cambios) =>
        setDatos((d) => ({ ...d, gastos: d.gastos.map((g) => (g.id === id ? { ...g, ...cambios } : g)) })),
      deleteGasto: (id) =>
        setDatos((d) => {
          borrarFoto(d.gastos.find((g) => g.id === id)?.ticket?.foto);
          return {
            ...d,
            gastos: d.gastos.filter((g) => g.id !== id),
            // El reembolso se mantiene (el dinero sí llegó), pero ya sin gasto relacionado
            reembolsos: d.reembolsos.map((r) => (r.gastoId === id ? { ...r, gastoId: undefined } : r)),
          };
        }),
      borrarGastos: () =>
        setDatos((d) => {
          d.gastos.forEach((g) => borrarFoto(g.ticket?.foto));
          return { ...d, gastos: [], reembolsos: d.reembolsos.map((r) => ({ ...r, gastoId: undefined })) };
        }),
      restablecerTodo: () => {
        setMesVisto(mesActual);
        setDatos((d) => {
          d.gastos.forEach((g) => borrarFoto(g.ticket?.foto));
          return { ...DATOS_INICIALES, inicio: mesActual };
        });
      },
    };
  }, [datos, cargado, errorCarga, mesVisto]);

  return <DataContext.Provider value={valor}>{children}</DataContext.Provider>;
}

export function useDatos(): Ctx {
  const ctx = useContext(DataContext);
  if (!ctx) throw new Error('useDatos debe usarse dentro de DataProvider');
  return ctx;
}

/** Colores del tema elegido en Ajustes. */
export function useTema(): Tema {
  return useDatos().tema;
}
