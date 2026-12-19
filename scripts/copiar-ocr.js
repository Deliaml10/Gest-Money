// Copia los archivos del lector de tickets (OCR) a public/ocr para que la vista previa
// los cargue desde el propio proyecto, sin descargar nada de internet.
// Se ejecuta solo después de `npm install` (ver "postinstall" en package.json).
const fs = require('fs');
const path = require('path');

const raiz = path.join(__dirname, '..');
const destino = path.join(raiz, 'public', 'ocr');
fs.mkdirSync(destino, { recursive: true });

const copiar = (origen, nombre = path.basename(origen)) =>
  fs.copyFileSync(path.join(raiz, 'node_modules', origen), path.join(destino, nombre));

copiar('tesseract.js/dist/worker.min.js');
const core = path.join(raiz, 'node_modules', 'tesseract.js-core');
for (const f of fs.readdirSync(core).filter((f) => f.endsWith('.wasm.js'))) {
  copiar(path.join('tesseract.js-core', f));
}
// Español, versión "best_int" (solo LSTM): buena precisión y poco tamaño.
copiar('@tesseract.js-data/spa/4.0.0_best_int/spa.traineddata.gz');

console.log('Archivos del lector de tickets copiados en public/ocr');
