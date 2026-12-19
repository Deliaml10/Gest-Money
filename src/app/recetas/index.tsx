import { router } from 'expo-router';
import { useMemo, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { ID_COMPRA, useDatos, useTema } from '../../store/DataContext';
import { sombra, suave, Tema } from '../../utils/tema';
import {
  ingredientesDeProducto,
  INGREDIENTE_POR_ID,
  NOMBRE_TIPO,
  normalizarTexto,
  recomendar,
  Recomendacion,
  TipoReceta,
  todasLasRecetas,
} from '../../utils/recetas';

/** Días hacia atrás que se miran en los tickets para saber qué tienes en casa. */
const DIAS = 30;
const POR_GRUPO = 15;

export default function Recetas() {
  const tema = useTema();
  const styles = useMemo(() => crearEstilos(tema), [tema]);
  const { gastos, categorias } = useDatos();
  const color = categorias.find((c) => c.id === ID_COMPRA)?.color ?? tema.primario;
  const [tipo, setTipo] = useState<TipoReceta | null>(null);
  const [busqueda, setBusqueda] = useState('');
  const [verMas, setVerMas] = useState<Record<number, boolean>>({});

  // Ingredientes que tienes según los tickets recientes
  const tengo = useMemo(() => {
    const desde = Date.now() - DIAS * 24 * 3600 * 1000;
    const ids = new Set<string>();
    for (const g of gastos) {
      if (!g.ticket || new Date(g.fecha).getTime() < desde) continue;
      for (const p of g.ticket.productos) ingredientesDeProducto(p.nombre).forEach((id) => ids.add(id));
    }
    return ids;
  }, [gastos]);

  const buscando = busqueda.trim().length >= 2;

  const resultados = useMemo(() => {
    const filtroTipo = (r: Recomendacion) => !tipo || r.receta.tipos.includes(tipo);
    if (buscando) {
      // Búsqueda en todas las recetas (por nombre o ingrediente), con lo que tienes y te falta
      const q = normalizarTexto(busqueda).trim();
      return recomendar(tengo, Infinity, true)
        .filter(filtroTipo)
        .filter((r) =>
          normalizarTexto(
            `${r.receta.nombre} ${r.receta.ingredientes.map((i) => INGREDIENTE_POR_ID[i.id]?.nombre).join(' ')}`,
          ).includes(q),
        );
    }
    return recomendar(tengo).filter(filtroTipo);
  }, [tengo, tipo, busqueda, buscando]);

  const grupos: { titulo: string; lista: Recomendacion[] }[] = buscando
    ? [{ titulo: `🔎 ${resultados.length} recetas encontradas`, lista: resultados }]
    : [
        { titulo: '✅ Puedes hacerlas ya', lista: resultados.filter((r) => r.faltan.length === 0) },
        { titulo: '🛒 Te falta 1 cosa', lista: resultados.filter((r) => r.faltan.length === 1) },
        { titulo: '🛒 Te faltan 2 cosas', lista: resultados.filter((r) => r.faltan.length === 2) },
      ];

  const nombreIng = (id: string) => INGREDIENTE_POR_ID[id]?.nombre ?? id;

  return (
    <ScrollView style={styles.pantalla} contentContainerStyle={styles.contenido} keyboardShouldPersistTaps="handled">
      <View style={[styles.cabecera, { backgroundColor: color }]}>
        <Text style={styles.tituloCabecera}>🍳 Comidas recomendadas</Text>
        <Text style={styles.textoCabecera}>
          {tengo.size > 0
            ? `Según lo que has comprado en los últimos ${DIAS} días (${tengo.size} ingredientes). Sal, aceite y especias se dan por hecho.`
            : `Aún no hay productos en tus tickets de los últimos ${DIAS} días. Añade tickets con sus productos para ver recetas a tu medida; mientras, puedes buscar entre las ${todasLasRecetas().length} recetas.`}
        </Text>
        {tengo.size > 0 && (
          <View style={styles.chips}>
            {[...tengo].map((id) => (
              <View key={id} style={styles.chipCabecera}>
                <Text style={styles.textoChipCabecera}>{nombreIng(id)}</Text>
              </View>
            ))}
          </View>
        )}
      </View>

      <TextInput
        style={styles.buscador}
        value={busqueda}
        onChangeText={setBusqueda}
        placeholder={`🔎 Buscar entre ${todasLasRecetas().length} recetas o por ingrediente`}
        placeholderTextColor={tema.textoSuave}
      />

      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.filtros}>
        {([null, 'D', 'C', 'N', 'P', 'A'] as (TipoReceta | null)[]).map((t) => {
          const activo = tipo === t;
          return (
            <Pressable
              key={t ?? 'todas'}
              onPress={() => setTipo(t)}
              style={[styles.filtro, { backgroundColor: activo ? color : suave(color, 0.15) }]}
            >
              <Text style={[styles.textoFiltro, activo && { color: '#fff' }]}>{t ? NOMBRE_TIPO[t] : 'Todas'}</Text>
            </Pressable>
          );
        })}
      </ScrollView>

      {grupos.map((g, i) =>
        g.lista.length === 0 ? null : (
          <View key={g.titulo}>
            <Text style={styles.tituloGrupo}>
              {g.titulo} {!buscando && <Text style={styles.cuenta}>({g.lista.length})</Text>}
            </Text>
            {(verMas[i] ? g.lista : g.lista.slice(0, POR_GRUPO)).map((r) => (
              <Pressable
                key={r.receta.id}
                style={styles.receta}
                onPress={() => router.push({ pathname: '/recetas/[id]', params: { id: String(r.receta.id) } })}
              >
                <View style={styles.filaTitulo}>
                  <Text style={styles.nombreReceta}>{r.receta.nombre}</Text>
                  <Text style={styles.minutos}>⏱ {r.receta.minutos} min</Text>
                </View>
                <Text style={styles.tipos}>{r.receta.tipos.map((t) => NOMBRE_TIPO[t]).join(' · ')}</Text>
                <View style={styles.chips}>
                  {r.tengo.map((id) => (
                    <View key={id} style={[styles.chip, { backgroundColor: suave(tema.positivo, 0.18) }]}>
                      <Text style={styles.textoChip}>✓ {nombreIng(id)}</Text>
                    </View>
                  ))}
                  {r.faltan.slice(0, 6).map((id) => (
                    <View key={id} style={[styles.chip, { backgroundColor: suave(tema.negativo, 0.14) }]}>
                      <Text style={styles.textoChip}>🛒 {nombreIng(id)}</Text>
                    </View>
                  ))}
                  {r.faltan.length > 6 && <Text style={styles.tipos}>+{r.faltan.length - 6}</Text>}
                </View>
              </Pressable>
            ))}
            {!verMas[i] && g.lista.length > POR_GRUPO && (
              <Pressable style={styles.verMas} onPress={() => setVerMas((v) => ({ ...v, [i]: true }))}>
                <Text style={[styles.textoVerMas, { color }]}>Ver {g.lista.length - POR_GRUPO} más</Text>
              </Pressable>
            )}
          </View>
        ),
      )}

      {resultados.length === 0 && (
        <Text style={styles.vacio}>
          {buscando
            ? 'No hay recetas con esa búsqueda.'
            : tengo.size > 0
              ? 'No hay recetas para las que te falten 2 cosas o menos. Prueba a buscar una receta.'
              : 'Busca una receta arriba para verla.'}
        </Text>
      )}
    </ScrollView>
  );
}

