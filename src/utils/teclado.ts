import { useEffect, useState } from 'react';
import { Keyboard, Platform } from 'react-native';

/**
 * Altura del teclado mientras está abierto (0 si está cerrado).
 * Sirve para dejar hueco debajo del formulario y que el campo en el que escribes
 * no quede tapado por el teclado.
 */
export function useAlturaTeclado(): number {
  const [altura, setAltura] = useState(0);
  useEffect(() => {
    const abrir = Keyboard.addListener(Platform.OS === 'ios' ? 'keyboardWillShow' : 'keyboardDidShow', (e) =>
      setAltura(e.endCoordinates.height),
    );
    const cerrar = Keyboard.addListener(Platform.OS === 'ios' ? 'keyboardWillHide' : 'keyboardDidHide', () =>
      setAltura(0),
    );
    return () => {
      abrir.remove();
      cerrar.remove();
    };
  }, []);
  return altura;
}
