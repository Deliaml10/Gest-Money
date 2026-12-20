import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { Platform, View } from 'react-native';
import { AvisoPresupuesto } from '../components/AvisoPresupuesto';
import { DataProvider, useTema } from '../store/DataContext';

// En la vista previa web el modal se dibuja desplazado; allí se usa una pantalla normal.
const presentacionModal = Platform.OS === 'web' ? 'card' : 'modal';

function Navegacion() {
  const tema = useTema();
  return (
    <>
      <StatusBar style="dark" />
      <Stack
        screenOptions={{
          headerStyle: { backgroundColor: tema.fondo },
          headerShadowVisible: false,
          headerTintColor: tema.texto,
          headerTitleStyle: { fontWeight: '800' },
          contentStyle: { backgroundColor: tema.fondo },
        }}
      >
        <Stack.Screen name="index" options={{ headerShown: false }} />
        <Stack.Screen name="nuevo-gasto" options={{ title: 'Nuevo gasto', presentation: presentacionModal }} />
        <Stack.Screen name="presupuesto" options={{ title: 'Presupuesto mensual', presentation: presentacionModal }} />
        <Stack.Screen name="nueva-seccion" options={{ title: 'Nueva sección', presentation: presentacionModal }} />
        <Stack.Screen name="ticket/nuevo" options={{ title: 'Nuevo ticket', presentation: presentacionModal }} />
        <Stack.Screen name="ticket/[id]" options={{ title: 'Ticket' }} />
        <Stack.Screen name="+not-found" options={{ headerShown: false }} />
        <Stack.Screen name="ahorros" options={{ title: '🐷 Ahorros' }} />
        <Stack.Screen name="ahorro-movimiento" options={{ title: 'Ahorros', presentation: presentacionModal }} />
        <Stack.Screen name="reembolso" options={{ title: 'Reembolso', presentation: presentacionModal }} />
        <Stack.Screen name="reembolsos" options={{ title: '↩️ Reembolsos' }} />
        <Stack.Screen name="recetas/index" options={{ title: 'Comidas recomendadas' }} />
        <Stack.Screen name="recetas/[id]" options={{ title: 'Receta' }} />
        <Stack.Screen name="ajustes" options={{ title: 'Ajustes' }} />
        <Stack.Screen name="categoria/[id]" options={{ title: 'Sección' }} />
      </Stack>
      <AvisoPresupuesto />
    </>
  );
}

/** En la vista previa del ordenador, la app se muestra con tamaño de móvil. */
function MarcoWeb({ children }: { children: React.ReactNode }) {
  const tema = useTema();
  if (Platform.OS !== 'web') return <>{children}</>;
  return (
    <View style={{ flex: 1, backgroundColor: tema.fondoWeb, alignItems: 'center', justifyContent: 'center' }}>
      <View
        style={{
          width: '100%',
          maxWidth: 400,
          height: '100%',
          maxHeight: 860,
          backgroundColor: tema.fondo,
          overflow: 'hidden',
          borderRadius: 24,
        }}
      >
        {children}
      </View>
    </View>
  );
}

export default function Layout() {
  return (
    <DataProvider>
      <MarcoWeb>
        <Navegacion />
      </MarcoWeb>
    </DataProvider>
  );
}
