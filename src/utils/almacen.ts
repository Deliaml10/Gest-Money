// Guarda y lee los datos de la app CIFRADOS (AES-256-GCM).
// - La clave está en el almacén seguro del móvil (ver clave.ts), separada de los datos.
// - Los datos de versiones anteriores (sin cifrar) se leen una vez y se vuelven a guardar cifrados.
import AsyncStorage from '@react-native-async-storage/async-storage';
import { gcm } from '@noble/ciphers/aes.js';
import { bytesToUtf8, utf8ToBytes } from '@noble/ciphers/utils.js';
import { aBase64, deBase64 } from './base64';
import { claveDatos, nuevosBytes } from './clave';

const PREFIJO = 'cuenti-cifrado:v1:';

export function cifrar(texto: string, clave: Uint8Array, nonce = nuevosBytes(12)): string {
  const cifrado = gcm(clave, nonce).encrypt(utf8ToBytes(texto));
  const todo = new Uint8Array(nonce.length + cifrado.length);
  todo.set(nonce, 0);
  todo.set(cifrado, nonce.length);
  return PREFIJO + aBase64(todo);
}

export function descifrar(guardado: string, clave: Uint8Array): string {
  const todo = deBase64(guardado.slice(PREFIJO.length));
  return bytesToUtf8(gcm(clave, todo.subarray(0, 12)).decrypt(todo.subarray(12)));
}

export const estaCifrado = (texto: string) => texto.startsWith(PREFIJO);

export type Lectura =
  | { estado: 'vacio' }
  /** sinCifrar: venía de una versión anterior y hay que volver a guardarlo cifrado */
  | { estado: 'ok'; json: string; sinCifrar: boolean }
  /** No se ha podido descifrar (p. ej. datos restaurados en otro móvil sin su clave) */
  | { estado: 'ilegible' };

export async function leerDatos(nombre: string): Promise<Lectura> {
  const guardado = await AsyncStorage.getItem(nombre);
  if (!guardado) return { estado: 'vacio' };
  if (!estaCifrado(guardado)) return { estado: 'ok', json: guardado, sinCifrar: true };
  const clave = await claveDatos();
  try {
    return { estado: 'ok', json: descifrar(guardado, clave), sinCifrar: false };
  } catch {
    return { estado: 'ilegible' };
  }
}

/** Aparta una copia de los datos que no se han podido leer, para no perderlos al empezar de cero. */
export async function apartarIlegible(nombre: string): Promise<void> {
  const guardado = await AsyncStorage.getItem(nombre);
  if (guardado) await AsyncStorage.setItem(`${nombre}/ilegible-${Date.now()}`, guardado);
}

// Las escrituras van en fila para que nunca se guarde una versión antigua encima de una nueva
let cola: Promise<unknown> = Promise.resolve();

export function guardarDatos(nombre: string, json: string): Promise<void> {
  const tarea = cola.then(async () => {
    const clave = await claveDatos();
    await AsyncStorage.setItem(nombre, cifrar(json, clave));
  });
  cola = tarea.catch(() => undefined);
  return tarea;
}
