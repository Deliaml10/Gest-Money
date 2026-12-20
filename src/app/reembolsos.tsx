import { router } from 'expo-router';
import { useMemo } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SelectorMes } from '../components/SelectorMes';
import { useDatos, useTema } from '../store/DataContext';
import { confirmar } from '../utils/confirmar';
import { formatEuros, formatFecha, nombreMesClave } from '../utils/format';
import { sombra, suave, Tema } from '../utils/tema';

/** Reembolsos recibidos en el mes: dinero que te han devuelto y que suma a lo disponible. */
export default function Reembolsos() {
  const tema = useTema();
  const styles = useMemo(() => crearEstilos(tema), [tema]);
  const { reembolsosMes, totalReembolsosMes, gastos, categorias, deleteReembolso, mesVisto } = useDatos();

  return (
    <ScrollView style={styles.pantalla} contentContainerStyle={styles.contenido}>
      <SelectorMes />

      <View style={styles.resumen}>
        <Text style={styles.resumenEtiqueta}>Te han devuelto en {nombreMesClave(mesVisto)}</Text>
        <Text style={styles.resumenImporte}>+{formatEuros(totalReembolsosMes)}</Text>
        <Text style={styles.resumenNota}>Se suma a lo que te queda disponible. No cambia lo gastado en las secciones.</Text>
      </View>

      <Pressable style={styles.boton} onPress={() => router.push('/reembolso')}>
        <Text style={styles.textoBoton}>↩️ Añadir reembolso</Text>
      </Pressable>

      {reembolsosMes.length === 0 ? (
        <Text style={styles.vacio}>Este mes no hay reembolsos.</Text>
      ) : (
        <View style={styles.lista}>
          {reembolsosMes.map((r, i) => {
            const gasto = gastos.find((g) => g.id === r.gastoId);
            const categoria = gasto && categorias.find((c) => c.id === gasto.categoriaId);
            return (
              <Pressable
                key={r.id}
                style={[styles.fila, i > 0 && styles.separador]}
                onPress={() => router.push({ pathname: '/reembolso', params: { id: r.id } })}
                onLongPress={() =>
                  confirmar('Eliminar reembolso', '¿Eliminar este reembolso?', () => deleteReembolso(r.id))
                }
              >
                <View style={[styles.circulo, { backgroundColor: suave(tema.positivo, 0.16) }]}>
                  <Text style={styles.emoji}>{categoria?.emoji ?? '↩️'}</Text>
                </View>
                <View style={{ flex: 1, minWidth: 0 }}>
                  <Text style={styles.nota} numberOfLines={2}>
                    {r.nota || 'Reembolso'}
                  </Text>
                  <Text style={styles.detalle} numberOfLines={1}>
                    {formatFecha(r.fecha)}
                    {gasto ? ` · de «${gasto.descripcion || gasto.ticket?.supermercado || categoria?.nombre}» (${formatEuros(gasto.importe)})` : ''}
                  </Text>
                </View>
                <Text style={styles.importe}>+{formatEuros(r.importe)}</Text>
              </Pressable>
            );
          })}
        </View>
      )}
      <Text style={styles.pista}>Toca un reembolso para editarlo · mantén pulsado para eliminarlo.</Text>
    </ScrollView>
  );
}

function crearEstilos(tema: Tema) {
  return StyleSheet.create({
    pantalla: { flex: 1, width: '100%', alignSelf: 'stretch', backgroundColor: tema.fondo },
    contenido: { padding: 20, paddingBottom: 40 },
    resumen: { backgroundColor: tema.positivo, borderRadius: 24, padding: 20, marginTop: 16 },
    resumenEtiqueta: { color: 'rgba(255,255,255,0.9)', fontSize: 14, fontWeight: '600' },
    resumenImporte: { color: '#fff', fontSize: 34, fontWeight: '800', marginTop: 4 },
    resumenNota: { color: 'rgba(255,255,255,0.85)', fontSize: 12, marginTop: 6 },
    boton: {
      backgroundColor: suave(tema.positivo, 0.15),
      borderRadius: 16,
      padding: 14,
      alignItems: 'center',
      marginTop: 14,
      marginBottom: 18,
    },
    textoBoton: { color: tema.positivo, fontWeight: '800', fontSize: 15 },
    vacio: { color: tema.textoSuave, textAlign: 'center', marginTop: 10 },
    lista: { backgroundColor: tema.tarjeta, borderRadius: 20, paddingHorizontal: 14, ...sombra },
    fila: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 14 },
    separador: { borderTopWidth: 1, borderTopColor: tema.borde },
    circulo: { width: 42, height: 42, borderRadius: 14, alignItems: 'center', justifyContent: 'center' },
    emoji: { fontSize: 20 },
    nota: { fontSize: 15, fontWeight: '700', color: tema.texto },
    detalle: { fontSize: 12, color: tema.textoSuave, marginTop: 2 },
    importe: { fontSize: 15, fontWeight: '800', color: tema.positivo },
    pista: { fontSize: 12, color: tema.textoSuave, textAlign: 'center', marginTop: 14 },
  });
}
