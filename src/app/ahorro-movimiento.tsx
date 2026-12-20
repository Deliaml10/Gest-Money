import { router, Stack, useLocalSearchParams } from 'expo-router';
import { useMemo, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { useDatos, useTema } from '../store/DataContext';
import { confirmar } from '../utils/confirmar';
import { formatEuros, parseImporte } from '../utils/format';
import { volver } from '../utils/navegacion';
import { useAlturaTeclado } from '../utils/teclado';
import { sombra, Tema } from '../utils/tema';

/** Aportar dinero a Ahorros o retirarlo; con `id`, editar un movimiento ya guardado. */
export default function MovimientoAhorro() {
  const tema = useTema();
  const styles = useMemo(() => crearEstilos(tema), [tema]);
  const { tipo, id } = useLocalSearchParams<{ tipo?: string; id?: string }>();
  const {
    ahorros, addMovimientoAhorro, updateMovimientoAhorro, deleteMovimientoAhorro,
    resumenAhorros, disponible, mesVisto, mesActual,
  } = useDatos();
  const editando = ahorros.find((a) => a.id === id);
  const esRetirada = editando ? editando.importe < 0 : tipo === 'retirada';
  const [importe, setImporte] = useState(editando ? Math.abs(editando.importe).toFixed(2).replace('.', ',') : '');
  const [nota, setNota] = useState(editando?.nota ?? '');
  const alturaTeclado = useAlturaTeclado();
  const [error, setError] = useState('');
  const color = esRetirada ? tema.negativo : tema.positivo;
  // "disponible" es el del mes que se está viendo; el aporte va al mes actual
  const disponibleActual = mesVisto === mesActual ? disponible : undefined;

  const guardar = () => {
    const cantidad = parseImporte(importe);
    if (isNaN(cantidad) || cantidad <= 0) return setError('Escribe una cantidad válida, por ejemplo 100');
    // Al editar, lo que ya contaba este movimiento vuelve a estar disponible
    const disponibleAhorro = resumenAhorros.total - (editando?.importe ?? 0);
    if (esRetirada && cantidad > disponibleAhorro + 0.001)
      return setError(`Solo tienes ${formatEuros(disponibleAhorro)} ahorrados`);
    if (editando) updateMovimientoAhorro(editando.id, { importe: esRetirada ? -cantidad : cantidad, nota });
    else addMovimientoAhorro(esRetirada ? -cantidad : cantidad, nota);
    volver();
  };

  const eliminar = () =>
    editando &&
    confirmar('Eliminar movimiento', '¿Eliminar este movimiento de ahorros?', () => {
      deleteMovimientoAhorro(editando.id);
      router.dismissTo('/ahorros');
    });

  return (
    <ScrollView
      style={styles.pantalla}
      contentContainerStyle={{ padding: 20, paddingBottom: 40 + alturaTeclado }}
      keyboardShouldPersistTaps="handled"
    >
      <Stack.Screen
        options={{
          title: editando
            ? 'Editar movimiento'
            : esRetirada
              ? 'Retirar de ahorros'
              : 'Aportar a ahorros',
        }}
      />
      <View style={[styles.tarjetaImporte, { backgroundColor: color }]}>
        <Text style={styles.etiquetaClara}>
          {esRetirada ? '💸 ¿Cuánto sacas de tus ahorros?' : '🐷 ¿Cuánto apartas para ahorrar?'}
        </Text>
        <View style={styles.fila}>
          <TextInput
            style={styles.inputImporte}
            value={importe}
            onChangeText={(t) => {
              setImporte(t);
              setError('');
            }}
            placeholder="0,00"
            placeholderTextColor="rgba(255,255,255,0.6)"
            keyboardType="decimal-pad"
            autoFocus={!editando}
          />
          <Text style={styles.euro}>€</Text>
        </View>
      </View>
      <Text style={styles.ayuda}>
        {esRetirada
          ? `Tienes ${formatEuros(resumenAhorros.total)} ahorrados. Lo que retires vuelve al disponible de este mes.`
          : `Se resta del disponible de este mes${
              disponibleActual !== undefined ? ` (ahora ${formatEuros(disponibleActual)})` : ''
            }, pero no cuenta como gasto.`}
      </Text>

      <Text style={styles.etiqueta}>Nota (opcional)</Text>
      <TextInput
        style={[styles.input, styles.nota]}
        value={nota}
        onChangeText={setNota}
        placeholder={esRetirada ? 'Ej. Vacaciones' : 'Ej. Hucha del mes'}
        placeholderTextColor={tema.textoSuave}
        multiline
        textAlignVertical="top"
      />
      {error ? <Text style={styles.error}>{error}</Text> : null}
      <Pressable style={[styles.boton, { backgroundColor: color }]} onPress={guardar}>
        <Text style={styles.textoBoton}>{editando ? 'Guardar cambios' : esRetirada ? 'Retirar' : 'Aportar'} ✓</Text>
      </Pressable>
      {editando && (
        <Pressable style={styles.botonBorrar} onPress={eliminar}>
          <Text style={styles.textoBorrar}>🗑️ Eliminar movimiento</Text>
        </Pressable>
      )}
    </ScrollView>
  );
}

function crearEstilos(tema: Tema) {
  return StyleSheet.create({
    pantalla: { flex: 1, width: '100%', alignSelf: 'stretch', backgroundColor: tema.fondo },
    nota: { minHeight: 90, maxHeight: 180, paddingTop: 14 },
    botonBorrar: { borderRadius: 18, padding: 16, alignItems: 'center', marginTop: 12 },
    textoBorrar: { color: tema.negativo, fontSize: 16, fontWeight: '700' },
    tarjetaImporte: { borderRadius: 24, padding: 20, ...sombra },
    etiquetaClara: { color: '#fff', opacity: 0.92, fontSize: 14, fontWeight: '600' },
    fila: { flexDirection: 'row', alignItems: 'center' },
    inputImporte: { flex: 1, minWidth: 0, width: 0, fontSize: 42, fontWeight: '800', color: '#fff', paddingVertical: 6 },
    euro: { fontSize: 32, fontWeight: '700', color: '#fff' },
    ayuda: { color: tema.textoSuave, fontSize: 13, marginTop: 10, lineHeight: 18 },
    etiqueta: { fontSize: 15, color: tema.texto, fontWeight: '700', marginTop: 22, marginBottom: 10 },
    input: {
      backgroundColor: tema.tarjeta,
      borderRadius: 16,
      padding: 16,
      fontSize: 16,
      color: tema.texto,
      borderWidth: 1,
      borderColor: tema.borde,
    },
    error: { color: tema.negativo, marginTop: 14, fontWeight: '600' },
    boton: { borderRadius: 18, padding: 18, alignItems: 'center', marginTop: 28, ...sombra },
    textoBoton: { color: '#fff', fontSize: 17, fontWeight: '800' },
  });
}
