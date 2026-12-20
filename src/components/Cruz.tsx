import { View } from 'react-native';

/** Cruz «+» dibujada (no con texto) para que quede siempre centrada en su botón. */
export function Cruz({ tamano = 18, grosor = 4, color = '#fff' }: { tamano?: number; grosor?: number; color?: string }) {
  const medio = (tamano - grosor) / 2;
  const barra = { position: 'absolute' as const, borderRadius: grosor / 2, backgroundColor: color };
  return (
    <View style={{ width: tamano, height: tamano }}>
      <View style={[barra, { left: 0, right: 0, top: medio, height: grosor }]} />
      <View style={[barra, { top: 0, bottom: 0, left: medio, width: grosor }]} />
    </View>
  );
}
