import { useLocalSearchParams } from 'expo-router';
import { useMemo, useState } from 'react';
import { Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { useDatos, useTema } from '../store/DataContext';
import { nombreMesClave, parseImporte } from '../utils/format';
import { volver } from '../utils/navegacion';
import { Tema } from '../utils/tema';

export default function Presupuesto() {
  const tema = useTema();
  const styles = useMemo(() => crearEstilos(tema), [tema]);
  const { presupuestoDe, setPresupuesto, mesVisto } = useDatos();
  // Desde Ajustes se edita el del mes actual (?mes=…); desde Inicio, el del mes que se está viendo
  const { mes: mesParam } = useLocalSearchParams<{ mes?: string }>();
  const mes = mesParam ?? mesVisto;
  const presupuesto = presupuestoDe(mes);
  const [texto, setTexto] = useState(presupuesto > 0 ? String(presupuesto).replace('.', ',') : '');
  const [error, setError] = useState('');

  const guardar = () => {
    const cantidad = parseImporte(texto);
    if (isNaN(cantidad)) return setError('Escribe una cantidad válida, por ejemplo 1500');
    setPresupuesto(cantidad, mes);
    volver();
  };

  return (
    <View style={styles.contenido}>
      <Text style={styles.ayuda}>
        Dinero del que dispones en {nombreMesClave(mes)} (y en los meses siguientes, salvo que les pongas otro).
      </Text>
      <TextInput
        style={styles.input}
        value={texto}
        onChangeText={(t) => {
          setTexto(t);
          setError('');
        }}
        placeholder="0,00"
        keyboardType="decimal-pad"
        autoFocus
        onSubmitEditing={guardar}
      />
      {error ? <Text style={styles.error}>{error}</Text> : null}
      <Pressable style={styles.boton} onPress={guardar}>
        <Text style={styles.botonTexto}>Guardar</Text>
      </Pressable>
    </View>
  );
}

function crearEstilos(tema: Tema) {
  return StyleSheet.create({
  contenido: { flex: 1, width: '100%', alignSelf: 'stretch', padding: 20 },
  ayuda: { color: tema.textoSuave, fontSize: 15, marginBottom: 16, lineHeight: 21 },
  input: {
    backgroundColor: tema.tarjeta,
    borderRadius: 12,
    padding: 14,
    fontSize: 32,
    fontWeight: '700',
    color: tema.texto,
    borderWidth: 1,
    borderColor: tema.borde,
  },
  error: { color: tema.negativo, marginTop: 12 },
  boton: { backgroundColor: tema.primario, borderRadius: 14, padding: 16, alignItems: 'center', marginTop: 24 },
  botonTexto: { color: '#fff', fontSize: 17, fontWeight: '700' },
});
}
