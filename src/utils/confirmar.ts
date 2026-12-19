import { Alert, Platform } from 'react-native';

/** Pide confirmación antes de una acción destructiva (funciona en móvil y en web). */
export function confirmar(titulo: string, mensaje: string, accion: () => void) {
  if (Platform.OS === 'web') {
    if (window.confirm(mensaje)) accion();
    return;
  }
  Alert.alert(titulo, mensaje, [
    { text: 'Cancelar', style: 'cancel' },
    { text: 'Eliminar', style: 'destructive', onPress: accion },
  ]);
}
