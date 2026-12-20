import { router } from 'expo-router';
import { useMemo } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useDatos, useTema } from '../store/DataContext';
import { confirmar } from '../utils/confirmar';
import { formatEuros, formatFecha, nombreMesClave } from '../utils/format';
import { sombra, suave, Tema } from '../utils/tema';

/** Sección fija Ahorros: el único sitio donde se ve el total de todos los meses. */
export default function Ahorros() {
  const tema = useTema();
  const styles = useMemo(() => crearEstilos(tema), [tema]);
  const { resumenAhorros, ahorros, deleteMovimientoAhorro, mesActual } = useDatos();
  const verde = tema.positivo;

  const meses = [...resumenAhorros.meses].reverse(); // del más reciente al más antiguo
  const actual = resumenAhorros.meses.find((m) => m.mes === mesActual);
  const movimientos = [...ahorros].sort((a, b) => b.fecha.localeCompare(a.fecha));

  return (
    <ScrollView style={styles.pantalla} contentContainerStyle={styles.contenido}>
      {/* Total de todos los meses */}
      <View style={[styles.total, { backgroundColor: verde }]}>
        <View style={styles.burbuja} />
        <Text style={styles.etiquetaClara}>🐷 Total ahorrado</Text>
        <Text style={styles.cifraTotal}>{formatEuros(resumenAhorros.total)}</Text>
        <Text style={styles.etiquetaClara}>
          Desde {nombreMesClave(resumenAhorros.meses[0]?.mes ?? mesActual)}
        </Text>
        <View style={styles.pastilla}>
          <Text style={styles.textoPastilla}>
            Este mes: {formatEuros(actual?.total ?? 0)} · solo cuenta lo que apartas tú
          </Text>
        </View>
      </View>

      <View style={styles.botones}>
        <Pressable
          style={[styles.boton, { backgroundColor: verde }]}
          onPress={() => router.push({ pathname: '/ahorro-movimiento', params: { tipo: 'aporte' } })}
        >
          <Text style={styles.textoBoton}>+ Aportar</Text>
        </Pressable>
        <Pressable
          style={[styles.boton, { backgroundColor: tema.tarjeta, borderWidth: 2, borderColor: verde }]}
          onPress={() => router.push({ pathname: '/ahorro-movimiento', params: { tipo: 'retirada' } })}
        >
          <Text style={[styles.textoBoton, { color: verde }]}>− Retirar</Text>
        </Pressable>
      </View>

      {/* Mes a mes */}
      <Text style={styles.titulo}>Mes a mes</Text>
      <View style={styles.tarjeta}>
        {meses.map((m) => (
          <View key={m.mes} style={styles.filaMes}>
            <View style={{ flex: 1 }}>
              <Text style={styles.nombreMes}>{nombreMesClave(m.mes)}</Text>
              <Text style={styles.detalle}>
                {m.aportes === 0 && m.retiradas === 0
                  ? 'Sin aportes'
                  : [
                      m.aportes > 0 && `Aportado ${formatEuros(m.aportes)}`,
                      m.retiradas > 0 && `Retirado ${formatEuros(m.retiradas)}`,
                    ]
                      .filter(Boolean)
                      .join(' · ')}
              </Text>
            </View>
            <Text style={[styles.importeMes, { color: m.total >= 0 ? verde : tema.negativo }]}>
              {m.total >= 0 ? '+' : ''}
              {formatEuros(m.total)}
            </Text>
          </View>
        ))}
        <Text style={styles.pista}>
          Los ahorros solo cambian cuando aportas o retiras dinero con los botones de arriba.
        </Text>
      </View>

      {/* Aportes y retiradas */}
      <Text style={styles.titulo}>Aportes y retiradas</Text>
      {movimientos.map((a) => (
        <Pressable
          key={a.id}
          style={styles.movimiento}
          onPress={() => router.push({ pathname: '/ahorro-movimiento', params: { id: a.id } })}
          onLongPress={() =>
            confirmar('Eliminar movimiento', '¿Eliminar este movimiento de ahorros?', () => deleteMovimientoAhorro(a.id))
          }
        >
          <View style={[styles.icono, { backgroundColor: suave(a.importe >= 0 ? verde : tema.negativo, 0.18) }]}>
            <Text>{a.importe >= 0 ? '🐷' : '💸'}</Text>
          </View>
          <View style={{ flex: 1 }}>
            <Text style={styles.nota}>{a.nota || (a.importe >= 0 ? 'Aporte' : 'Retirada')}</Text>
            <Text style={styles.detalle}>{formatFecha(a.fecha)}</Text>
          </View>
          <Text style={[styles.importeMov, { color: a.importe >= 0 ? verde : tema.negativo }]}>
            {a.importe >= 0 ? '+' : ''}
            {formatEuros(a.importe)}
          </Text>
        </Pressable>
      ))}
      {movimientos.length === 0 ? (
        <Text style={styles.pista}>Aún no has hecho aportes. Usa «+ Aportar» cuando apartes dinero.</Text>
      ) : (
        <Text style={styles.pista}>Toca un movimiento para editarlo · mantén pulsado para eliminarlo.</Text>
      )}
    </ScrollView>
  );
}

function crearEstilos(tema: Tema) {
  return StyleSheet.create({
    pantalla: { flex: 1, width: '100%', backgroundColor: tema.fondo },
    contenido: { padding: 20, paddingBottom: 40 },
    total: { borderRadius: 28, padding: 22, overflow: 'hidden', ...sombra },
    burbuja: {
      position: 'absolute',
      width: 170,
      height: 170,
      borderRadius: 85,
      backgroundColor: '#ffffff',
      opacity: 0.15,
      top: -60,
      right: -40,
    },
    etiquetaClara: { color: '#fff', opacity: 0.92, fontSize: 14, fontWeight: '600' },
    cifraTotal: { color: '#fff', fontSize: 42, fontWeight: '800', marginVertical: 4 },
    pastilla: { backgroundColor: 'rgba(255,255,255,0.2)', borderRadius: 14, padding: 10, marginTop: 14 },
    textoPastilla: { color: '#fff', fontSize: 13, fontWeight: '600' },
    botones: { flexDirection: 'row', gap: 10, marginTop: 16, marginBottom: 8 },
    boton: { flex: 1, borderRadius: 16, padding: 15, alignItems: 'center', ...sombra },
    textoBoton: { color: '#fff', fontSize: 16, fontWeight: '800' },
    titulo: { fontSize: 19, fontWeight: '800', color: tema.texto, marginTop: 20, marginBottom: 12 },
    tarjeta: { backgroundColor: tema.tarjeta, borderRadius: 22, padding: 16, ...sombra },
    filaMes: {
      flexDirection: 'row',
      alignItems: 'center',
      paddingVertical: 10,
      borderBottomWidth: 1,
      borderBottomColor: tema.borde,
      gap: 10,
    },
    nombreMes: { fontSize: 16, fontWeight: '700', color: tema.texto, textTransform: 'capitalize' },
    detalle: { fontSize: 12, color: tema.textoSuave, marginTop: 2 },
    importeMes: { fontSize: 16, fontWeight: '800' },
    pista: { textAlign: 'center', color: tema.textoSuave, fontSize: 12, marginTop: 10 },
    movimiento: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 12,
      backgroundColor: tema.tarjeta,
      borderRadius: 18,
      padding: 14,
      marginBottom: 10,
    },
    icono: { width: 40, height: 40, borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
    nota: { fontSize: 15, fontWeight: '600', color: tema.texto },
    importeMov: { fontSize: 16, fontWeight: '800' },
  });
}
