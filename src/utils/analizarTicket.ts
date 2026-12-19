// Convierte el texto leído de un ticket (OCR) en supermercado, productos y total.
// Es una aproximación: los tickets cambian mucho entre tiendas y las fotos no siempre
// son buenas, así que el resultado siempre se muestra para que la persona lo revise.

/** precio null = se ha visto el producto pero no se ha podido leer su precio */
export type ProductoLeido = { nombre: string; precio: number | null };
export type TicketLeido = {
  supermercado?: string;
  productos: ProductoLeido[];
  total?: number;
};

const CADENAS = [
  'MERCADONA', 'CARREFOUR', 'LIDL', 'ALDI', 'ALCAMPO', 'EROSKI', 'CONSUM', 'HIPERCOR', 'SUPERCOR',
  'EL CORTE INGLES', 'AHORRAMAS', 'GADIS', 'FROIZ', 'CAPRABO', 'BONPREU', 'BONAREA', 'SPAR',
  'COVIRAN', 'CONDIS', 'LUPA', 'HIBER', 'MAS Y MAS', 'SUPERSOL', 'ALIMERKA', 'MAKRO', 'COSTCO',
  'PRIMAPRIX', 'CASH FRESH', 'MASYMAS', 'DIA',
];
// CIF que aparece impreso en el ticket → cadena (sirve si el logotipo no se lee)
const CIFS: Record<string, string> = {
  A46103834: 'Mercadona',
  A60195278: 'Lidl',
  A28425270: 'Carrefour',
  A28164754: 'Dia',
  A28581882: 'Alcampo',
  F20033361: 'Eroski',
  F46078986: 'Consum',
};

// Líneas que tienen importe pero no son productos
const NO_PRODUCTO =
  /(SUB\s*TOTAL|TOTAL|\bI\.?V\.?A\b|BASE IMP|CUOTA|TARJETA|EFECTIVO|CAMBIO|ENTREGAD|DEVOLU|\bN\.?I\.?F\b|\bC\.?I\.?F\b|TEL[EÉ]F|FACTURA|\bPAGO|VISA|MASTERCARD|MAESTRO|IMPORTE|REDONDEO|CONTACTLESS|AUTORIZ|OPERACI|SALDO|PUNTOS|AHORRO|CLUB|TICKET|FECHA|HORA|\bCAJA|CAJERO|CENTRO:|DETALLE|DESCRIPCI)/i;

// Importe con 2 decimales, con coma o punto (también "1.234,56")
const PRECIO = /-?\d{1,4}(?:\.\d{3})*[.,]\d{2}(?!\d)/g;

function aNumero(texto: string): number {
  const coma = texto.lastIndexOf(',');
  const punto = texto.lastIndexOf('.');
  const decimal = Math.max(coma, punto);
  const entero = texto.slice(0, decimal).replace(/[.,]/g, '');
  return Number(`${entero}.${texto.slice(decimal + 1)}`);
}

const redondear = (n: number) => Math.round(n * 100) / 100;

function capitalizar(texto: string): string {
  return texto
    .toLowerCase()
    .replace(/(^|\s|\/|\.)(\p{L})/gu, (_m, sep: string, letra: string) => sep + letra.toUpperCase());
}

