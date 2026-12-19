// Notificaciones en la vista previa del ordenador: usa las notificaciones del navegador.
// (En el móvil se usa notificaciones.ts con expo-notifications.)

export async function pedirPermiso(): Promise<boolean> {
  if (typeof window === 'undefined' || !('Notification' in window)) return false;
  if (Notification.permission === 'granted') return true;
  if (Notification.permission === 'denied') return false;
  return (await Notification.requestPermission()) === 'granted';
}

export async function notificar(titulo: string, cuerpo: string): Promise<boolean> {
  try {
    if (!(await pedirPermiso())) return false;
    new Notification(titulo, { body: cuerpo });
    return true;
  } catch {
    return false;
  }
}
