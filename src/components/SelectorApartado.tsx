import { useMemo, useState } from 'react';
import { Modal, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { useDatos, useTema } from '../store/DataContext';
import { sombra, suave, Tema } from '../utils/tema';

type Props = {
  categoriaId: string;
  /** id del apartado elegido (undefined = sin apartado) */
  valor?: string;
  onCambiar: (subcategoriaId: string | undefined) => void;
  /** "campo": ancho completo, para formularios · "chip": pequeño, para listas */
  variante?: 'campo' | 'chip';
};

/** Desplegable para elegir el apartado de una sección, o escribir uno nuevo. */
export function SelectorApartado({ categoriaId, valor, onCambiar, variante = 'campo' }: Props) {
  const tema = useTema();
  const styles = useMemo(() => crearEstilos(tema), [tema]);
  const { categorias, addSubcategoria } = useDatos();
  const [abierto, setAbierto] = useState(false);
  const [nuevo, setNuevo] = useState('');

  const categoria = categorias.find((c) => c.id === categoriaId);
  if (!categoria) return null;
  const color = categoria.color;
  const actual = categoria.subcategorias.find((s) => s.id === valor);

  const elegir = (id: string | undefined) => {
    onCambiar(id);
    setAbierto(false);
    setNuevo('');
  };
  const crear = () => {
    if (!nuevo.trim()) return;
    elegir(addSubcategoria(categoriaId, nuevo));
  };

  return (
    <>
      {variante === 'campo' ? (
        <Pressable
          style={[styles.campo, { borderColor: actual ? color : tema.borde }]}
          onPress={() => setAbierto(true)}
          accessibilityLabel="Elegir apartado"
        >
          <Text style={[styles.textoCampo, !actual && { color: tema.textoSuave }]}>
            {actual ? actual.nombre : 'Elige o escribe un apartado'}
          </Text>
          <Text style={[styles.flecha, { color }]}>▾</Text>
        </Pressable>
      ) : (
        <Pressable
          style={[
            styles.chip,
            actual
              ? { backgroundColor: suave(color, 0.15) }
              : { borderWidth: 1.5, borderColor: color, borderStyle: 'dashed' },
          ]}
          onPress={() => setAbierto(true)}
          hitSlop={6}
          accessibilityLabel="Cambiar apartado"
        >
          <Text style={[styles.textoChip, { color: actual ? tema.texto : color }]} numberOfLines={1}>
            {actual ? actual.nombre : '+ Asignar apartado'} ▾
          </Text>
        </Pressable>
      )}

      <Modal visible={abierto} transparent animationType="fade" onRequestClose={() => setAbierto(false)}>
        <Pressable style={styles.fondo} onPress={() => setAbierto(false)}>
          {/* Pressable interior vacío para que tocar dentro de la tarjeta no la cierre */}
          <Pressable style={styles.tarjeta} onPress={() => {}}>
            <Text style={styles.titulo}>
              {categoria.emoji} Apartado de {categoria.nombre}
            </Text>
            <ScrollView style={{ maxHeight: 320 }} keyboardShouldPersistTaps="handled">
              {categoria.subcategorias.map((s) => {
                const elegido = s.id === valor;
                return (
                  <Pressable
                    key={s.id}
                    style={[styles.opcion, elegido && { backgroundColor: suave(color, 0.15) }]}
                    onPress={() => elegir(s.id)}
                  >
                    <Text style={[styles.textoOpcion, elegido && { fontWeight: '800' }]}>{s.nombre}</Text>
                    {elegido && <Text style={{ color, fontWeight: '800' }}>✓</Text>}
                  </Pressable>
                );
              })}
              {categoria.subcategorias.length === 0 && (
                <Text style={styles.vacio}>Esta sección aún no tiene apartados. Crea el primero aquí abajo.</Text>
              )}
              {valor && (
                <Pressable style={styles.opcion} onPress={() => elegir(undefined)}>
                  <Text style={[styles.textoOpcion, { color: tema.textoSuave }]}>Quitar apartado</Text>
                </Pressable>
              )}
            </ScrollView>

            <Text style={styles.etiqueta}>O escribe uno nuevo</Text>
            <View style={styles.filaNuevo}>
              <TextInput
                style={styles.input}
                value={nuevo}
                onChangeText={setNuevo}
                placeholder="Nombre del apartado"
                placeholderTextColor={tema.textoSuave}
                onSubmitEditing={crear}
                returnKeyType="done"
              />
              <Pressable
                style={[styles.botonCrear, { backgroundColor: nuevo.trim() ? color : suave(color, 0.4) }]}
                onPress={crear}
                disabled={!nuevo.trim()}
              >
                <Text style={styles.textoCrear}>Crear</Text>
              </Pressable>
            </View>

            <Pressable style={styles.cerrar} onPress={() => setAbierto(false)}>
              <Text style={{ color: tema.textoSuave, fontWeight: '600' }}>Cancelar</Text>
            </Pressable>
          </Pressable>
        </Pressable>
      </Modal>
    </>
  );
}

function crearEstilos(tema: Tema) {
  return StyleSheet.create({
    campo: {
      flexDirection: 'row',
      alignItems: 'center',
      backgroundColor: tema.tarjeta,
      borderRadius: 16,
      borderWidth: 1.5,
      paddingHorizontal: 16,
      paddingVertical: 14,
    },
    textoCampo: { flex: 1, fontSize: 16, color: tema.texto, fontWeight: '600' },
    flecha: { fontSize: 18, fontWeight: '800' },
    chip: { alignSelf: 'flex-start', borderRadius: 10, paddingHorizontal: 8, paddingVertical: 3, marginTop: 4 },
    textoChip: { fontSize: 12, fontWeight: '700' },
    fondo: {
      flex: 1,
      backgroundColor: 'rgba(20,15,40,0.45)',
      alignItems: 'center',
      justifyContent: 'center',
      padding: 20,
    },
    tarjeta: {
      width: '100%',
      maxWidth: 380,
      backgroundColor: tema.tarjeta,
      borderRadius: 24,
      padding: 18,
      ...sombra,
    },
    titulo: { fontSize: 18, fontWeight: '800', color: tema.texto, marginBottom: 12 },
    opcion: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      paddingVertical: 12,
      paddingHorizontal: 12,
      borderRadius: 12,
    },
    textoOpcion: { fontSize: 16, color: tema.texto },
    vacio: { color: tema.textoSuave, paddingVertical: 8 },
    etiqueta: { fontSize: 13, fontWeight: '700', color: tema.textoSuave, marginTop: 14, marginBottom: 8 },
    filaNuevo: { flexDirection: 'row', gap: 8 },
    input: {
      flex: 1,
      minWidth: 0,
      backgroundColor: tema.fondo,
      borderRadius: 12,
      paddingHorizontal: 12,
      paddingVertical: 11,
      fontSize: 15,
      color: tema.texto,
    },
    botonCrear: { borderRadius: 12, paddingHorizontal: 16, justifyContent: 'center' },
    textoCrear: { color: '#fff', fontWeight: '800' },
    cerrar: { alignItems: 'center', paddingTop: 14 },
  });
}
