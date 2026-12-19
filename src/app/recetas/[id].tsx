import { Stack, useLocalSearchParams } from 'expo-router';
import { useMemo } from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { ID_COMPRA, useDatos, useTema } from '../../store/DataContext';
import { ingredientesDeProducto, INGREDIENTE_POR_ID, NOMBRE_TIPO, recetaPorId } from '../../utils/recetas';
import { sombra, suave, Tema } from '../../utils/tema';

export default function DetalleReceta() {
  const tema = useTema();
  const styles = useMemo(() => crearEstilos(tema), [tema]);
  const { id } = useLocalSearchParams<{ id: string }>();
  const { gastos, categorias } = useDatos();
  const color = categorias.find((c) => c.id === ID_COMPRA)?.color ?? tema.primario;
  const receta = recetaPorId(Number(id));

  // Lo que tienes según los tickets de los últimos 30 días
  const tengo = useMemo(() => {
    const desde = Date.now() - 30 * 24 * 3600 * 1000;
    const ids = new Set<string>();
    for (const g of gastos) {
      if (!g.ticket || new Date(g.fecha).getTime() < desde) continue;
      for (const p of g.ticket.productos) ingredientesDeProducto(p.nombre).forEach((x) => ids.add(x));
    }
    return ids;
  }, [gastos]);

  if (!receta) return <Text style={styles.vacio}>Receta no encontrada.</Text>;

  return (
    <ScrollView style={styles.pantalla} contentContainerStyle={styles.contenido}>
      <Stack.Screen options={{ title: 'Receta' }} />
      <View style={[styles.cabecera, { backgroundColor: color }]}>
        <Text style={styles.nombre}>{receta.nombre}</Text>
        <Text style={styles.datos}>
          ⏱ {receta.minutos} min · 👥 2 personas · {receta.tipos.map((t) => NOMBRE_TIPO[t]).join(' · ')}
        </Text>
      </View>

      <Text style={styles.titulo}>Ingredientes</Text>
      <View style={styles.tarjeta}>
        {receta.ingredientes.map((i) => {
          const ing = INGREDIENTE_POR_ID[i.id];
          const estado = ing?.basico ? 'despensa' : tengo.has(i.id) ? 'tengo' : 'falta';
          return (
            <View key={i.id} style={styles.ingrediente}>
              <View
                style={[
                  styles.marca,
                  {
                    backgroundColor:
                      estado === 'tengo'
                        ? suave(tema.positivo, 0.2)
                        : estado === 'falta'
                          ? suave(tema.negativo, 0.15)
                          : tema.fondo,
                  },
                ]}
              >
                <Text style={styles.icono}>{estado === 'tengo' ? '✓' : estado === 'falta' ? '🛒' : '🧂'}</Text>
              </View>
              <Text style={styles.nombreIng}>{ing?.nombre ?? i.id}</Text>
              {i.cantidad ? <Text style={styles.cantidad}>{i.cantidad}</Text> : null}
            </View>
          );
        })}
        <Text style={styles.leyenda}>✓ lo has comprado · 🛒 te falta · 🧂 de despensa</Text>
      </View>

      <Text style={styles.titulo}>Preparación</Text>
      <View style={styles.tarjeta}>
        {receta.pasos.map((p, n) => (
          <View key={n} style={styles.paso}>
            <View style={[styles.numero, { backgroundColor: color }]}>
              <Text style={styles.textoNumero}>{n + 1}</Text>
            </View>
            <Text style={styles.textoPaso}>{p}</Text>
          </View>
        ))}
      </View>
    </ScrollView>
  );
}

function crearEstilos(tema: Tema) {
  return StyleSheet.create({
    pantalla: { flex: 1, width: '100%', backgroundColor: tema.fondo },
    contenido: { padding: 20, paddingBottom: 40 },
    cabecera: { borderRadius: 24, padding: 20, ...sombra },
    nombre: { color: '#fff', fontSize: 24, fontWeight: '800' },
    datos: { color: '#fff', opacity: 0.92, fontSize: 13, marginTop: 6, fontWeight: '600' },
    titulo: { fontSize: 18, fontWeight: '800', color: tema.texto, marginTop: 22, marginBottom: 10 },
    tarjeta: { backgroundColor: tema.tarjeta, borderRadius: 20, padding: 14, ...sombra },
    ingrediente: { flexDirection: 'row', alignItems: 'center', gap: 10, paddingVertical: 6 },
    marca: { width: 30, height: 30, borderRadius: 10, alignItems: 'center', justifyContent: 'center' },
    icono: { fontSize: 14 },
    nombreIng: { flex: 1, fontSize: 15, color: tema.texto },
    cantidad: { fontSize: 14, color: tema.textoSuave, fontWeight: '600' },
    leyenda: { fontSize: 12, color: tema.textoSuave, textAlign: 'center', marginTop: 8 },
    paso: { flexDirection: 'row', gap: 12, paddingVertical: 8 },
    numero: { width: 26, height: 26, borderRadius: 13, alignItems: 'center', justifyContent: 'center' },
    textoNumero: { color: '#fff', fontWeight: '800', fontSize: 13 },
    textoPaso: { flex: 1, fontSize: 15, color: tema.texto, lineHeight: 21 },
    vacio: { textAlign: 'center', color: tema.textoSuave, marginTop: 30 },
  });
}
