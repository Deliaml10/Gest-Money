import { router, Stack, useLocalSearchParams } from 'expo-router';
import { useMemo, useState } from 'react';
import { Image, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SelectorApartado } from '../../components/SelectorApartado';
import { ID_COMPRA, useDatos, useTema } from '../../store/DataContext';
import { confirmar } from '../../utils/confirmar';
import { formatEuros } from '../../utils/format';
import { volver } from '../../utils/navegacion';
import { sombra, Tema } from '../../utils/tema';

export default function DetalleTicket() {
  const tema = useTema();
  const styles = useMemo(() => crearEstilos(tema), [tema]);
  const { id } = useLocalSearchParams<{ id: string }>();
  const { gastos, categorias, deleteGasto, updateGasto } = useDatos();
  const [fotoGrande, setFotoGrande] = useState(false);

  const gasto = gastos.find((g) => g.id === id);
  const compra = categorias.find((c) => c.id === ID_COMPRA);
  const color = compra?.color ?? tema.primario;

  if (!gasto?.ticket) {
    return <Text style={styles.vacio}>Este ticket ya no existe.</Text>;
  }
  const { ticket } = gasto;
  const fecha = new Date(gasto.fecha).toLocaleDateString('es-ES', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  });
  const sumaProductos = ticket.productos.reduce((a, p) => a + p.precio, 0);

  return (
    <ScrollView style={styles.pantalla} contentContainerStyle={styles.contenido}>
      <Stack.Screen
        options={{
          headerRight: () => (
            <Pressable
              onPress={() => router.push({ pathname: '/nuevo-gasto', params: { gastoId: gasto.id } })}
              style={styles.botonEditar}
              accessibilityLabel="Editar ticket"
            >
              <Text style={styles.textoEditar}>✏️ Editar</Text>
            </Pressable>
          ),
        }}
      />
      <View style={[styles.cabecera, { backgroundColor: color }]}>
        <Text style={styles.super}>🏪 {ticket.supermercado}</Text>
        <Text style={styles.fecha}>{fecha}</Text>
        <Text style={styles.total}>{formatEuros(gasto.importe)}</Text>
      </View>

      <Text style={styles.titulo}>Apartado</Text>
      <View style={{ marginBottom: 20 }}>
        <SelectorApartado
          categoriaId={gasto.categoriaId}
          valor={gasto.subcategoriaId}
          onCambiar={(subId) => updateGasto(gasto.id, { subcategoriaId: subId })}
        />
      </View>

      {ticket.foto && (
        <Pressable onPress={() => setFotoGrande((v) => !v)} style={styles.tarjeta}>
          <Image
            source={{ uri: ticket.foto }}
            style={[styles.foto, fotoGrande && styles.fotoGrande]}
            resizeMode="contain"
          />
          <Text style={styles.pista}>{fotoGrande ? 'Toca para reducir' : 'Toca para ampliar'}</Text>
        </Pressable>
      )}

      <Text style={styles.titulo}>🧾 Productos ({ticket.productos.length})</Text>
      <View style={styles.tarjeta}>
        {ticket.productos.map((p, i) => (
          <View key={i} style={styles.producto}>
            <Text style={styles.nombre}>{p.nombre}</Text>
            <Text style={styles.precio}>{formatEuros(p.precio)}</Text>
          </View>
        ))}
        {ticket.productos.length === 0 && <Text style={styles.pista}>No se apuntaron productos.</Text>}
        <View style={[styles.producto, styles.filaTotal]}>
          <Text style={styles.nombreTotal}>Total</Text>
          <Text style={styles.precioTotal}>{formatEuros(gasto.importe)}</Text>
        </View>
        {ticket.productos.length > 0 && Math.abs(sumaProductos - gasto.importe) > 0.009 && (
          <Text style={styles.pista}>La suma de productos es {formatEuros(sumaProductos)}.</Text>
        )}
      </View>

      <Pressable
        style={styles.borrar}
        onPress={() =>
          confirmar('Eliminar ticket', '¿Eliminar este ticket y su foto?', () => {
            deleteGasto(gasto.id);
            volver();
          })
        }
      >
        <Text style={styles.borrarTexto}>🗑️ Eliminar ticket</Text>
      </Pressable>
    </ScrollView>
  );
}

function crearEstilos(tema: Tema) {
  return StyleSheet.create({
    botonEditar: { paddingHorizontal: 12, paddingVertical: 8, borderRadius: 12, backgroundColor: tema.tarjeta },
    textoEditar: { fontSize: 14, fontWeight: '700', color: tema.texto },
    pantalla: { flex: 1, width: '100%', backgroundColor: tema.fondo },
    contenido: { padding: 20, paddingBottom: 40 },
    cabecera: { borderRadius: 26, padding: 22, marginBottom: 20, ...sombra },
    super: { color: '#fff', fontSize: 22, fontWeight: '800' },
    fecha: { color: '#fff', opacity: 0.9, fontSize: 14, marginTop: 4 },
    total: { color: '#fff', fontSize: 38, fontWeight: '800', marginTop: 10 },
    tarjeta: { backgroundColor: tema.tarjeta, borderRadius: 20, padding: 14, marginBottom: 20, ...sombra },
    foto: { width: '100%', height: 220, borderRadius: 12, backgroundColor: tema.fondo },
    fotoGrande: { height: 560 },
    titulo: { fontSize: 18, fontWeight: '800', color: tema.texto, marginBottom: 10 },
    producto: {
      flexDirection: 'row',
      justifyContent: 'space-between',
      paddingVertical: 9,
      borderBottomWidth: 1,
      borderBottomColor: tema.borde,
      gap: 10,
    },
    nombre: { flex: 1, fontSize: 15, color: tema.texto },
    precio: { fontSize: 15, fontWeight: '700', color: tema.texto },
    filaTotal: { borderBottomWidth: 0, paddingTop: 12 },
    nombreTotal: { fontSize: 17, fontWeight: '800', color: tema.texto },
    precioTotal: { fontSize: 17, fontWeight: '800', color: tema.texto },
    pista: { textAlign: 'center', color: tema.textoSuave, fontSize: 13, marginTop: 8 },
    vacio: { textAlign: 'center', color: tema.textoSuave, marginTop: 30, fontSize: 15 },
    borrar: { alignItems: 'center', padding: 16, borderRadius: 16, backgroundColor: tema.tarjeta },
    borrarTexto: { color: tema.negativo, fontWeight: '800', fontSize: 15 },
  });
}
