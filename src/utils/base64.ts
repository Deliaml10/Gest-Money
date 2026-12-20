// Base64 sin depender de atob/btoa (no están en todos los motores de JavaScript).
const ABC = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/';
const INVERSO = new Uint8Array(128);
for (let i = 0; i < ABC.length; i++) INVERSO[ABC.charCodeAt(i)] = i;

export function aBase64(bytes: Uint8Array): string {
  const partes: string[] = [];
  for (let i = 0; i < bytes.length; i += 3) {
    const a = bytes[i];
    const b = i + 1 < bytes.length ? bytes[i + 1] : 0;
    const c = i + 2 < bytes.length ? bytes[i + 2] : 0;
    const n = (a << 16) | (b << 8) | c;
    partes.push(
      ABC[(n >> 18) & 63] +
        ABC[(n >> 12) & 63] +
        (i + 1 < bytes.length ? ABC[(n >> 6) & 63] : '=') +
        (i + 2 < bytes.length ? ABC[n & 63] : '='),
    );
  }
  return partes.join('');
}

export function deBase64(texto: string): Uint8Array {
  const limpio = texto.replace(/[^A-Za-z0-9+/]/g, '');
  const salida = new Uint8Array(Math.floor((limpio.length * 3) / 4));
  let j = 0;
  for (let i = 0; i < limpio.length; i += 4) {
    const n =
      (INVERSO[limpio.charCodeAt(i)] << 18) |
      (INVERSO[limpio.charCodeAt(i + 1)] << 12) |
      ((i + 2 < limpio.length ? INVERSO[limpio.charCodeAt(i + 2)] : 0) << 6) |
      (i + 3 < limpio.length ? INVERSO[limpio.charCodeAt(i + 3)] : 0);
    salida[j++] = (n >> 16) & 255;
    if (i + 2 < limpio.length) salida[j++] = (n >> 8) & 255;
    if (i + 3 < limpio.length) salida[j++] = n & 255;
  }
  return salida.subarray(0, j);
}
