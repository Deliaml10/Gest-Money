import { Redirect } from 'expo-router';

/** Si se abre una dirección que no existe (p. ej. de una versión anterior), vuelve al inicio. */
export default function NoEncontrada() {
  return <Redirect href="/" />;
}
