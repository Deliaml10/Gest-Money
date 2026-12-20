import { router, Stack, useLocalSearchParams } from 'expo-router';
import { useMemo, useRef, useState } from 'react';
import { Pressable, ScrollView, type ScrollViewInstance, StyleSheet, Text, TextInput, View } from 'react-native';
import { type Gasto, useDatos, useTema } from '../store/DataContext';
import { confirmar } from '../utils/confirmar';
import { formatEuros, formatFecha, parseImporte } from '../utils/format';
import { volver } from '../utils/navegacion';
import { useAlturaTeclado } from '../utils/teclado';
import { suave, Tema } from '../utils/tema';

/** Quita tildes y pasa a minúsculas, para buscar «cena» y encontrar «Cena» o «céna». */
const normalizar = (t: string) =>
  t
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase();

/**
 * Añadir un reembolso (p. ej. un Bizum por tu parte de una cena) o, con `id`, editarlo.
 * Con `gastoId` llega ya relacionado con ese gasto.
 * El reembolso solo suma a lo disponible del mes: no cambia lo gastado en las secciones.
 */
export default function PantallaReembolso() {
  const tema = useTema();
  const styles = useMemo(() => crearEstilos(tema), [tema]);
  const params = useLocalSearchParams<{ id?: string; gastoId?: string }>();
  const { reembolsos, gastos, categorias, addReembolso, updateReembolso, deleteReembolso } = useDatos();
  const editando = reembolsos.find((r) => r.id === params.id);

  const [importe, setImporte] = useState(editando ? editando.importe.toFixed(2).replace('.', ',') : '');
  const [nota, setNota] = useState(editando?.nota ?? '');
  const [gastoId, setGastoId] = useState<string | undefined>(editando ? editando.gastoId : params.gastoId);
  const [busqueda, setBusqueda] = useState('');
  const [error, setError] = useState('');
  const [ahora] = useState(() => Date.now());
  const alturaTeclado = useAlturaTeclado();
  const scroll = useRef<ScrollViewInstance>(null);
  const bajar = () => setTimeout(() => scroll.current?.scrollToEnd({ animated: true }), 350);

  const categoriaDe = (g: Gasto) => categorias.find((c) => c.id === g.categoriaId);
  const nombreGasto = (g: Gasto) => {
    const c = categoriaDe(g);
    const sub = c?.subcategorias.find((s) => s.id === g.subcategoriaId)?.nombre;
    return g.descripcion || g.ticket?.supermercado || sub || c?.nombre || 'Gasto';
  };
  const relacionado = gastos.find((g) => g.id === gastoId);

  // Sin buscar: los gastos de los últimos 60 días. Buscando: todos los que coincidan.
  const sugerencias = useMemo(() => {
    const q = normalizar(busqueda.trim());
    const hace60 = ahora - 60 * 24 * 3600 * 1000;
    return [...gastos]
      .sort((a, b) => b.fecha.localeCompare(a.fecha))
      .filter((g) => {
        if (!q) return new Date(g.fecha).getTime() >= hace60;
        const c = categoriaDe(g);
        const sub = c?.subcategorias.find((s) => s.id === g.subcategoriaId)?.nombre ?? '';
        const texto = normalizar(
          [g.descripcion, g.ticket?.supermercado ?? '', c?.nombre ?? '', sub, formatEuros(g.importe)].join(' '),
        );
        return q.split(/\s+/).every((palabra) => texto.includes(palabra));
      })
      .slice(0, 6);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [busqueda, gastos, categorias, ahora]);

  const guardar = () => {
    const cantidad = parseImporte(importe);
    if (isNaN(cantidad) || cantidad <= 0) return setError('Escribe cuánto te han devuelto');
    const datos = { importe: cantidad, nota, gastoId };
    if (editando) updateReembolso(editando.id, datos);
    else addReembolso(datos);
    volver();
  };

  const eliminar = () =>
    editando &&
    confirmar('Eliminar reembolso', '¿Eliminar este reembolso?', () => {
      deleteReembolso(editando.id);
      volver();
    });

  return (
    <ScrollView
      ref={scroll}
      style={styles.pantalla}
      contentContainerStyle={{ padding: 20, paddingBottom: 40 + alturaTeclado }}
      keyboardShouldPersistTaps="handled"
    >
      <Stack.Screen options={{ title: editando ? 'Editar reembolso' : 'Nuevo reembolso' }} />

      <View style={styles.tarjetaImporte}>
        <Text style={styles.etiquetaImporte}>¿Cuánto te han devuelto?</Text>
        <View style={styles.filaImporte}>
          <TextInput
            style={styles.inputImporte}
            value={importe}
            onChangeText={(t) => {
              setImporte(t);
              setError('');
            }}
            placeholder="0,00"
            placeholderTextColor="rgba(255,255,255,0.55)"
            keyboardType="decimal-pad"
            autoFocus={!editando}
          />
          <Text style={styles.euro}>€</Text>
        </View>
        <Text style={styles.explicacion}>Se suma a lo que te queda disponible este mes. No cambia lo gastado.</Text>
      </View>
      {error ? <Text style={styles.error}>{error}</Text> : null}

      <Text style={styles.etiqueta}>¿De qué gasto es? (opcional)</Text>
      {relacionado ? (
        <View style={styles.gastoElegido}>
          <View style={[styles.circulo, { backgroundColor: suave(categoriaDe(relacionado)?.color ?? tema.primario, 0.2) }]}>
            <Text style={styles.emoji}>{categoriaDe(relacionado)?.emoji ?? '💸'}</Text>
          </View>
          <View style={{ flex: 1, minWidth: 0 }}>
            <Text style={styles.nombreGasto} numberOfLines={1}>
              {nombreGasto(relacionado)}
            </Text>
            <Text style={styles.detalleGasto}>
              {categoriaDe(relacionado)?.nombre} · {formatFecha(relacionado.fecha)} · {formatEuros(relacionado.importe)}
            </Text>
          </View>
          <Pressable onPress={() => setGastoId(undefined)} hitSlop={10} accessibilityLabel="Quitar gasto relacionado">
            <Text style={styles.quitar}>✕</Text>
          </Pressable>
        </View>
      ) : (
        <>
          <TextInput
            style={styles.input}
            value={busqueda}
            onChangeText={setBusqueda}
            onFocus={bajar}
            placeholder="🔍 Busca el gasto (ej. cena)"
            placeholderTextColor={tema.textoSuave}
          />
          {sugerencias.length > 0 ? (
            <View style={styles.lista}>
              {!busqueda.trim() && <Text style={styles.subtitulo}>Gastos recientes</Text>}
              {sugerencias.map((g, i) => (
                <Pressable
                  key={g.id}
                  style={[styles.sugerencia, i > 0 && styles.separador]}
                  onPress={() => {
                    setGastoId(g.id);
                    setBusqueda('');
                    if (!nota.trim()) setNota(`Parte de: ${nombreGasto(g)}`);
                  }}
                >
                  <Text style={styles.emojiPequeno}>{categoriaDe(g)?.emoji ?? '💸'}</Text>
                  <View style={{ flex: 1, minWidth: 0 }}>
                    <Text style={styles.nombreGasto} numberOfLines={1}>
                      {nombreGasto(g)}
                    </Text>
                    <Text style={styles.detalleGasto}>
                      {categoriaDe(g)?.nombre} · {formatFecha(g.fecha)}
                    </Text>
                  </View>
                  <Text style={styles.importeGasto}>{formatEuros(g.importe)}</Text>
                </Pressable>
              ))}
            </View>
          ) : busqueda.trim() ? (
            <Text style={styles.sinResultados}>No hay gastos que coincidan con «{busqueda.trim()}»</Text>
          ) : null}
        </>
      )}

      <Text style={styles.etiqueta}>Nota (opcional)</Text>
      <TextInput
        style={[styles.input, styles.nota]}
        value={nota}
        onChangeText={setNota}
        onFocus={bajar}
        placeholder="Ej. Bizum de Laura"
        placeholderTextColor={tema.textoSuave}
        multiline
        textAlignVertical="top"
      />

      <Pressable style={styles.boton} onPress={guardar}>
        <Text style={styles.textoBoton}>{editando ? 'Guardar cambios ✓' : 'Añadir reembolso ✓'}</Text>
      </Pressable>
      {editando && (
        <Pressable style={styles.botonBorrar} onPress={eliminar}>
          <Text style={styles.textoBorrar}>🗑️ Eliminar reembolso</Text>
        </Pressable>
      )}
      {!editando && params.gastoId && relacionado ? null : (
        <Pressable onPress={() => router.push('/reembolsos')} style={styles.enlace}>
          <Text style={styles.textoEnlace}>Ver reembolsos del mes</Text>
        </Pressable>
      )}
    </ScrollView>
  );
}

function crearEstilos(tema: Tema) {
  return StyleSheet.create({
    pantalla: { flex: 1, width: '100%', alignSelf: 'stretch', backgroundColor: tema.fondo },
    tarjetaImporte: { backgroundColor: tema.positivo, borderRadius: 24, padding: 20 },
    etiquetaImporte: { color: 'rgba(255,255,255,0.9)', fontSize: 14, fontWeight: '600' },
    filaImporte: { flexDirection: 'row', alignItems: 'center' },
    inputImporte: { flex: 1, minWidth: 0, color: '#fff', fontSize: 40, fontWeight: '800', paddingVertical: 6 },
    euro: { color: '#fff', fontSize: 32, fontWeight: '800' },
    explicacion: { color: 'rgba(255,255,255,0.85)', fontSize: 12, marginTop: 4 },
    error: { color: tema.negativo, marginTop: 10, fontWeight: '600' },
    etiqueta: { fontSize: 15, fontWeight: '700', color: tema.texto, marginTop: 22, marginBottom: 10 },
    subtitulo: { fontSize: 12, fontWeight: '700', color: tema.textoSuave, paddingTop: 10, paddingBottom: 2 },
    input: {
      backgroundColor: tema.tarjeta,
      borderRadius: 16,
      paddingHorizontal: 16,
      paddingVertical: 14,
      fontSize: 16,
      color: tema.texto,
      borderWidth: 1,
      borderColor: tema.borde,
    },
    nota: { minHeight: 80, maxHeight: 180, paddingTop: 14 },
    lista: { backgroundColor: tema.tarjeta, borderRadius: 16, paddingHorizontal: 14, marginTop: 8 },
    sugerencia: { flexDirection: 'row', alignItems: 'center', gap: 10, paddingVertical: 12 },
    separador: { borderTopWidth: 1, borderTopColor: tema.borde },
    emojiPequeno: { fontSize: 20 },
    nombreGasto: { fontSize: 15, fontWeight: '700', color: tema.texto },
    detalleGasto: { fontSize: 12, color: tema.textoSuave, marginTop: 2 },
    importeGasto: { fontSize: 14, fontWeight: '700', color: tema.texto },
    sinResultados: { color: tema.textoSuave, fontSize: 13, marginTop: 8 },
    gastoElegido: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 12,
      backgroundColor: tema.tarjeta,
      borderRadius: 16,
      padding: 12,
      borderWidth: 2,
      borderColor: tema.positivo,
    },
    circulo: { width: 42, height: 42, borderRadius: 14, alignItems: 'center', justifyContent: 'center' },
    emoji: { fontSize: 22 },
    quitar: { fontSize: 18, color: tema.textoSuave, paddingHorizontal: 4 },
    boton: { backgroundColor: tema.positivo, borderRadius: 18, padding: 18, alignItems: 'center', marginTop: 24 },
    textoBoton: { color: '#fff', fontSize: 17, fontWeight: '800' },
    botonBorrar: { borderRadius: 18, padding: 16, alignItems: 'center', marginTop: 12 },
    textoBorrar: { color: tema.negativo, fontSize: 16, fontWeight: '700' },
    enlace: { alignItems: 'center', padding: 14 },
    textoEnlace: { color: tema.primario, fontWeight: '700', fontSize: 14 },
  });
}
