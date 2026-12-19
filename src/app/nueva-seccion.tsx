import { useMemo, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { COLORES, EMOJIS, useDatos, useTema } from '../store/DataContext';
import { sombra, suave, Tema } from '../utils/tema';
import { volver } from '../utils/navegacion';

export default function NuevaSeccion() {
  const tema = useTema();
  const styles = useMemo(() => crearEstilos(tema), [tema]);
  const { categorias, addCategoria } = useDatos();
  const [nombre, setNombre] = useState('');
  const [color, setColor] = useState(COLORES[categorias.length % COLORES.length]);
  const [emoji, setEmoji] = useState(EMOJIS[categorias.length % EMOJIS.length]);
  const [error, setError] = useState('');

  const crear = () => {
    const limpio = nombre.trim();
    if (!limpio) return setError('Escribe un nombre para la sección');
    if (categorias.some((c) => c.nombre.toLowerCase() === limpio.toLowerCase()))
      return setError('Ya existe una sección con ese nombre');
    addCategoria(limpio, color, emoji);
    volver();
  };

  return (
    <ScrollView
      style={styles.pantalla}
      contentContainerStyle={styles.contenido}
      keyboardShouldPersistTaps="handled"
    >
      {/* Vista previa de cómo quedará */}
      <View style={[styles.previa, { backgroundColor: suave(color, 0.16) }]}>
        <View style={[styles.circuloEmoji, { backgroundColor: color }]}>
          <Text style={styles.emoji}>{emoji}</Text>
        </View>
        <Text style={styles.nombrePrevia} numberOfLines={1}>
          {nombre.trim() || 'Tu nueva sección'}
        </Text>
      </View>

      <Text style={styles.etiqueta}>Nombre</Text>
      <TextInput
        style={styles.input}
        value={nombre}
        onChangeText={(t) => {
          setNombre(t);
          setError('');
        }}
        placeholder="Ej. Mascotas"
        placeholderTextColor={tema.textoSuave}
        returnKeyType="done"
        onSubmitEditing={crear}
        autoFocus
      />

      <Text style={styles.etiqueta}>Icono</Text>
      <View style={styles.opciones}>
        {EMOJIS.map((e) => (
          <Pressable
            key={e}
            onPress={() => setEmoji(e)}
            style={[styles.opcionEmoji, emoji === e && { backgroundColor: suave(color, 0.3), borderColor: color }]}
          >
            <Text style={{ fontSize: 22 }}>{e}</Text>
          </Pressable>
        ))}
      </View>

      <Text style={styles.etiqueta}>Color</Text>
      <View style={styles.opciones}>
        {COLORES.map((c) => (
          <Pressable
            key={c}
            onPress={() => setColor(c)}
            style={[styles.opcionColor, { backgroundColor: c }, color === c && styles.colorActivo]}
            accessibilityLabel={`Color ${c}`}
          />
        ))}
      </View>

      {error ? <Text style={styles.error}>{error}</Text> : null}
      <Pressable style={[styles.boton, { backgroundColor: color }]} onPress={crear}>
        <Text style={styles.botonTexto}>Crear sección ✓</Text>
      </Pressable>
    </ScrollView>
  );
}

function crearEstilos(tema: Tema) {
  return StyleSheet.create({
    pantalla: { flex: 1, width: '100%', backgroundColor: tema.fondo },
    contenido: { padding: 20, paddingBottom: 40 },
    previa: { flexDirection: 'row', alignItems: 'center', gap: 14, borderRadius: 22, padding: 16 },
    circuloEmoji: { width: 54, height: 54, borderRadius: 17, alignItems: 'center', justifyContent: 'center' },
    emoji: { fontSize: 28 },
    nombrePrevia: { flex: 1, fontSize: 20, fontWeight: '800', color: tema.texto },
    etiqueta: { fontSize: 15, fontWeight: '700', color: tema.texto, marginTop: 22, marginBottom: 10 },
    input: {
      backgroundColor: tema.tarjeta,
      borderRadius: 16,
      padding: 16,
      fontSize: 16,
      color: tema.texto,
      borderWidth: 1,
      borderColor: tema.borde,
    },
    opciones: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
    opcionEmoji: {
      width: 46,
      height: 46,
      borderRadius: 14,
      alignItems: 'center',
      justifyContent: 'center',
      backgroundColor: tema.tarjeta,
      borderWidth: 2,
      borderColor: 'transparent',
    },
    opcionColor: { width: 38, height: 38, borderRadius: 19 },
    colorActivo: { borderWidth: 3, borderColor: tema.texto },
    error: { color: tema.negativo, marginTop: 14, fontWeight: '600' },
    boton: { borderRadius: 18, padding: 18, alignItems: 'center', marginTop: 28, ...sombra },
    botonTexto: { color: '#fff', fontSize: 17, fontWeight: '800' },
  });
}
