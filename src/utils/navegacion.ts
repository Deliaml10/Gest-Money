import { router } from 'expo-router';

/**
 * Vuelve a la pantalla anterior. Si no hay ninguna (p. ej. se recargó el navegador
 * estando en esta pantalla), va al inicio en lugar de dar error.
 */
export function volver() {
  if (router.canGoBack()) router.back();
  else router.replace('/');
}
