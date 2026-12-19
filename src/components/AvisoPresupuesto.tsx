import { useEffect, useMemo, useState } from 'react';
import { Modal, Pressable, StyleSheet, Text, View } from 'react-native';
import { useDatos, useTema } from '../store/DataContext';
import { formatEuros } from '../utils/format';
import { notificar } from '../utils/notificaciones';
import { sombra, Tema } from '../utils/tema';

/**
 * Vigila lo que queda del presupuesto del mes actual. La primera vez en el mes que baja
 * del límite (por defecto 100 €) muestra un aviso en la app y una notificación en el móvil.
 * Si vuelve a subir del límite (p. ej. al subir el presupuesto), podrá avisar de nuevo.
 */
export function AvisoPresupuesto() {
  const tema = useTema();
  const styles = useMemo(() => crearEstilos(tema), [tema]);
  const { cargado, avisos, setAvisos, presupuestoActual, disponibleActual, mesActual } = useDatos();
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    if (!cargado || !avisos.activo || presupuestoActual <= 0) return;
    const pocoDinero = disponibleActual < avisos.umbral;
    if (pocoDinero && avisos.avisadoMes !== mesActual) {
      setAvisos({ avisadoMes: mesActual });
      setVisible(true);
      const titulo = disponibleActual < 0 ? '😬 Te has pasado del presupuesto' : '⚠️ Queda poco presupuesto';
      const cuerpo =
        disponibleActual < 0
          ? `Llevas ${formatEuros(-disponibleActual)} por encima del presupuesto de este mes.`
          : `Te quedan ${formatEuros(disponibleActual)} para lo que queda de mes.`;
      notificar(titulo, cuerpo);
    } else if (!pocoDinero && avisos.avisadoMes === mesActual) {
      setAvisos({ avisadoMes: undefined });
    }
  }, [cargado, avisos, presupuestoActual, disponibleActual, mesActual, setAvisos]);

  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={() => setVisible(false)}>
      <View style={styles.fondo}>
        <View style={styles.tarjeta}>
          <Text style={styles.icono}>{disponibleActual < 0 ? '😬' : '⚠️'}</Text>
          <Text style={styles.titulo}>
            {disponibleActual < 0 ? 'Te has pasado del presupuesto' : 'Queda poco presupuesto'}
          </Text>
          <Text style={styles.texto}>
            {disponibleActual < 0
              ? `Llevas ${formatEuros(-disponibleActual)} por encima del presupuesto de este mes.`
              : `Te quedan ${formatEuros(disponibleActual)} para lo que queda de mes (menos de ${formatEuros(avisos.umbral)}).`}
          </Text>
          <Pressable style={[styles.boton, { backgroundColor: tema.primario }]} onPress={() => setVisible(false)}>
            <Text style={styles.textoBoton}>Entendido</Text>
          </Pressable>
        </View>
      </View>
    </Modal>
  );
}

function crearEstilos(tema: Tema) {
  return StyleSheet.create({
    fondo: {
      flex: 1,
      backgroundColor: 'rgba(20,15,40,0.45)',
      alignItems: 'center',
      justifyContent: 'center',
      padding: 24,
    },
    tarjeta: {
      width: '100%',
      maxWidth: 360,
      backgroundColor: tema.tarjeta,
      borderRadius: 26,
      padding: 24,
      alignItems: 'center',
      ...sombra,
    },
    icono: { fontSize: 44 },
    titulo: { fontSize: 20, fontWeight: '800', color: tema.texto, marginTop: 8, textAlign: 'center' },
    texto: { fontSize: 15, color: tema.textoSuave, marginTop: 8, textAlign: 'center', lineHeight: 21 },
    boton: { borderRadius: 16, paddingVertical: 14, paddingHorizontal: 30, marginTop: 20 },
    textoBoton: { color: '#fff', fontWeight: '800', fontSize: 16 },
  });
}
