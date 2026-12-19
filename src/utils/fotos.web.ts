// Fotos de tickets en la vista previa del ordenador (navegador).
// La foto se reduce y se guarda como texto dentro de los datos, porque el navegador
// no tiene carpetas propias para la app.
import * as ImagePicker from 'expo-image-picker';

export type Fuente = 'camara' | 'galeria';
/** foto: versión reducida que se guarda · original: imagen completa, para leerla mejor */
export type FotoElegida = { foto: string; original: string };

const LADO_MAXIMO = 900;

function reducir(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(blob);
    const img = new Image();
    img.onload = () => {
      const escala = Math.min(1, LADO_MAXIMO / Math.max(img.width, img.height));
      const canvas = document.createElement('canvas');
      canvas.width = Math.round(img.width * escala);
      canvas.height = Math.round(img.height * escala);
      canvas.getContext('2d')!.drawImage(img, 0, 0, canvas.width, canvas.height);
      URL.revokeObjectURL(url);
      resolve(canvas.toDataURL('image/jpeg', 0.6));
    };
    img.onerror = reject;
    img.src = url;
  });
}

export async function elegirFoto(fuente: Fuente): Promise<FotoElegida | null> {
  const opciones: ImagePicker.ImagePickerOptions = { mediaTypes: ['images'], quality: 0.6 };
  const resultado =
    fuente === 'camara'
      ? await ImagePicker.launchCameraAsync(opciones)
      : await ImagePicker.launchImageLibraryAsync(opciones);
  if (resultado.canceled || !resultado.assets?.length) return null;
  const asset = resultado.assets[0];
  const blob = asset.file ?? (await (await fetch(asset.uri)).blob());
  return { foto: await reducir(blob), original: URL.createObjectURL(blob) };
}

export function borrarFoto(_uri?: string) {
  // En el navegador la foto va dentro de los datos; se borra junto con el gasto.
}
