// Notificaciones en el móvil (Android / iPhone). Son locales: las genera la propia app,
// sin servidor ni internet. En la vista previa del ordenador se usa notificaciones.web.ts.
import * as Notifications from 'expo-notifications';
import { Platform } from 'react-native';

const CANAL = 'avisos';
let configurado = false;

async function configurar() {
  if (configurado) return;
  configurado = true;
  // Mostrar la notificación aunque la app esté abierta
  Notifications.setNotificationHandler({
    handleNotification: async () => ({
      shouldPlaySound: true,
      shouldSetBadge: false,
      shouldShowBanner: true,
      shouldShowList: true,
    }),
  });
  if (Platform.OS === 'android') {
    // En Android 8+ cada notificación va en un canal (y en Android 13+ hace falta para pedir permiso)
    await Notifications.setNotificationChannelAsync(CANAL, {
      name: 'Avisos de presupuesto',
      importance: Notifications.AndroidImportance.HIGH,
    });
  }
}

/** Pide permiso si hace falta. Devuelve true si se pueden mostrar notificaciones. */
export async function pedirPermiso(): Promise<boolean> {
  await configurar();
  const actual = await Notifications.getPermissionsAsync();
  if (actual.granted) return true;
  if (!actual.canAskAgain) return false;
  const nuevo = await Notifications.requestPermissionsAsync();
  return nuevo.granted;
}

/** Muestra una notificación en el teléfono ahora mismo. */
export async function notificar(titulo: string, cuerpo: string): Promise<boolean> {
  try {
    if (!(await pedirPermiso())) return false;
    await Notifications.scheduleNotificationAsync({
      content: { title: titulo, body: cuerpo },
      trigger: null,
    });
    return true;
  } catch {
    return false;
  }
}
