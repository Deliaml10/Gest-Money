import { router } from 'expo-router';
import { useMemo, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Switch, Text, TextInput, View } from 'react-native';
import { ID_COMPRA, useDatos, useTema } from '../store/DataContext';
import { confirmar } from '../utils/confirmar';
import { formatEuros, parseImporte } from '../utils/format';
import { notificar } from '../utils/notificaciones';
import { sombra, suave, Tema, TEMAS } from '../utils/tema';

export default function Ajustes() {
  const tema = useTema();
  const styles = useMemo(() => crearEstilos(tema), [tema]);
  const { presupuestoDe, mesActual, categorias, gastos, deleteCategoria, borrarGastos, restablecerTodo, setTema } =
    useDatos();
  const { avisos, setAvisos } = useDatos();
  const [umbralTexto, setUmbralTexto] = useState(String(avisos.umbral).replace('.', ','));
  const [mensajePrueba, setMensajePrueba] = useState('');
  const guardarUmbral = () => {
    const n = parseImporte(umbralTexto);
    if (!isNaN(n) && n > 0) setAvisos({ umbral: n, avisadoMes: undefined });
    else setUmbralTexto(String(avisos.umbral).replace('.', ','));
  };
  const probar = async () => {
    const ok = await notificar('🔔 Prueba de aviso', 'Así te avisaré cuando quede poco presupuesto.');
    setMensajePrueba(ok ? '✅ Notificación enviada' : '⚠️ No hay permiso para notificaciones. Actívalo en los ajustes del móvil o del navegador.');
  };

  const eliminar = (id: string, nombreCat: string) => {
    const n = gastos.filter((g) => g.categoriaId === id).length;
    const extra = n > 0 ? ` Se borrarán también sus ${n} gasto(s).` : '';
    confirmar('Eliminar sección', `¿Eliminar «${nombreCat}»?${extra}`, () => deleteCategoria(id));
  };

  return (
    <ScrollView style={styles.pantalla} contentContainerStyle={styles.contenido}>
      {/* Color de la app */}
      <Text style={styles.titulo}>🎨 Color de la app</Text>
      <View style={styles.temas}>
        {Object.values(TEMAS).map((t) => {
          const activo = t.id === tema.id;
          return (
            <Pressable
              key={t.id}
              onPress={() => setTema(t.id)}
              style={[
                styles.tarjetaTema,
                { backgroundColor: t.fondo, borderColor: activo ? t.primario : 'transparent' },
              ]}
              accessibilityLabel={`Tema ${t.nombre}`}
            >
              <View style={styles.muestras}>
                <View style={[styles.muestraGrande, { backgroundColor: t.primario }]} />
                <View style={[styles.muestra, { backgroundColor: t.burbuja1 }]} />
                <View style={[styles.muestra, { backgroundColor: t.burbuja2 }]} />
              </View>
              <Text style={[styles.nombreTema, { color: t.texto }]}>{t.nombre}</Text>
              {activo && <Text style={[styles.marca, { color: t.primario }]}>✓ Activo</Text>}
            </Pressable>
          );
        })}
      </View>

      {/* Presupuesto */}
      <Text style={styles.titulo}>💰 Presupuesto mensual</Text>
      <Pressable style={styles.tarjeta} onPress={() => router.push({ pathname: '/presupuesto', params: { mes: mesActual } })}>
        <View style={{ flex: 1 }}>
          <Text style={styles.textoFila}>Dinero disponible cada mes</Text>
          <Text style={styles.subtexto}>{presupuestoDe(mesActual) > 0 ? formatEuros(presupuestoDe(mesActual)) : 'Sin fijar'}</Text>
        </View>
        <Text style={styles.flecha}>Cambiar ›</Text>
      </Pressable>

      {/* Secciones */}
      <Text style={styles.titulo}>🔔 Aviso de presupuesto</Text>
      <View style={[styles.tarjeta, { flexDirection: 'column', alignItems: 'stretch' }]}>
        <View style={styles.filaAviso}>
          <View style={{ flex: 1 }}>
            <Text style={styles.textoFila}>Avisarme cuando quede poco</Text>
            <Text style={styles.subtexto}>Aviso en la app y notificación en el móvil, una vez al mes</Text>
          </View>
          <Switch
            value={avisos.activo}
            onValueChange={(v) => setAvisos({ activo: v, avisadoMes: undefined })}
            trackColor={{ true: tema.primario, false: tema.borde }}
            thumbColor="#ffffff"
          />
        </View>
        {avisos.activo && (
          <>
            <View style={[styles.filaAviso, { marginTop: 12 }]}>
              <Text style={[styles.textoFila, { flex: 1 }]}>Cuando queden menos de</Text>
              <TextInput
                style={styles.inputUmbral}
                value={umbralTexto}
                onChangeText={setUmbralTexto}
                onBlur={guardarUmbral}
                onSubmitEditing={guardarUmbral}
                keyboardType="decimal-pad"
                returnKeyType="done"
              />
              <Text style={styles.textoFila}>€</Text>
            </View>
            <Pressable style={styles.botonPrueba} onPress={probar}>
              <Text style={styles.textoPrueba}>Probar notificación</Text>
            </Pressable>
            {mensajePrueba ? <Text style={[styles.subtexto, { textAlign: 'center' }]}>{mensajePrueba}</Text> : null}
          </>
        )}
      </View>

      <Text style={styles.titulo}>📂 Tus secciones</Text>
      <Pressable style={styles.tarjeta} onPress={() => router.push('/ahorros')}>
        <View style={[styles.circuloPeq, { backgroundColor: suave(tema.positivo, 0.25) }]}>
          <Text style={{ fontSize: 20 }}>🐷</Text>
        </View>
        <View style={{ flex: 1 }}>
          <Text style={styles.textoFila}>Ahorros</Text>
          <Text style={styles.subtexto}>Aportes y retiradas a mano</Text>
        </View>
        <Text style={styles.fija}>📌 Fija</Text>
      </Pressable>
      <Pressable style={styles.botonNueva} onPress={() => router.push('/nueva-seccion')}>
        <Text style={styles.botonNuevaTexto}>+ Nueva sección</Text>
      </Pressable>
      {categorias.map((c) => (
        <Pressable
          key={c.id}
          style={styles.tarjeta}
          onPress={() => router.push({ pathname: '/categoria/[id]', params: { id: c.id } })}
        >
          <View style={[styles.circuloPeq, { backgroundColor: suave(c.color, 0.25) }]}>
            <Text style={{ fontSize: 20 }}>{c.emoji}</Text>
          </View>
          <View style={{ flex: 1 }}>
            <Text style={styles.textoFila}>{c.nombre}</Text>
            <Text style={styles.subtexto} numberOfLines={1}>
              {c.subcategorias.length > 0
                ? c.subcategorias.map((s) => s.nombre).join(', ')
                : 'Sin apartados · toca para añadir'}
            </Text>
          </View>
          {c.id === ID_COMPRA ? (
            <Text style={styles.fija}>📌 Fija</Text>
          ) : (
            <Pressable onPress={() => eliminar(c.id, c.nombre)} hitSlop={10}>
              <Text style={styles.eliminar}>🗑️</Text>
            </Pressable>
          )}
        </Pressable>
      ))}

      {/* Datos */}
      <Text style={styles.titulo}>⚠️ Datos</Text>
      <Pressable
        style={styles.tarjeta}
        onPress={() =>
          confirmar('Borrar gastos', '¿Borrar todos los gastos? Se mantienen las secciones y el presupuesto.', borrarGastos)
        }
      >
        <Text style={[styles.textoFila, { color: tema.negativo }]}>Borrar todos los gastos</Text>
      </Pressable>
      <Pressable
        style={styles.tarjeta}
        onPress={() =>
          confirmar(
            'Restablecer la app',
            '¿Volver a dejar la app como recién instalada? Se borra todo.',
            restablecerTodo,
          )
        }
      >
        <Text style={[styles.textoFila, { color: tema.negativo }]}>Restablecer la aplicación</Text>
      </Pressable>
    </ScrollView>
  );
}

