// Lector de tickets (OCR) para la vista previa del ordenador.
// Usa Tesseract dentro del navegador. Sus archivos están en public/ocr, así que
// no se descarga nada de internet ni se envía la foto a ningún sitio.
import { createWorker, OEM, PSM } from 'tesseract.js';

export const OCR_DISPONIBLE = true;

/** Ancho al que se amplía la foto para la segunda lectura (las fotos pequeñas pierden las comas). */
const ANCHO_MEJORADA = 1200;

/**
 * Versión en gris y ampliada de la foto: ayuda con fotos pequeñas o con poca luz.
 * Con `soloCabecera` se queda con la parte de arriba (nombre de la tienda, CIF, fecha).
 */
function versionMejorada(imagen: string, soloCabecera = false): Promise<string> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => {
      const escala = img.width < ANCHO_MEJORADA ? Math.min(ANCHO_MEJORADA / img.width, 2.5) : 1;
      const altoOrigen = soloCabecera ? Math.round(img.height * 0.25) : img.height;
      const canvas = document.createElement('canvas');
      canvas.width = Math.round(img.width * escala);
      canvas.height = Math.round(altoOrigen * escala);
      const ctx = canvas.getContext('2d')!;
      ctx.imageSmoothingQuality = 'high';
      ctx.drawImage(img, 0, 0, img.width, altoOrigen, 0, 0, canvas.width, canvas.height);
      const datos = ctx.getImageData(0, 0, canvas.width, canvas.height);
      const p = datos.data;
      for (let i = 0; i < p.length; i += 4) {
        const gris = 0.299 * p[i] + 0.587 * p[i + 1] + 0.114 * p[i + 2];
        p[i] = p[i + 1] = p[i + 2] = gris;
      }
      ctx.putImageData(datos, 0, 0);
      resolve(canvas.toDataURL('image/png'));
    };
    img.onerror = reject;
    img.src = imagen;
  });
}

/**
 * Lee el ticket varias veces (foto original, versión mejorada y cabecera ampliada) y devuelve
 * los textos; después se combinan para corregir los errores de cada lectura.
 * `alProgresar` recibe un valor de 0 a 1.
 */
export async function leerTextos(imagen: string, alProgresar?: (p: number) => void): Promise<string[]> {
  const LECTURAS = 3;
  let tramo = 0;
  const worker = await createWorker('spa', OEM.LSTM_ONLY, {
    workerPath: '/ocr/worker.min.js',
    corePath: '/ocr',
    langPath: '/ocr',
    gzip: true,
    logger: (m) => {
      if (m.status === 'recognizing text') alProgresar?.((tramo + m.progress) / LECTURAS);
    },
  });
  try {
    // El ticket es una sola columna de líneas: este modo lee mucho mejor los precios
    await worker.setParameters({ tessedit_pageseg_mode: PSM.SINGLE_COLUMN, preserve_interword_spaces: '1' });
    const textos: string[] = [];
    for (const version of [imagen, await versionMejorada(imagen), await versionMejorada(imagen, true)]) {
      textos.push((await worker.recognize(version)).data.text);
      tramo++;
    }
    return textos;
  } finally {
    await worker.terminate();
  }
}
