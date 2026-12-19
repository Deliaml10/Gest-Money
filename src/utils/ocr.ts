// Lector de tickets (OCR) en el móvil.
// Usa Google ML Kit dentro del propio teléfono (módulo nativo en modules/lector-tickets):
// la foto no sale del móvil y funciona sin internet.
// (En la vista previa del ordenador se usa ocr.web.ts, con Tesseract.)
import { requireOptionalNativeModule } from 'expo';

type LineaLeida = { texto: string; x: number; y: number; ancho: number; alto: number; angulo: number };
type ResultadoNativo = { lineas: LineaLeida[]; anchoImagen: number; altoImagen: number };

const LectorTickets = requireOptionalNativeModule<{ leer(uri: string): Promise<ResultadoNativo> }>('LectorTickets');

/** false si la app se abre sin el módulo nativo (por ejemplo, en Expo Go): entonces se escribe a mano. */
export const OCR_DISPONIBLE = LectorTickets != null;

/** Mediana de una lista de números. */
function mediana(valores: number[]): number {
  if (!valores.length) return 0;
  const o = [...valores].sort((a, b) => a - b);
  const m = Math.floor(o.length / 2);
  return o.length % 2 ? o[m] : (o[m - 1] + o[m]) / 2;
}

/**
 * ML Kit devuelve trozos de texto sueltos: en un ticket, el nombre del producto y su precio
 * suelen llegar por separado. Aquí se juntan en filas según su altura en la foto,
 * teniendo en cuenta si la foto está algo torcida.
 * `holgura` es la fracción de la altura de letra que pueden separarse dos trozos de la misma fila.
 */
function rehacerFilas(lineas: LineaLeida[], holgura: number): string {
  if (!lineas.length) return '';
  const angulo = (mediana(lineas.map((l) => l.angulo)) * Math.PI) / 180;
  const cos = Math.cos(angulo);
  const sin = Math.sin(angulo);
  const altoLetra = mediana(lineas.map((l) => l.alto)) || 20;

  // Coordenadas "enderezadas": se gira el centro de cada trozo según la inclinación del ticket
  const trozos = lineas
    .map((l) => {
      const cx = l.x + l.ancho / 2;
      const cy = l.y + l.alto / 2;
      return { texto: l.texto.trim(), fila: -cx * sin + cy * cos, columna: cx * cos + cy * sin, izquierda: l.x };
    })
    .filter((t) => t.texto)
    .sort((a, b) => a.fila - b.fila);

  const filas: (typeof trozos)[] = [];
  for (const t of trozos) {
    const ultima = filas[filas.length - 1];
    const centro = ultima ? ultima.reduce((s, x) => s + x.fila, 0) / ultima.length : 0;
    if (ultima && Math.abs(t.fila - centro) <= altoLetra * holgura) ultima.push(t);
    else filas.push([t]);
  }
  return filas
    .map((f) =>
      f
        .sort((a, b) => a.columna - b.columna)
        .map((t) => t.texto)
        .join('   '),
    )
    .join('\n');
}

/**
 * Lee el ticket y devuelve dos versiones del texto (filas más estrictas y más flexibles);
 * después se combinan para corregir los errores de cada una.
 * `alProgresar` recibe un valor de 0 a 1.
 */
export async function leerTextos(imagen: string, alProgresar?: (p: number) => void): Promise<string[]> {
  if (!LectorTickets) throw new Error('El lector de tickets no está disponible en esta versión de la app.');
  alProgresar?.(0.1);
  const { lineas } = await LectorTickets.leer(imagen);
  alProgresar?.(0.9);
  const textos = [rehacerFilas(lineas, 0.5), rehacerFilas(lineas, 0.8)];
  alProgresar?.(1);
  return textos;
}
