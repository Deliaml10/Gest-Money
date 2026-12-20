// Vista previa del ordenador: el navegador no tiene almacén seguro, así que la clave
// se guarda en el propio navegador. (La protección real es la del móvil, en clave.ts.)
import AsyncStorage from '@react-native-async-storage/async-storage';
import { aBase64, deBase64 } from './base64';

const NOMBRE = 'cuenti-clave-datos';

export function nuevosBytes(n: number): Uint8Array {
  return crypto.getRandomValues(new Uint8Array(n));
}

export async function claveDatos(): Promise<Uint8Array> {
  const guardada = await AsyncStorage.getItem(NOMBRE);
  if (guardada) return deBase64(guardada);
  const nueva = nuevosBytes(32);
  await AsyncStorage.setItem(NOMBRE, aBase64(nueva));
  return nueva;
}