function crearEstilos(tema: Tema) {
  return StyleSheet.create({
    pantalla: { flex: 1, width: '100%', backgroundColor: tema.fondo },
    contenido: { padding: 20, paddingBottom: 40 },
    titulo: { fontSize: 17, fontWeight: '800', color: tema.texto, marginTop: 14, marginBottom: 10 },
    temas: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
    tarjetaTema: {
      width: '48%',
      borderRadius: 18,
      padding: 12,
      borderWidth: 3,
      ...sombra,
    },
    muestras: { flexDirection: 'row', gap: 6, marginBottom: 8 },
    muestraGrande: { flex: 1, height: 32, borderRadius: 10 },
    muestra: { width: 32, height: 32, borderRadius: 10 },
    nombreTema: { fontSize: 15, fontWeight: '700' },
    marca: { fontSize: 12, fontWeight: '800', marginTop: 2 },
    tarjeta: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 12,
      backgroundColor: tema.tarjeta,
      borderRadius: 20,
      padding: 16,
      marginBottom: 10,
      ...sombra,
    },
    textoFila: { fontSize: 16, fontWeight: '600', color: tema.texto },
    subtexto: { fontSize: 13, color: tema.textoSuave, marginTop: 2 },
    flecha: { color: tema.primario, fontWeight: '700' },
    botonNueva: {
      backgroundColor: tema.primario,
      borderRadius: 18,
      padding: 16,
      alignItems: 'center',
      marginBottom: 12,
      ...sombra,
    },
    botonNuevaTexto: { color: '#fff', fontSize: 16, fontWeight: '800' },
    circuloPeq: { width: 42, height: 42, borderRadius: 14, alignItems: 'center', justifyContent: 'center' },
    eliminar: { fontSize: 20 },
    filaAviso: { flexDirection: 'row', alignItems: 'center', gap: 10 },
    inputUmbral: {
      width: 80,
      minWidth: 0,
      backgroundColor: tema.fondo,
      borderRadius: 12,
      paddingHorizontal: 10,
      paddingVertical: 8,
      fontSize: 16,
      fontWeight: '700',
      color: tema.texto,
      textAlign: 'right',
    },
    botonPrueba: { alignItems: 'center', padding: 10, marginTop: 10, borderRadius: 12, backgroundColor: tema.fondo },
    textoPrueba: { color: tema.primario, fontWeight: '800' },
    fija: { fontSize: 12, fontWeight: '700', color: tema.textoSuave },
  });
}
