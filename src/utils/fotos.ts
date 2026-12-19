// Fotos de tickets en el móvil (Android / iPhone).
// En la vista previa del ordenador se usa fotos.web.ts en su lugar.
import { Directory, File, Paths } from 'expo-file-system';
import * as ImagePicker from 'expo-image-picker';
import { Alert } from 'react-native';
import { nuevoId } from './format';

export type Fuente = 'camara' | 'galeria';
/** foto: la que se guarda con el ticket · original: la imagen a tamaño completo, para leerla */
export type FotoElegida = { foto: string; original: string };

/** Abre la cámara o la galería y guarda la foto elegida dentro de la app. */
export async function elegirFoto(fuente: Fuente): Promise<FotoElegida | null> {
  if (fuente === 'camara') {
    const permiso = await ImagePicker.requestCameraPermissionsAsync();
    if (!permiso.granted) {
      Alert.alert('Sin permiso', 'Para hacer la foto del ticket, permite el uso de la cámara en los ajustes del móvil.');
      return null;
    }
  }
  const opciones: ImagePicker.ImagePickerOptions = { mediaTypes: ['images'], quality: 0.6 };
  const resultado =
    fuente === 'camara'
      ? await ImagePicker.launchCameraAsync(opciones)
      : await ImagePicker.launchImageLibraryAsync(opciones);
  if (resultado.canceled || !resultado.assets?.length) return null;

  // La foto llega a una carpeta temporal; se copia a la carpeta de la app para que no se pierda.
  const carpeta = new Directory(Paths.document, 'tickets');
  if (!carpeta.exists) carpeta.create();
  const destino = new File(carpeta, `${nuevoId()}.jpg`);
  await new File(resultado.assets[0].uri).copy(destino);
  return { foto: destino.uri, original: destino.uri };
}

/** Borra del móvil la foto de un ticket (si la hay). */
export function borrarFoto(uri?: string) {
  if (!uri) return;
  try {
    const f = new File(uri);
    if (f.exists) f.delete();
  } catch {
    // Si ya no existe, no pasa nada.
  }
}
