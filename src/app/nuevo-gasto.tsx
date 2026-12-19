import { router, useLocalSearchParams } from 'expo-router';
import { useMemo, useState } from 'react';
import {
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { SelectorApartado } from '../components/SelectorApartado';
import { ID_COMPRA, useDatos, useTema } from '../store/DataContext';
import { parseImporte } from '../utils/format';
import { volver } from '../utils/navegacion';
import { sombra, suave, Tema } from '../utils/tema';

export default function NuevoGasto() {
  const tema = useTema();
  const styles = useMemo(() => crearEstilos(tema), [tema]);
  const { categorias, addGasto } = useDatos();
  const params = useLocalSearchParams<{ categoriaId?: string; subcategoriaId?: string }>();
  const [importe, setImporte] = useState('');
  const [descripcion, setDescripcion] = useState('');
  const [categoriaId, setCategoriaId] = useState<string | undefined>(
    params.categoriaId ?? categorias[0]?.id,
  );
  const [subcategoriaId, setSubcategoriaId] = useState<string | undefined>(params.subcategoriaId);
  const [error, setError] = useState('');

  const categoria = categorias.find((c) => c.id === categoriaId);
  const color = categoria?.color ?? tema.primario;

  const guardar = () => {
    const cantidad = parseImporte(importe);
    if (isNaN(cantidad) || cantidad <= 0) return setError('Escribe un importe válido, por ejemplo 12,50');
    if (!categoriaId) return setError('Elige una sección');
    addGasto({ categoriaId, subcategoriaId, importe: cantidad, descripcion: descripcion.trim() });
    volver();
  };

  return (
    <KeyboardAvoidingView
      style={{ flex: 1, width: '100%', alignSelf: 'stretch', backgroundColor: tema.fondo }}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
    >
      <ScrollView
        style={{ width: '100%' }}
        contentContainerStyle={styles.contenido}
        keyboardShouldPersistTaps="handled"
      >
        <View style={[styles.tarjetaImporte, { backgroundColor: color }]}>
          <Text style={styles.etiquetaClara}>¿Cuánto te has gastado?</Text>
          <View style={styles.filaImporte}>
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
              autoFocus
            />
            <Text style={styles.euro}>€</Text>
          </View>
        </View>

        <Text style={styles.etiqueta}>Sección</Text>
        <View style={styles.chips}>
          {categorias.map((c) => {
            const activa = c.id === categoriaId;
            return (
              <Pressable
                key={c.id}
                onPress={() => {
                  setCategoriaId(c.id);
                  setSubcategoriaId(undefined);
                  setError('');
                }}
                style={[
                  styles.chip,
                  { backgroundColor: activa ? c.color : suave(c.color, 0.15) },
                ]}
              >
                <Text style={[styles.chipTexto, activa && { color: '#fff' }]}>
                  {c.emoji} {c.nombre}
                </Text>
              </Pressable>
            );
          })}
        </View>

        {categoriaId === ID_COMPRA && (
          <Pressable
            style={[styles.enlaceTicket, { borderColor: color }]}
            onPress={() => router.replace('/ticket/nuevo')}
          >
            <Text style={[styles.enlaceTicketTexto, { color }]}>🧾 ¿Tienes el ticket? Añádelo con foto y productos</Text>
          </Pressable>
        )}

        {categoria && (
          <>
            <Text style={styles.etiqueta}>Apartado (opcional)</Text>
            <SelectorApartado categoriaId={categoria.id} valor={subcategoriaId} onCambiar={setSubcategoriaId} />
          </>
        )}

        <Text style={styles.etiqueta}>Nota (opcional)</Text>
        <TextInput
          style={styles.input}
          value={descripcion}
          onChangeText={setDescripcion}
          placeholder="Ej. Compra semanal en el súper"
          placeholderTextColor={tema.textoSuave}
          returnKeyType="done"
          onSubmitEditing={guardar}
        />

        {error ? <Text style={styles.error}>{error}</Text> : null}

        <Pressable style={[styles.boton, { backgroundColor: color }]} onPress={guardar}>
          <Text style={styles.botonTexto}>Guardar gasto ✓</Text>
        </Pressable>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

function crearEstilos(tema: Tema) {
  return StyleSheet.create({
  contenido: { padding: 20 },
  tarjetaImporte: { borderRadius: 24, padding: 20, ...sombra },
  etiquetaClara: { color: '#fff', opacity: 0.9, fontSize: 14, fontWeight: '600' },
  filaImporte: { flexDirection: 'row', alignItems: 'center' },
  inputImporte: {
    flex: 1,
    minWidth: 0,
    width: 0,
    fontSize: 42,
    fontWeight: '800',
    color: '#fff',
    paddingVertical: 6,
  },
  euro: { fontSize: 32, fontWeight: '700', color: '#fff' },
  etiqueta: { fontSize: 15, color: tema.texto, fontWeight: '700', marginBottom: 10, marginTop: 22 },
  input: {
    backgroundColor: tema.tarjeta,
    borderRadius: 16,
    padding: 16,
    fontSize: 16,
    color: tema.texto,
    borderWidth: 1,
    borderColor: tema.borde,
  },
  enlaceTicket: { borderWidth: 2, borderStyle: 'dashed', borderRadius: 14, padding: 12, marginTop: 12, alignItems: 'center' },
  enlaceTicketTexto: { fontWeight: '700', fontSize: 14 },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  chip: { borderRadius: 14, paddingHorizontal: 14, paddingVertical: 10 },
  chipTexto: { fontSize: 15, color: tema.texto, fontWeight: '600' },
  chipPequeno: {
    borderWidth: 2,
    borderRadius: 20,
    paddingHorizontal: 12,
    paddingVertical: 6,
    backgroundColor: tema.tarjeta,
  },
  chipTextoPequeno: { fontSize: 14, color: tema.texto, fontWeight: '500' },
  error: { color: tema.negativo, marginTop: 16, fontWeight: '600' },
  boton: { borderRadius: 18, padding: 18, alignItems: 'center', marginTop: 28, ...sombra },
  botonTexto: { color: '#fff', fontSize: 17, fontWeight: '800' },
});
}