function crearEstilos(tema: Tema) {
  return StyleSheet.create({
    pantalla: { flex: 1, width: '100%', backgroundColor: tema.fondo },
    contenido: { padding: 20, paddingBottom: 40 },
    cabecera: { borderRadius: 24, padding: 18, ...sombra },
    tituloCabecera: { color: '#fff', fontSize: 20, fontWeight: '800' },
    textoCabecera: { color: '#fff', opacity: 0.92, fontSize: 13, marginTop: 6, lineHeight: 18 },
    chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 6, marginTop: 10 },
    chipCabecera: { backgroundColor: 'rgba(255,255,255,0.22)', borderRadius: 10, paddingHorizontal: 8, paddingVertical: 3 },
    textoChipCabecera: { color: '#fff', fontSize: 12, fontWeight: '700' },
    buscador: {
      backgroundColor: tema.tarjeta,
      borderRadius: 16,
      padding: 14,
      fontSize: 15,
      color: tema.texto,
      marginTop: 16,
      borderWidth: 1,
      borderColor: tema.borde,
    },
    filtros: { gap: 8, paddingVertical: 12 },
    filtro: { borderRadius: 14, paddingHorizontal: 14, paddingVertical: 8 },
    textoFiltro: { fontSize: 14, fontWeight: '700', color: tema.texto },
    tituloGrupo: { fontSize: 18, fontWeight: '800', color: tema.texto, marginTop: 10, marginBottom: 10 },
    cuenta: { fontSize: 14, color: tema.textoSuave, fontWeight: '600' },
    receta: { backgroundColor: tema.tarjeta, borderRadius: 18, padding: 14, marginBottom: 10, ...sombra },
    filaTitulo: { flexDirection: 'row', alignItems: 'flex-start', gap: 8 },
    nombreReceta: { flex: 1, fontSize: 16, fontWeight: '800', color: tema.texto },
    minutos: { fontSize: 12, color: tema.textoSuave, fontWeight: '700', marginTop: 2 },
    tipos: { fontSize: 12, color: tema.textoSuave, marginTop: 2 },
    chip: { borderRadius: 10, paddingHorizontal: 8, paddingVertical: 3 },
    textoChip: { fontSize: 12, color: tema.texto, fontWeight: '600' },
    verMas: { alignItems: 'center', padding: 10 },
    textoVerMas: { fontWeight: '800' },
    vacio: { textAlign: 'center', color: tema.textoSuave, marginTop: 20, fontSize: 15 },
  });
}
