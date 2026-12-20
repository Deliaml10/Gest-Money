// Clave de cifrado de los datos, en el almacén seguro del móvil
// (Android Keystore / Llavero de iPhone). Nunca se guarda junto a los datos.
import { getRandomBytes } from 'expo-crypto';
import * as SecureStore from 'expo-secure-store';
import { aBase64, deBase64 } from './base64';

const NOMBRE = 'cuenti-clave-datos';
let pendiente: Promise<Uint8Array> | null = null;

async function obtener(): Promise<Uint8Array> {
  const guardada = await SecureStore.getItemAsync(NOMBRE);
  if (guardada) return deBase64(guardada);
  const nueva = getRandomBytes(32); // AES-256
  await SecureStore.setItemAsync(NOMBRE, aBase64(nueva));
  return nueva;
}

/** Devuelve la clave (la crea la primera vez). */
export function claveDatos(): Promise<Uint8Array> {
  if (!pendiente) pendiente = obtener().catch((e) => {
    pendiente = null;
    throw e;
  });
  return pendiente;
}

export const nuevosBytes = getRandomBytes;
