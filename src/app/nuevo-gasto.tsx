import { router, Stack, useLocalSearchParams } from 'expo-router';
import { useMemo, useRef, useState } from 'react';
import {
  Pressable,
  ScrollView,
  type ScrollViewInstance,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { SelectorApartado } from '../components/SelectorApartado';
import { ID_COMPRA, useDatos, useTema } from '../store/DataContext';
import { confirmar } from '../utils/confirmar';
import { formatEuros, formatFecha, parseImporte } from '../utils/format';
import { volver } from '../utils/navegacion';
import { useAlturaTeclado } from '../utils/teclado';
import { sombra, suave, Tema } from '../utils/tema';

/** Importe guardado → texto para el campo ("12,5" → "12,50"). */
const aTextoImporte = (n: number) => n.toFixed(2).replace('.', ',');

/** Añadir un gasto o, si llega `gastoId`, editar uno que ya existe. */
export default function NuevoGasto() {
  const tema = useTema();
  const styles = useMemo(() => crearEstilos(tema), [tema]);
  const { categorias, gastos, reembolsos, addGasto, updateGasto, deleteGasto } = useDatos();
  const params = useLocalSearchParams<{ categoriaId?: string; subcategoriaId?: string; gastoId?: string }>();
  const editando = gastos.find((g) => g.id === params.gastoId);
  const [importe, setImporte] = useState(editando ? aTextoImporte(editando.importe) : '');
  const [descripcion, setDescripcion] = useState(editando?.descripcion ?? '');
  const [supermercado, setSupermercado] = useState(editando?.ticket?.supermercado ?? '');
  /** Productos del ticket (solo al editar un ticket) */
  const [productos, setProductos] = useState(
    (editando?.ticket?.productos ?? []).map((p, i) => ({ clave: i, nombre: p.nombre, precio: aTextoImporte(p.precio) })),
  );
  const cambiarProducto = (clave: number, cambios: { nombre?: string; precio?: string }) =>
    setProductos((ps) => ps.map((p) => (p.clave === clave ? { ...p, ...cambios } : p)));
  const [categoriaId, setCategoriaId] = useState<string | undefined>(
    editando?.categoriaId ?? params.categoriaId ?? categorias[0]?.id,
  );
  const [subcategoriaId, setSubcategoriaId] = useState<string | undefined>(
    editando ? editando.subcategoriaId : params.subcategoriaId,
  );
  const [error, setError] = useState('');
  const reembolsosDelGasto = editando ? reembolsos.filter((r) => r.gastoId === editando.id) : [];
  const devuelto = reembolsosDelGasto.reduce((acc, r) => acc + r.importe, 0);
  const alturaTeclado = useAlturaTeclado();
  const scroll = useRef<ScrollViewInstance>(null);
  /** Al escribir la nota, baja la pantalla para que se vea por encima del teclado. */
  const mostrarNota = () => setTimeout(() => scroll.current?.scrollToEnd({ animated: true }), 350);

  const categoria = categorias.find((c) => c.id === categoriaId);
  const color = categoria?.color ?? tema.primario;

  const guardar = () => {
    const cantidad = parseImporte(importe);
    if (isNaN(cantidad) || cantidad <= 0) return setError('Escribe un importe válido, por ejemplo 12,50');
    if (!categoriaId) return setError('Elige una sección');
    if (editando) {
      updateGasto(editando.id, {
        categoriaId,
        subcategoriaId,
        importe: cantidad,
        descripcion: descripcion.trim(),
        ...(editando.ticket && {
          ticket: {
            ...editando.ticket,
            supermercado: supermercado.trim() || editando.ticket.supermercado,
            productos: productos
              .map((p) => ({ nombre: p.nombre.trim(), precio: parseImporte(p.precio) }))
              .filter((p) => p.nombre && !isNaN(p.precio)),
          },
        }),
      });
    } else {
      addGasto({ categoriaId, subcategoriaId, importe: cantidad, descripcion: descripcion.trim() });
    }
    volver();
  };

  const eliminar = () =>
    editando &&
    confirmar('Eliminar gasto', '¿Eliminar este gasto?', () => {
      deleteGasto(editando.id);
      router.dismissTo('/');
    });

  return (
    <View style={{ flex: 1, width: '100%', alignSelf: 'stretch', backgroundColor: tema.fondo }}>
      <Stack.Screen options={{ title: editando ? 'Editar gasto' : 'Nuevo gasto' }} />
      <ScrollView
        ref={scroll}
        style={{ width: '100%' }}
        contentContainerStyle={[styles.contenido, { paddingBottom: 40 + alturaTeclado }]}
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
              autoFocus={!editando}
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
                  if (c.id !== categoriaId) setSubcategoriaId(undefined);
                  setCategoriaId(c.id);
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

        {categoriaId === ID_COMPRA && !editando && (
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

        {editando?.ticket && (
          <>
            <Text style={styles.etiqueta}>Supermercado</Text>
            <TextInput
              style={styles.input}
              value={supermercado}
              onChangeText={setSupermercado}
              placeholder="Ej. Mercadona"
              placeholderTextColor={tema.textoSuave}
            />

            <Text style={styles.etiqueta}>Productos</Text>
            {productos.map((p) => (
              <View key={p.clave} style={styles.filaProducto}>
                <TextInput
                  style={[styles.input, styles.inputProducto]}
                  value={p.nombre}
                  onChangeText={(t) => cambiarProducto(p.clave, { nombre: t })}
                  placeholder="Producto"
                  placeholderTextColor={tema.textoSuave}
                />
                <TextInput
                  style={[styles.input, styles.inputPrecio]}
                  value={p.precio}
                  onChangeText={(t) => cambiarProducto(p.clave, { precio: t })}
                  placeholder="0,00"
                  placeholderTextColor={tema.textoSuave}
                  keyboardType="decimal-pad"
                />
                <Pressable
                  onPress={() => setProductos((ps) => ps.filter((x) => x.clave !== p.clave))}
                  hitSlop={8}
                  accessibilityLabel="Quitar producto"
                >
                  <Text style={styles.quitar}>✕</Text>
                </Pressable>
              </View>
            ))}
            <Pressable
              style={[styles.anadirProducto, { borderColor: color }]}
              onPress={() =>
                setProductos((ps) => [...ps, { clave: Math.max(-1, ...ps.map((x) => x.clave)) + 1, nombre: '', precio: '' }])
              }
            >
              <Text style={[styles.anadirProductoTexto, { color }]}>+ Añadir producto</Text>
            </Pressable>
          </>
        )}

        <Text style={styles.etiqueta}>Nota (opcional)</Text>
        <TextInput
          style={[styles.input, styles.nota]}
          value={descripcion}
          onChangeText={setDescripcion}
          onFocus={mostrarNota}
          onContentSizeChange={() => alturaTeclado > 0 && scroll.current?.scrollToEnd({ animated: false })}
          placeholder="Ej. Compra semanal en el súper"
          placeholderTextColor={tema.textoSuave}
          multiline
          textAlignVertical="top"
        />

        {error ? <Text style={styles.error}>{error}</Text> : null}

        <Pressable style={[styles.boton, { backgroundColor: color }]} onPress={guardar}>
          <Text style={styles.botonTexto}>{editando ? 'Guardar cambios ✓' : 'Guardar gasto ✓'}</Text>
        </Pressable>
        {editando && (
          <View style={styles.cajaReembolsos}>
            <Text style={styles.tituloReembolsos}>↩️ Reembolsos de este gasto</Text>
            {reembolsosDelGasto.length > 0 ? (
              <>
                {reembolsosDelGasto.map((r) => (
                  <Pressable
                    key={r.id}
                    style={styles.filaReembolso}
                    onPress={() => router.push({ pathname: '/reembolso', params: { id: r.id } })}
                  >
                    <Text style={styles.notaReembolso} numberOfLines={1}>
                      {r.nota || 'Reembolso'} · {formatFecha(r.fecha)}
                    </Text>
                    <Text style={styles.importeReembolso}>+{formatEuros(r.importe)}</Text>
                  </Pressable>
                ))}
                <Text style={styles.pistaReembolsos}>
                  Te han devuelto {formatEuros(devuelto)}: lo has pagado tú {formatEuros(Math.max(editando.importe - devuelto, 0))}.
                  El gasto de la sección no cambia; solo sube lo disponible.
                </Text>
              </>
            ) : (
              <Text style={styles.pistaReembolsos}>¿Te van a devolver parte? Añádelo y se sumará a lo disponible.</Text>
            )}
            <Pressable
              style={styles.botonReembolso}
              onPress={() => router.push({ pathname: '/reembolso', params: { gastoId: editando.id } })}
            >
              <Text style={styles.textoBotonReembolso}>+ Añadir reembolso</Text>
            </Pressable>
          </View>
        )}
        {editando && (
          <Pressable style={styles.botonBorrar} onPress={eliminar}>
            <Text style={styles.botonBorrarTexto}>🗑️ Eliminar gasto</Text>
          </Pressable>
        )}
      </ScrollView>
    </View>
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
  filaProducto: { flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 8 },
  inputProducto: { flex: 1, minWidth: 0, paddingVertical: 12 },
  inputPrecio: { width: 90, paddingVertical: 12, textAlign: 'right' },
  quitar: { fontSize: 18, color: tema.textoSuave, paddingHorizontal: 4 },
  anadirProducto: { borderWidth: 2, borderStyle: 'dashed', borderRadius: 14, padding: 10, alignItems: 'center' },
  anadirProductoTexto: { fontWeight: '700', fontSize: 14 },
  cajaReembolsos: { backgroundColor: tema.tarjeta, borderRadius: 18, padding: 16, marginTop: 20, gap: 8 },
  tituloReembolsos: { fontSize: 15, fontWeight: '800', color: tema.texto },
  filaReembolso: { flexDirection: 'row', alignItems: 'center', gap: 8, paddingVertical: 4 },
  notaReembolso: { flex: 1, fontSize: 14, color: tema.texto },
  importeReembolso: { fontSize: 14, fontWeight: '800', color: tema.positivo },
  pistaReembolsos: { fontSize: 12, color: tema.textoSuave, lineHeight: 17 },
  botonReembolso: { borderRadius: 14, padding: 12, alignItems: 'center', backgroundColor: suave(tema.positivo, 0.15) },
  textoBotonReembolso: { color: tema.positivo, fontWeight: '800', fontSize: 14 },
  nota: { minHeight: 96, maxHeight: 200, paddingTop: 14 },
  botonBorrar: { borderRadius: 18, padding: 16, alignItems: 'center', marginTop: 12 },
  botonBorrarTexto: { color: tema.negativo, fontSize: 16, fontWeight: '700' },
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