/** Quita cantidades, símbolos y restos al principio y al final del nombre del producto. */
function limpiarNombre(texto: string): string {
  return texto
    .replace(/^[^\p{L}\d]*/u, '')
    .replace(/^\d+([.,]\d+)?\s*(x|X|ud|uds|u\.?)?\s+/, '') // "2 x LECHE", "1 LECHE"
    .replace(/[^\p{L}\d.\s/%'-]+/gu, ' ')
    .replace(/\s{2,}/g, ' ')
    .trim();
}

const contarLetras = (t: string) => (t.match(/\p{L}/gu) ?? []).length;
// "2 SOJA NATURAL ..." → cantidad 2
const cantidadInicial = (l: string) => {
  const m = l.match(/^[^\p{L}\d]*(\d{1,2})\s+\p{L}{2,}/u);
  return m ? Number(m[1]) : undefined;
};
const esLineaDePeso = (l: string) => /\d\s*(kg|kilo|gr)\b|€\s*\/\s*kg|\/kg/i.test(l);

export function analizarTicket(texto: string): TicketLeido {
  const lineas = texto
    .split(/\r?\n/)
    .map((l) => l.replace(/\s+/g, ' ').trim())
    .filter(Boolean);

  // --- Supermercado ---
  let supermercado: string | undefined;
  const sinEspacios = texto.toUpperCase().replace(/[\s.-]/g, '');
  for (const [cif, nombre] of Object.entries(CIFS)) if (sinEspacios.includes(cif)) supermercado = nombre;
  if (!supermercado) {
    for (const [i, l] of lineas.entries()) {
      const mayus = l.toUpperCase();
      // Las cadenas cortas (DIA, SPAR…) solo se buscan al principio para no confundirlas con productos
      const cadena = CADENAS.find(
        (c) => (c.length >= 5 || i < 6) && new RegExp(`(^|[^A-Z])${c}([^A-Z]|$)`).test(mayus),
      );
      if (cadena) {
        supermercado = capitalizar(cadena);
        break;
      }
    }
  }
  // Nombre de cadena leído con algún error (p. ej. "MERCADUNA")
  if (!supermercado) {
    const palabras = lineas.slice(0, 10).flatMap((l) => l.toUpperCase().split(/[^A-ZÑ]+/));
    const cadena = CADENAS.filter((c) => c.length >= 5 && !c.includes(' ')).find((c) =>
      palabras.some((p) => p.length >= c.length - 1 && parecido(p, c) >= 0.75),
    );
    if (cadena) supermercado = capitalizar(cadena);
  }
  // Si no, la primera línea que parezca un nombre (mejor vacío que un nombre inventado)
  if (!supermercado) {
    const primera = lineas.slice(0, 3).find((l) => {
      const letras = contarLetras(l);
      return letras >= 6 && letras / l.replace(/\s/g, '').length >= 0.75 && !NO_PRODUCTO.test(l);
    });
    if (primera) supermercado = capitalizar(limpiarNombre(primera)).slice(0, 40);
  }

  // --- Total: primera línea "TOTAL" (no SUBTOTAL) con importe ---
  let total: number | undefined;
  let indiceTotal = -1;
  for (let i = 0; i < lineas.length && indiceTotal === -1; i++) {
    const l = lineas[i];
    if (/TOTAL/i.test(l) && !/SUB\s*TOTAL/i.test(l)) {
      const lista = l.match(PRECIO) ?? lineas[i + 1]?.match(PRECIO);
      if (lista) {
        total = Math.abs(aNumero(lista[lista.length - 1]));
        indiceTotal = i;
      }
    }
  }
  // Si el TOTAL no se ha leído bien, el pago con tarjeta/efectivo suele llevar el mismo importe
  if (total === undefined) {
    for (const l of lineas) {
      if (/TARJETA|EFECTIVO|A PAGAR|IMPORTE/i.test(l)) {
        const lista = l.match(PRECIO);
        if (lista) {
          total = Math.abs(aNumero(lista[lista.length - 1]));
          break;
        }
      }
    }
  }

  // --- Productos: líneas antes del total ---
  const fin = indiceTotal === -1 ? lineas.length : indiceTotal;
  const productos: ProductoLeido[] = [];
  let pendiente: string | undefined; // producto sin precio en su línea (a peso, o precio ilegible)

  const cerrarPendiente = () => {
    if (pendiente && productos.length > 0) productos.push({ nombre: capitalizar(pendiente), precio: null });
    pendiente = undefined;
  };

  for (let i = 0; i < fin; i++) {
    const l = lineas[i];
    if (NO_PRODUCTO.test(l)) {
      pendiente = undefined;
      continue;
    }
    const precios = l.match(PRECIO);

    if (esLineaDePeso(l)) {
      // "0,154 kg 7,50 €/kg 1,16" → el importe es el último y el nombre está en la línea anterior
      if (pendiente && precios) {
        productos.push({ nombre: capitalizar(pendiente), precio: redondear(aNumero(precios[precios.length - 1])) });
      }
      pendiente = undefined;
      continue;
    }

    const cantidad = cantidadInicial(l);
    if (!precios) {
      cerrarPendiente();
      // Línea con cantidad y nombre pero sin precio legible: puede ser a peso o haberse leído mal
      // (sin números sueltos al final: suelen ser el precio mal leído, p. ej. "CARPACCIO 2")
      const nombre = limpiarNombre(l).replace(/(\s+\d+([.,]\d+)?)+$/, '');
      const siguienteEsPeso = i + 1 < fin && esLineaDePeso(lineas[i + 1]);
      if ((cantidad !== undefined || siguienteEsPeso) && contarLetras(nombre) >= 3) pendiente = nombre;
      continue;
    }
    cerrarPendiente();

    const ultimo = precios[precios.length - 1];
    let precio = aNumero(ultimo);
    const nombre = limpiarNombre(l.slice(0, l.indexOf(precios[0])));
    if (contarLetras(nombre) < 2 || isNaN(precio) || Math.abs(precio) > 1000) continue;

    // "2 SOJA NATURAL 1,19 77,2": el importe final está mal leído → cantidad × precio unidad
    const resto = l.slice(l.lastIndexOf(ultimo) + ultimo.length);
    if (cantidad && cantidad > 1 && precios.length === 1 && /\d/.test(resto)) {
      precio = cantidad * precio;
    }
    // "2 BOLSA 0,10 0,20": si el importe no cuadra con cantidad × unidad, se usa la multiplicación
    if (cantidad && cantidad > 1 && precios.length >= 2) {
      const unidad = aNumero(precios[precios.length - 2]);
      if (Math.abs(unidad * cantidad - precio) > 0.011 && Math.abs(unidad - precio) > 0.011) {
        precio = unidad * cantidad;
      }
    }
    productos.push({ nombre: capitalizar(nombre), precio: redondear(precio) });
  }
  cerrarPendiente();

  return { supermercado, productos, total };
}

// ---------------------------------------------------------------------------
// Combinar varias lecturas de la misma foto (p. ej. original y mejorada)
// ---------------------------------------------------------------------------

const clave = (n: string) =>
  n
    .toUpperCase()
    .normalize('NFD')
    .replace(/[^A-Z]/g, '');

/** Parecido entre dos nombres (0 a 1), por pares de letras. */
function parecido(a: string, b: string): number {
  const pares = (t: string) => new Set([...Array(Math.max(0, t.length - 1)).keys()].map((i) => t.slice(i, i + 2)));
  const pa = pares(clave(a));
  const pb = pares(clave(b));
  if (!pa.size || !pb.size) return 0;
  let comunes = 0;
  pa.forEach((p) => pb.has(p) && comunes++);
  return (2 * comunes) / (pa.size + pb.size);
}

/** El valor que más se repite (o el primero si empatan). */
function masRepetido<T>(valores: T[]): T | undefined {
  const cuenta = new Map<T, number>();
  valores.forEach((v) => cuenta.set(v, (cuenta.get(v) ?? 0) + 1));
  return [...cuenta.entries()].sort((a, b) => b[1] - a[1])[0]?.[0];
}

export function combinarLecturas(lecturas: TicketLeido[]): TicketLeido {
  if (lecturas.length === 1) return lecturas[0];
  const total = masRepetido(lecturas.map((l) => l.total).filter((t): t is number => t !== undefined));
  const supermercado = masRepetido(lecturas.map((l) => l.supermercado).filter((s): s is string => !!s));

  // Base: la lectura con más productos; las demás aportan precios alternativos
  const ordenadas = [...lecturas].sort((a, b) => b.productos.length - a.productos.length);
  const base = ordenadas[0];
  const candidatos: { nombre: string; precios: (number | null)[] }[] = base.productos.map((p) => ({
    nombre: p.nombre,
    precios: [p.precio],
  }));
  for (const otra of ordenadas.slice(1)) {
    const usados = new Set<number>();
    for (const c of candidatos) {
      let mejor = -1;
      let mejorParecido = 0.6;
      otra.productos.forEach((p, i) => {
        const s = parecido(c.nombre, p.nombre);
        if (!usados.has(i) && s > mejorParecido) {
          mejor = i;
          mejorParecido = s;
        }
      });
      if (mejor >= 0) {
        usados.add(mejor);
        const precio = otra.productos[mejor].precio;
        if (!c.precios.includes(precio)) c.precios.push(precio);
      }
    }
  }

  // Precio de cada producto: si las lecturas no coinciden, se busca la combinación que suma el total
  const opciones = candidatos.map((c) => {
    const validos = c.precios.filter((p): p is number => p !== null);
    return validos.length ? validos : [null];
  });
  const dudosos = opciones.map((o, i) => (o.length > 1 ? i : -1)).filter((i) => i >= 0);
  let eleccion = opciones.map((o) => o[0]);

  if (total !== undefined && dudosos.length > 0 && dudosos.length <= 12) {
    const fijo = eleccion.reduce<number>((acc, p, i) => (dudosos.includes(i) ? acc : acc + (p ?? 0)), 0);
    const combinaciones = dudosos.reduce((acc, i) => acc * opciones[i].length, 1);
    for (let n = 0; n < combinaciones; n++) {
      let resto = n;
      let suma = fijo;
      const prueba = [...eleccion];
      for (const i of dudosos) {
        const o = opciones[i];
        prueba[i] = o[resto % o.length];
        resto = Math.floor(resto / o.length);
        suma += prueba[i] ?? 0;
      }
      if (Math.abs(suma - total) < 0.005) {
        eleccion = prueba;
        break;
      }
    }
  }

  return {
    supermercado,
    total,
    productos: candidatos.map((c, i) => ({ nombre: c.nombre, precio: eleccion[i] })),
  };
}
