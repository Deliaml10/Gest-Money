import { useMemo } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useDatos, useTema } from '../store/DataContext';
import { nombreMesClave, sumarMeses } from '../utils/format';
import { sombra, Tema } from '../utils/tema';

/** ◀ noviembre 2026 ▶ — cambia el mes que se ve en Inicio y en las secciones. */
export function SelectorMes() {
  const tema = useTema();
  const styles = useMemo(() => crearEstilos(tema), [tema]);
  const { mesVisto, setMesVisto, mesActual, resumenAhorros } = useDatos();
  const primerMes = resumenAhorros.meses[0]?.mes ?? mesActual;
  const hayAnterior = mesVisto > primerMes;
  const haySiguiente = mesVisto < mesActual;

  return (
    <View style={styles.fila}>
      <Pressable
        style={[styles.flecha, !hayAnterior && styles.apagada]}
        onPress={() => hayAnterior && setMesVisto(sumarMeses(mesVisto, -1))}
        disabled={!hayAnterior}
        accessibilityLabel="Mes anterior"
      >
        <Text style={styles.textoFlecha}>◀</Text>
      </Pressable>
      <View style={styles.centro}>
        <Text style={styles.mes}>{nombreMesClave(mesVisto)}</Text>
        {mesVisto !== mesActual ? (
          <Pressable onPress={() => setMesVisto(mesActual)} hitSlop={8}>
            <Text style={styles.volver}>Volver al mes actual</Text>
          </Pressable>
        ) : (
          <Text style={styles.actual}>Mes actual</Text>
        )}
      </View>
      <Pressable
        style={[styles.flecha, !haySiguiente && styles.apagada]}
        onPress={() => haySiguiente && setMesVisto(sumarMeses(mesVisto, 1))}
        disabled={!haySiguiente}
        accessibilityLabel="Mes siguiente"
      >
        <Text style={styles.textoFlecha}>▶</Text>
      </Pressable>
    </View>
  );
}

function crearEstilos(tema: Tema) {
  return StyleSheet.create({
    fila: {
      flexDirection: 'row',
      alignItems: 'center',
      backgroundColor: tema.tarjeta,
      borderRadius: 18,
      padding: 6,
      marginBottom: 16,
      ...sombra,
    },
    flecha: {
      width: 42,
      height: 42,
      borderRadius: 13,
      alignItems: 'center',
      justifyContent: 'center',
      backgroundColor: tema.fondo,
    },
    apagada: { opacity: 0.3 },
    textoFlecha: { color: tema.primario, fontSize: 16, fontWeight: '800' },
    centro: { flex: 1, alignItems: 'center' },
    mes: { fontSize: 17, fontWeight: '800', color: tema.texto, textTransform: 'capitalize' },
    actual: { fontSize: 12, color: tema.textoSuave, marginTop: 1 },
    volver: { fontSize: 12, color: tema.primario, fontWeight: '700', marginTop: 1 },
  });
}
