import { router, Stack, useLocalSearchParams } from 'expo-router';
import { useMemo, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { SelectorApartado } from '../../components/SelectorApartado';
import { SelectorMes } from '../../components/SelectorMes';
import { ID_COMPRA, useDatos, useTema } from '../../store/DataContext';
import { confirmar } from '../../utils/confirmar';
import { formatEuros, formatFecha, nombreMesClave } from '../../utils/format';
import { sombra, suave, Tema } from '../../utils/tema';

export default function DetalleCategoria() {
  const tema = useTema();
  const styles = useMemo(() => crearEstilos(tema), [tema]);
  const { id } = useLocalSearchParams<{ id: string }>();
  const {
    categorias, gastosMes, mesVisto, totalPorCategoria, totalPorSubcategoria,
    deleteGasto, updateGasto, addSubcategoria, deleteSubcategoria, renameSubcategoria, reembolsos,
  } = useDatos();
  // Lo que te han devuelto de cada gasto (solo informativo: no resta del gasto)
  const devueltoPorGasto = useMemo(() => {
    const r: Record<string, number> = {};
    for (const x of reembolsos) if (x.gastoId) r[x.gastoId] = (r[x.gastoId] ?? 0) + x.importe;
    return r;
  }, [reembolsos]);
  const [nuevoApartado, setNuevoApartado] = useState('');
  /** Apartado que se está editando (id) y el nombre escrito */
  const [editandoSub, setEditandoSub] = useState<string | null>(null);
  const [nombreSubEditado, setNombreSubEditado] = useState('');
  const categoria = categorias.find((c) => c.id === id);

  if (!categoria) {
    return <Text style={styles.vacio}>Esta sección ya no existe.</Text>;
  }

  const gastos = gastosMes.filter((g) => g.categoriaId === id);
  const total = totalPorCategoria[categoria.id] ?? 0;
  const sinApartado = totalPorSubcategoria[`sin:${categoria.id}`] ?? 0;
  const nombreSub = (subId?: string) =>
    categoria.subcategorias.find((s) => s.id === subId)?.nombre ?? 'Sin apartado';

  const empezarEdicion = (subId: string, nombre: string) => {
    setEditandoSub(subId);
    setNombreSubEditado(nombre);
  };
  const guardarApartado = () => {
    const limpio = nombreSubEditado.trim();
    if (editandoSub && limpio) renameSubcategoria(categoria.id, editandoSub, limpio);
    setEditandoSub(null);
  };
  const borrarApartado = (subId: string, nombre: string) =>
    confirmar(
      'Eliminar apartado',
      `¿Eliminar el apartado «${nombre}»? Sus gastos quedarán como «Sin apartado».`,
      () => {
        deleteSubcategoria(categoria.id, subId);
        setEditandoSub(null);
      },
    );

  const crearApartado = () => {
    const limpio = nuevoApartado.trim();
    if (!limpio) return;
    addSubcategoria(categoria.id, limpio);
    setNuevoApartado('');
  };

  const esCompra = categoria.id === ID_COMPRA;
  // Solo en Compra: gasto del mes por supermercado (según los tickets)
  const porSuper = esCompra
    ? Object.entries(
        gastos.reduce<Record<string, number>>((acc, g) => {
          if (g.ticket) acc[g.ticket.supermercado] = (acc[g.ticket.supermercado] ?? 0) + g.importe;
          return acc;
        }, {}),
      ).sort((a, b) => b[1] - a[1])
    : [];

  const filas = [
    ...categoria.subcategorias.map((s) => ({ id: s.id, nombre: s.nombre, total: totalPorSubcategoria[s.id] ?? 0 })),
    ...(sinApartado > 0 ? [{ id: '', nombre: `⚠️ Sin apartado (${gastos.filter((g) => !g.subcategoriaId).length}) · asígnalo abajo`, total: sinApartado }] : []),
  ].sort((a, b) => b.total - a.total);

  return (
    <View style={{ flex: 1, backgroundColor: tema.fondo }}>
      <Stack.Screen
        options={{
          title: `${categoria.emoji} ${categoria.nombre}`,
          headerRight: () => (
            <View style={styles.botonesCabecera}>
              <Pressable
                style={[styles.botonMas, { backgroundColor: suave(categoria.color, 0.2) }]}
                onPress={() => router.push({ pathname: '/nueva-seccion', params: { id: categoria.id } })}
                accessibilityLabel="Editar sección"
              >
                <Text style={styles.lapiz}>✏️</Text>
              </Pressable>
              <Pressable
                style={[styles.botonMas, { backgroundColor: categoria.color }]}
                onPress={() => router.push({ pathname: '/nuevo-gasto', params: { categoriaId: categoria.id } })}
                accessibilityLabel="Añadir gasto"
              >
                <Cruz />
              </Pressable>
            </View>
          ),
        }}
      />
      <ScrollView contentContainerStyle={{ padding: 20, paddingBottom: 40 }} keyboardShouldPersistTaps="handled">
        <SelectorMes />
        <View style={[styles.resumen, { backgroundColor: categoria.color }]}>
          <Text style={styles.emojiGrande}>{categoria.emoji}</Text>
          <Text style={styles.mes}>Gastado en {nombreMesClave(mesVisto)}</Text>
          <Text style={styles.total}>{formatEuros(total)}</Text>
        </View>

        {esCompra && (
          <>
            <Pressable
              style={[styles.botonTicket, { backgroundColor: categoria.color }]}
              onPress={() => router.push('/ticket/nuevo')}
            >
              <Text style={styles.botonTicketTexto}>🧾 Nuevo ticket con foto</Text>
            </Pressable>
            <Pressable
              style={[styles.botonTicket, { backgroundColor: suave(categoria.color, 0.18), marginTop: -12 }]}
              onPress={() => router.push('/recetas')}
            >
              <Text style={[styles.botonTicketTexto, { color: tema.texto }]}>🍳 Comidas recomendadas</Text>
            </Pressable>
            {porSuper.length > 0 && (
              <>
                <Text style={styles.titulo}>Por supermercado</Text>
                <View style={styles.tarjeta}>
                  {porSuper.map(([nombre, importe]) => (
                    <View key={nombre} style={styles.filaDesglose}>
                      <View style={styles.filaTexto}>
                        <Text style={styles.nombreApartado}>🏪 {nombre}</Text>
                        <Text style={styles.importeApartado}>{formatEuros(importe)}</Text>
                      </View>
                      <View style={[styles.barra, { backgroundColor: suave(categoria.color, 0.15) }]}>
                        <View
                          style={[
                            styles.barraRelleno,
                            { width: `${total > 0 ? (importe / total) * 100 : 0}%`, backgroundColor: categoria.color },
                          ]}
                        />
                      </View>
                    </View>
                  ))}
                </View>
              </>
            )}
          </>
        )}

        {/* Desglose por apartados */}
        <Text style={styles.titulo}>Desglose</Text>
        <View style={styles.tarjeta}>
          {filas.map((f) => {
            const parte = total > 0 ? f.total / total : 0;
            if (f.id && f.id === editandoSub) {
              return (
                <View key={f.id} style={styles.filaEdicion}>
                  <TextInput
                    style={styles.input}
                    value={nombreSubEditado}
                    onChangeText={setNombreSubEditado}
                    onSubmitEditing={guardarApartado}
                    returnKeyType="done"
                    autoFocus
                  />
                  <View style={styles.filaBotonesEdicion}>
                    <Pressable style={styles.botonTexto} onPress={() => setEditandoSub(null)}>
                      <Text style={styles.textoSecundario}>Cancelar</Text>
                    </Pressable>
                    <Pressable style={styles.botonTexto} onPress={() => borrarApartado(f.id, f.nombre)}>
                      <Text style={[styles.textoSecundario, { color: tema.negativo }]}>Eliminar</Text>
                    </Pressable>
                    <Pressable style={[styles.botonGuardar, { backgroundColor: categoria.color }]} onPress={guardarApartado}>
                      <Text style={styles.textoGuardar}>Guardar</Text>
                    </Pressable>
                  </View>
                </View>
              );
            }
            return (
              <Pressable
                key={f.id || 'sin'}
                style={styles.filaDesglose}
                onPress={() =>
                  f.id &&
                  router.push({
                    pathname: '/nuevo-gasto',
                    params: { categoriaId: categoria.id, subcategoriaId: f.id },
                  })
                }
                onLongPress={() => f.id && empezarEdicion(f.id, f.nombre)}
              >
                <View style={styles.filaTexto}>
                  <Text style={[styles.nombreApartado, { flex: 1 }]}>{f.nombre}</Text>
                  <Text style={styles.importeApartado}>{formatEuros(f.total)}</Text>
                  {f.id ? (
                    <Pressable
                      onPress={() => empezarEdicion(f.id, f.nombre)}
                      hitSlop={10}
                      style={styles.lapizPequeno}
                      accessibilityLabel={`Editar apartado ${f.nombre}`}
                    >
                      <Text style={{ fontSize: 14 }}>✏️</Text>
                    </Pressable>
                  ) : null}
                </View>
                <View style={[styles.barra, { backgroundColor: suave(categoria.color, 0.15) }]}>
                  <View
                    style={[styles.barraRelleno, { width: `${parte * 100}%`, backgroundColor: categoria.color }]}
                  />
                </View>
              </Pressable>
            );
          })}
          {filas.length === 0 && <Text style={styles.vacioPeq}>Aún no hay apartados.</Text>}

          <View style={styles.filaNuevo}>
            <TextInput
              style={styles.input}
              value={nuevoApartado}
              onChangeText={setNuevoApartado}
              placeholder="Nuevo apartado (ej. Alquiler)"
              placeholderTextColor={tema.textoSuave}
              onSubmitEditing={crearApartado}
              returnKeyType="done"
            />
            <Pressable style={[styles.botonAnadir, { backgroundColor: categoria.color }]} onPress={crearApartado}>
              <Cruz />
            </Pressable>
          </View>
          <Text style={styles.pista}>Toca un apartado para añadirle un gasto · ✏️ para cambiarle el nombre o borrarlo</Text>
        </View>

        {/* Movimientos */}
        <Text style={styles.titulo}>Movimientos del mes</Text>
        {gastos.map((g) => (
          <Pressable
            key={g.id}
            style={styles.movimiento}
            onPress={() =>
              g.ticket
                ? router.push({ pathname: '/ticket/[id]', params: { id: g.id } })
                : router.push({ pathname: '/nuevo-gasto', params: { gastoId: g.id } })
            }
            onLongPress={() => confirmar('Eliminar gasto', '¿Eliminar este gasto?', () => deleteGasto(g.id))}
          >
            <View style={[styles.puntoMov, { backgroundColor: suave(categoria.color, 0.2) }]}>
              <Text>{g.ticket ? '🧾' : categoria.emoji}</Text>
            </View>
            <View style={{ flex: 1 }}>
              <Text style={styles.descripcion}>{g.descripcion || nombreSub(g.subcategoriaId)}</Text>
              <Text style={styles.fecha}>
                {g.ticket ? `Ticket · ${g.ticket.productos.length} productos · ` : ''}
                {formatFecha(g.fecha)}
              </Text>
              <SelectorApartado
                variante="chip"
                categoriaId={categoria.id}
                valor={g.subcategoriaId}
                onCambiar={(subId) => updateGasto(g.id, { subcategoriaId: subId })}
              />
            </View>
            <View style={{ alignItems: 'flex-end' }}>
              <Text style={styles.importe}>-{formatEuros(g.importe)}</Text>
              {devueltoPorGasto[g.id] ? (
                <Text style={styles.devuelto}>↩️ +{formatEuros(devueltoPorGasto[g.id])}</Text>
              ) : null}
            </View>
          </Pressable>
        ))}
        {gastos.length === 0 ? (
          <Text style={styles.vacio}>No hay gastos en este mes 🌱</Text>
        ) : (
          <Text style={styles.pista}>
            Toca un gasto para editarlo · mantén pulsado para eliminarlo.
          </Text>
        )}
      </ScrollView>
    </View>
  );
}

function crearEstilos(tema: Tema) {
  return StyleSheet.create({
  botonTicket: { borderRadius: 18, padding: 16, alignItems: 'center', marginBottom: 24, ...sombra },
  botonTicketTexto: { color: '#fff', fontSize: 16, fontWeight: '800' },
  botonMas: { width: 38, height: 38, borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
  devuelto: { fontSize: 12, fontWeight: '700', color: tema.positivo, marginTop: 2 },
  botonesCabecera: { flexDirection: 'row', gap: 8 },
  lapiz: { fontSize: 17 },
  lapizPequeno: { marginLeft: 10 },
  filaEdicion: { marginBottom: 14, gap: 8 },
  filaBotonesEdicion: { flexDirection: 'row', justifyContent: 'flex-end', alignItems: 'center', gap: 6 },
  botonTexto: { paddingHorizontal: 10, paddingVertical: 8 },
  textoSecundario: { fontSize: 14, fontWeight: '700', color: tema.textoSuave },
  botonGuardar: { borderRadius: 12, paddingHorizontal: 16, paddingVertical: 9 },
  textoGuardar: { color: '#fff', fontSize: 14, fontWeight: '800' },
  resumen: { borderRadius: 28, padding: 22, marginBottom: 24, ...sombra },
  emojiGrande: { fontSize: 36, marginBottom: 6 },
  mes: { color: '#fff', opacity: 0.9, fontSize: 14, fontWeight: '600' },
  total: { color: '#fff', fontSize: 38, fontWeight: '800', marginTop: 4 },
  titulo: { fontSize: 19, fontWeight: '800', color: tema.texto, marginBottom: 12 },
  tarjeta: { backgroundColor: tema.tarjeta, borderRadius: 22, padding: 16, marginBottom: 24, ...sombra },
  filaDesglose: { marginBottom: 14 },
  filaTexto: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 6 },
  nombreApartado: { fontSize: 15, fontWeight: '600', color: tema.texto },
  importeApartado: { fontSize: 15, fontWeight: '700', color: tema.texto },
  barra: { height: 8, borderRadius: 4, overflow: 'hidden' },
  barraRelleno: { height: '100%', borderRadius: 4 },
  filaNuevo: { flexDirection: 'row', gap: 8, marginTop: 6 },
  input: {
    flex: 1,
    minWidth: 0,
    backgroundColor: tema.fondo,
    borderRadius: 14,
    paddingHorizontal: 14,
    paddingVertical: 12,
    fontSize: 15,
    color: tema.texto,
  },
  botonAnadir: { width: 46, borderRadius: 14, alignItems: 'center', justifyContent: 'center' },
  movimiento: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    backgroundColor: tema.tarjeta,
    borderRadius: 18,
    padding: 14,
    marginBottom: 10,
  },
  puntoMov: { width: 40, height: 40, borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
  descripcion: { fontSize: 15, fontWeight: '600', color: tema.texto },
  fecha: { fontSize: 12, color: tema.textoSuave, marginTop: 2 },
  importe: { fontSize: 16, fontWeight: '800', color: tema.negativo },
  vacio: { textAlign: 'center', color: tema.textoSuave, marginTop: 10, fontSize: 15 },
  vacioPeq: { color: tema.textoSuave, marginBottom: 10 },
  pista: { textAlign: 'center', color: tema.textoSuave, fontSize: 12, marginTop: 10 },
});
}

/** Cruz «+» dibujada (no con texto) para que quede siempre centrada en su botón. */
function Cruz() {
  const styles = estilosCruz;
  return (
    <View style={styles.cruz}>
      <View style={styles.cruzH} />
      <View style={styles.cruzV} />
    </View>
  );
}

const estilosCruz = StyleSheet.create({
  cruz: { width: 18, height: 18 },
  cruzH: { position: 'absolute', left: 0, right: 0, top: 7, height: 4, borderRadius: 2, backgroundColor: '#fff' },
  cruzV: { position: 'absolute', top: 0, bottom: 0, left: 7, width: 4, borderRadius: 2, backgroundColor: '#fff' },
});
