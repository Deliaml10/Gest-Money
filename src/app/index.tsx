import { useMemo } from 'react';
import { router } from 'expo-router';
import { ActivityIndicator, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Cruz } from '../components/Cruz';
import { SelectorMes } from '../components/SelectorMes';
import { useDatos, useTema } from '../store/DataContext';
import { formatEuros } from '../utils/format';
import { sombra, suave, Tema } from '../utils/tema';

export default function Inicio() {
  const tema = useTema();
  const styles = useMemo(() => crearEstilos(tema), [tema]);
  const {
    cargado, errorCarga, categorias, presupuestoMes: presupuesto, totalMes, disponible, totalPorCategoria,
    mesVisto, mesActual, resumenAhorros, avisos, reembolsosMes, totalReembolsosMes,
  } = useDatos();

  if (!cargado) {
    return (
      <View style={styles.centro}>
        {errorCarga ? (
          <Text style={styles.errorCarga}>{errorCarga}</Text>
        ) : (
          <ActivityIndicator color={tema.primario} />
        )}
      </View>
    );
  }

  const esMesActual = mesVisto === mesActual;
  const ahorroMes = resumenAhorros.meses.find((m) => m.mes === mesVisto);
  const porcentajeGastado = presupuesto > 0 ? Math.min((presupuesto - Math.max(disponible, 0)) / presupuesto, 1) : 0;
  const enNegativo = presupuesto > 0 && disponible < 0;
  const pocoPresupuesto =
    mesVisto === mesActual && avisos.activo && presupuesto > 0 && disponible >= 0 && disponible < avisos.umbral;

  return (
    <SafeAreaView style={styles.contenedor} edges={['top']}>
      <ScrollView contentContainerStyle={styles.contenido}>
        {/* Cabecera */}
        <View style={styles.cabecera}>
          <View style={{ flex: 1 }}>
            <Text style={styles.saludo}>¡Hola! 👋</Text>
            <Text style={styles.mes}>Así van tus cuentas</Text>
          </View>
          <Pressable
            style={[styles.botonCuadrado, styles.botonAjustes]}
            onPress={() => router.push('/ajustes')}
            accessibilityLabel="Ajustes"
          >
            <Text style={styles.iconoAjustes}>⚙️</Text>
          </Pressable>
          <Pressable
            style={[styles.botonCuadrado, styles.botonMas]}
            onPress={() => router.push('/nuevo-gasto')}
            accessibilityLabel="Añadir gasto"
          >
            {/* Cruz dibujada (no con texto) para que quede siempre en el centro exacto */}
            <View style={styles.mas}>
              <View style={styles.masHorizontal} />
              <View style={styles.masVertical} />
            </View>
          </Pressable>
        </View>

        <SelectorMes />

        {/* Resumen */}
        <Pressable style={styles.resumen} onPress={() => router.push('/presupuesto')}>
          <View style={styles.burbuja1} />
          <View style={styles.burbuja2} />
          <Text style={styles.etiquetaClara}>{esMesActual ? '💰 Te queda disponible' : '💰 Te sobró ese mes'}</Text>
          <Text style={styles.disponible}>{formatEuros(disponible)}</Text>
          {totalReembolsosMes > 0 && (
            <Text style={styles.lineaReembolsos}>Incluye +{formatEuros(totalReembolsosMes)} de reembolsos</Text>
          )}
          {enNegativo && <Text style={styles.aviso}>¡Te has pasado del presupuesto! 😬</Text>}
          {pocoPresupuesto && (
            <Text style={styles.aviso}>⚠️ Te quedan menos de {formatEuros(avisos.umbral)} este mes</Text>
          )}
          {presupuesto > 0 && (
            <View style={styles.barra}>
              <View
                style={[
                  styles.barraRelleno,
                  { width: `${porcentajeGastado * 100}%` },
                  enNegativo && { backgroundColor: '#ffd43b' },
                ]}
              />
            </View>
          )}
          <View style={styles.filaResumen}>
            <View style={styles.pastilla}>
              <Text style={styles.etiquetaClara}>Gastado</Text>
              <Text style={styles.cifraClara}>{formatEuros(totalMes)}</Text>
            </View>
            <View style={styles.pastilla}>
              <Text style={styles.etiquetaClara}>Presupuesto</Text>
              <Text style={styles.cifraClara}>
                {presupuesto > 0 ? formatEuros(presupuesto) : 'Tócame ✏️'}
              </Text>
            </View>
          </View>
        </Pressable>

        {/* Ahorros (sección fija): aquí solo lo del mes; el total está dentro */}
        <Pressable style={styles.ahorros} onPress={() => router.push('/ahorros')}>
          <View style={[styles.circuloEmoji, { backgroundColor: tema.positivo, marginBottom: 0 }]}>
            <Text style={styles.emoji}>🐷</Text>
          </View>
          <View style={{ flex: 1 }}>
            <Text style={styles.nombreSeccion}>Ahorros</Text>
            <Text style={styles.parteSeccion}>
              {esMesActual
                ? `Apartado este mes`
                : `Apartado ese mes`}
            </Text>
          </View>
          <Text style={[styles.importeAhorro, { color: tema.positivo }]}>
            {formatEuros(ahorroMes?.total ?? 0)}
          </Text>
        </Pressable>

        {/* Reembolsos: dinero que te devuelven (Bizum…). Solo suma a lo disponible. */}
        <Pressable
          style={styles.reembolsos}
          onPress={() => router.push(reembolsosMes.length ? '/reembolsos' : '/reembolso')}
        >
          <View style={[styles.circuloEmoji, { backgroundColor: suave(tema.positivo, 0.25), marginBottom: 0 }]}>
            <Text style={styles.emoji}>↩️</Text>
          </View>
          <View style={{ flex: 1 }}>
            <Text style={styles.nombreSeccion}>Reembolsos</Text>
            <Text style={styles.parteSeccion}>
              {reembolsosMes.length
                ? `${reembolsosMes.length} ${reembolsosMes.length === 1 ? 'reembolso' : 'reembolsos'} ${esMesActual ? 'este mes' : 'ese mes'}`
                : 'Toca para añadir un Bizum que te devuelvan'}
            </Text>
          </View>
          {reembolsosMes.length > 0 ? (
            <Text style={[styles.importeAhorro, { color: tema.positivo }]}>+{formatEuros(totalReembolsosMes)}</Text>
          ) : null}
          <Pressable
            style={styles.masReembolso}
            onPress={() => router.push('/reembolso')}
            hitSlop={6}
            accessibilityLabel="Añadir reembolso"
          >
            <Cruz tamano={14} grosor={3} />
          </Pressable>
        </Pressable>

        {/* Secciones */}
        <View style={styles.cabeceraSecciones}>
          <Text style={[styles.titulo, { marginBottom: 0 }]}>Tus secciones</Text>
          <Pressable
            style={styles.botonNueva}
            onPress={() => router.push('/nueva-seccion')}
            accessibilityLabel="Nueva sección"
          >
            <Text style={styles.textoNueva}>+ Nueva sección</Text>
          </Pressable>
        </View>
        {errorCarga ? <Text style={styles.avisoCarga}>{errorCarga}</Text> : null}
        <View style={styles.lista}>
          {categorias.map((c, i) => {
            const total = totalPorCategoria[c.id] ?? 0;
            const parte = totalMes > 0 ? total / totalMes : 0;
            return (
              <Pressable
                key={c.id}
                style={[styles.filaSeccion, i > 0 && styles.separador]}
                onPress={() => router.push({ pathname: '/categoria/[id]', params: { id: c.id } })}
              >
                <View style={[styles.circuloEmoji, { backgroundColor: c.color, marginBottom: 0 }]}>
                  <Text style={styles.emoji}>{c.emoji}</Text>
                </View>
                <View style={{ flex: 1, minWidth: 0 }}>
                  <View style={styles.filaNombre}>
                    <Text style={[styles.nombreSeccion, { flex: 1 }]} numberOfLines={1}>
                      {c.nombre}
                    </Text>
                    <Text style={[styles.importeSeccion, { color: c.color }]}>{formatEuros(total)}</Text>
                  </View>
                  <View style={[styles.barraSeccion, { backgroundColor: suave(c.color, 0.15) }]}>
                    <View style={[styles.barraSeccionRelleno, { width: `${parte * 100}%`, backgroundColor: c.color }]} />
                  </View>
                  <Text style={styles.parteSeccion}>
                    {Math.round(parte * 100)}% del mes · {c.subcategorias.length} apartados
                  </Text>
                </View>
              </Pressable>
            );
          })}
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

function crearEstilos(tema: Tema) {
  return StyleSheet.create({
  contenedor: { flex: 1, backgroundColor: tema.fondo },
  centro: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  contenido: { padding: 20, paddingBottom: 40 },
  cabecera: { flexDirection: 'row', alignItems: 'center', gap: 10, marginBottom: 20 },
  saludo: { fontSize: 26, fontWeight: '800', color: tema.texto },
  mes: { fontSize: 14, color: tema.textoSuave, marginTop: 2 },
  botonCuadrado: {
    width: 50,
    height: 50,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
    ...sombra,
  },
  botonAjustes: { backgroundColor: tema.tarjeta },
  iconoAjustes: { fontSize: 22 },
  botonMas: { backgroundColor: tema.primario },
  mas: { width: 20, height: 20 },
  masHorizontal: { position: 'absolute', left: 0, right: 0, top: 8, height: 4, borderRadius: 2, backgroundColor: '#fff' },
  masVertical: { position: 'absolute', top: 0, bottom: 0, left: 8, width: 4, borderRadius: 2, backgroundColor: '#fff' },
  resumen: {
    backgroundColor: tema.primario,
    borderRadius: 28,
    padding: 22,
    marginBottom: 28,
    overflow: 'hidden',
    ...sombra,
  },
  burbuja1: {
    position: 'absolute',
    width: 180,
    height: 180,
    borderRadius: 90,
    backgroundColor: tema.burbuja1,
    opacity: 0.35,
    top: -70,
    right: -50,
  },
  burbuja2: {
    position: 'absolute',
    width: 120,
    height: 120,
    borderRadius: 60,
    backgroundColor: tema.burbuja2,
    opacity: 0.3,
    bottom: -40,
    left: -30,
  },
  etiquetaClara: { color: tema.sobrePrimario, fontSize: 13, fontWeight: '500' },
  disponible: { color: '#fff', fontSize: 40, fontWeight: '800', marginVertical: 4 },
  aviso: { color: '#fff3bf', fontSize: 14, fontWeight: '600', marginBottom: 4 },
  cifraClara: { color: '#fff', fontSize: 17, fontWeight: '700', marginTop: 2 },
  filaResumen: { flexDirection: 'row', gap: 10, marginTop: 16 },
  pastilla: { flex: 1, backgroundColor: 'rgba(255,255,255,0.18)', borderRadius: 16, padding: 12 },
  barra: {
    height: 10,
    borderRadius: 5,
    backgroundColor: 'rgba(255,255,255,0.25)',
    marginTop: 10,
    overflow: 'hidden',
  },
  barraRelleno: { height: '100%', borderRadius: 5, backgroundColor: '#fff' },
  titulo: { fontSize: 20, fontWeight: '800', color: tema.texto, marginBottom: 12 },
  lista: { backgroundColor: tema.tarjeta, borderRadius: 22, paddingHorizontal: 14, ...sombra },
  filaSeccion: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 14 },
  separador: { borderTopWidth: 1, borderTopColor: tema.borde },
  filaNombre: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  barraSeccion: { height: 6, borderRadius: 3, overflow: 'hidden', marginTop: 8 },
  barraSeccionRelleno: { height: '100%', borderRadius: 3 },
  errorCarga: { color: tema.texto, textAlign: 'center', padding: 30, fontSize: 15, lineHeight: 21 },
  avisoCarga: { color: tema.negativo, fontSize: 13, marginBottom: 10, fontWeight: '600' },
  circuloEmoji: {
    width: 46,
    height: 46,
    borderRadius: 15,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 12,
  },
  emoji: { fontSize: 24 },
  nombreSeccion: { fontSize: 16, fontWeight: '700', color: tema.texto },
  importeSeccion: { fontSize: 17, fontWeight: '800' },
  parteSeccion: { fontSize: 12, color: tema.textoSuave, marginTop: 4 },
  cabeceraSecciones: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 12,
  },
  botonNueva: {
    backgroundColor: suave(tema.primario, 0.15),
    borderRadius: 14,
    paddingHorizontal: 12,
    paddingVertical: 8,
  },
  ahorros: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    backgroundColor: suave(tema.positivo, 0.14),
    borderRadius: 22,
    padding: 16,
    marginBottom: 24,
  },
  importeAhorro: { fontSize: 18, fontWeight: '800' },
  reembolsos: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    backgroundColor: tema.tarjeta,
    borderRadius: 22,
    padding: 16,
    marginTop: -12,
    marginBottom: 24,
    borderWidth: 1,
    borderColor: suave(tema.positivo, 0.35),
  },
  masReembolso: {
    width: 32,
    height: 32,
    borderRadius: 11,
    backgroundColor: tema.positivo,
    alignItems: 'center',
    justifyContent: 'center',
  },
  lineaReembolsos: { color: 'rgba(255,255,255,0.9)', fontSize: 13, fontWeight: '600', marginTop: 2 },
  textoNueva: { color: tema.primario, fontWeight: '800', fontSize: 14 },
});
}
