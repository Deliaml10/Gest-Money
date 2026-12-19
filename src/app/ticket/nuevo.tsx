import { useMemo, useState } from 'react';
import {
  ActivityIndicator,
  Image,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { SelectorApartado } from '../../components/SelectorApartado';
import { ID_COMPRA, useDatos, useTema } from '../../store/DataContext';
import { formatEuros, parseImporte } from '../../utils/format';
import { analizarTicket, combinarLecturas } from '../../utils/analizarTicket';
import { borrarFoto, elegirFoto, Fuente } from '../../utils/fotos';
import { volver } from '../../utils/navegacion';
import { leerTextos, OCR_DISPONIBLE } from '../../utils/ocr';

const aTexto = (n: number) => n.toFixed(2).replace('.', ',');
import { sombra, suave, Tema } from '../../utils/tema';

type Linea = { clave: number; nombre: string; precio: string };

export default function NuevoTicket() {
  const tema = useTema();
  const styles = useMemo(() => crearEstilos(tema), [tema]);
  const { categorias, gastos, addGasto } = useDatos();
  const compra = categorias.find((c) => c.id === ID_COMPRA);
  const color = compra?.color ?? tema.primario;

  const [foto, setFoto] = useState<string | undefined>();
  const [cargandoFoto, setCargandoFoto] = useState(false);
  const [supermercado, setSupermercado] = useState('');
  const [subcategoriaId, setSubcategoriaId] = useState<string | undefined>();
  const [lineas, setLineas] = useState<Linea[]>([{ clave: 1, nombre: '', precio: '' }]);
  const [totalEscrito, setTotalEscrito] = useState('');
  const [error, setError] = useState('');
  // Lectura automática
  const [original, setOriginal] = useState<string | undefined>();
  const [progreso, setProgreso] = useState<number | null>(null);
  const [resultadoLectura, setResultadoLectura] = useState('');
  const [textoLeido, setTextoLeido] = useState('');
  const [verTexto, setVerTexto] = useState(false);

  // Supermercados usados antes, del más reciente al más antiguo, sin repetir
  const anteriores = useMemo(() => {
    const vistos = new Map<string, string>();
    for (const g of gastos) {
      const s = g.ticket?.supermercado.trim();
      if (s && !vistos.has(s.toLowerCase())) vistos.set(s.toLowerCase(), s);
    }
    return [...vistos.values()].slice(0, 8);
  }, [gastos]);

  const sumaProductos = lineas.reduce((acc, l) => {
    const p = parseImporte(l.precio);
    return isNaN(p) ? acc : acc + p;
  }, 0);
  const totalManual = parseImporte(totalEscrito);
  const total = totalEscrito.trim() && !isNaN(totalManual) ? totalManual : sumaProductos;
  const noCuadra = totalEscrito.trim() !== '' && sumaProductos > 0 && Math.abs(totalManual - sumaProductos) > 0.009;

  const cambiarLinea = (clave: number, campo: 'nombre' | 'precio', valor: string) => {
    setLineas((ls) => ls.map((l) => (l.clave === clave ? { ...l, [campo]: valor } : l)));
    setError('');
  };
  const anadirLinea = () =>
    setLineas((ls) => [...ls, { clave: Math.max(0, ...ls.map((l) => l.clave)) + 1, nombre: '', precio: '' }]);
  const quitarLinea = (clave: number) =>
    setLineas((ls) => (ls.length > 1 ? ls.filter((l) => l.clave !== clave) : [{ clave: 1, nombre: '', precio: '' }]));

  const pedirFoto = async (fuente: Fuente) => {
    setCargandoFoto(true);
    try {
      const nueva = await elegirFoto(fuente);
      if (nueva) {
        borrarFoto(foto);
        setFoto(nueva.foto);
        setOriginal(nueva.original);
        setCargandoFoto(false);
        if (OCR_DISPONIBLE) await leer(nueva.original);
      }
    } catch {
      setError('No se ha podido cargar la foto');
    } finally {
      setCargandoFoto(false);
    }
  };

  /** Lee el ticket de la foto y rellena el formulario con lo que encuentre. */
  const leer = async (imagen: string) => {
    setProgreso(0);
    setResultadoLectura('');
    setError('');
    try {
      const textos = await leerTextos(imagen, setProgreso);
      setTextoLeido(textos.map((t, i) => `--- Lectura ${i + 1} ---\n${t.trim()}`).join('\n\n'));
      const r = combinarLecturas(textos.map(analizarTicket));
      if (r.supermercado) setSupermercado(r.supermercado);
      if (r.productos.length > 0) {
        setLineas(
          r.productos.map((p, i) => ({
            clave: i + 1,
            nombre: p.nombre,
            precio: p.precio === null ? '' : aTexto(p.precio),
          })),
        );
      }
      if (r.total !== undefined) setTotalEscrito(aTexto(r.total));

      const sinPrecio = r.productos.filter((p) => p.precio === null).length;
      const suma = r.productos.reduce((acc, p) => acc + (p.precio ?? 0), 0);
      const cuadra = r.total !== undefined && Math.abs(suma - r.total) < 0.005;
      let mensaje: string;
      if (r.productos.length === 0) {
        mensaje = 'No he podido leer productos en la foto. Prueba con una foto más nítida, recta y con buena luz, o escríbelos a mano.';
      } else if (cuadra && sinPrecio === 0) {
        mensaje = `✅ He leído ${r.productos.length} productos y suman exactamente el total del ticket. Revisa los nombres antes de guardar.`;
      } else {
        mensaje = `✨ He leído ${r.productos.length} productos${r.total !== undefined ? ' y el total' : ''}.`;
        if (sinPrecio > 0) mensaje += ` ${sinPrecio} sin precio: complétalos.`;
        if (r.total !== undefined && !cuadra) mensaje += ' La suma no coincide con el total: revisa los precios.';
        if (!r.supermercado) mensaje += ' No he reconocido el supermercado.';
      }
      if (r.productos.length > 0 && cuadra && sinPrecio === 0 && !r.supermercado) {
        mensaje += ' No he reconocido el supermercado: escríbelo tú.';
      }
      setResultadoLectura(mensaje);
    } catch (e) {
      setResultadoLectura(e instanceof Error ? e.message : 'No se ha podido leer el ticket.');
    } finally {
      setProgreso(null);
    }
  };

  const cancelar = () => {
    borrarFoto(foto);
    volver();
  };

  const guardar = () => {
    const nombreSuper = supermercado.trim();
    if (!nombreSuper) return setError('Escribe el supermercado');
    const productos = [];
    for (const l of lineas) {
      const nombre = l.nombre.trim();
      if (!nombre && !l.precio.trim()) continue; // línea vacía
      const precio = parseImporte(l.precio);
      if (!nombre) return setError('Hay un precio sin nombre de producto');
      if (isNaN(precio)) return setError(`Revisa el precio de «${nombre}» (ej. 2,35)`);
      productos.push({ nombre, precio });
    }
    if (totalEscrito.trim() && isNaN(totalManual)) return setError('Revisa el total (ej. 45,80)');
    if (!(total > 0)) return setError('Añade productos con precio o escribe el total');

    addGasto({
      categoriaId: ID_COMPRA,
      subcategoriaId,
      importe: Math.round(total * 100) / 100,
      descripcion: nombreSuper,
      ticket: { supermercado: nombreSuper, productos, foto },
    });
    volver();
  };

  return (
    <KeyboardAvoidingView
      style={styles.pantalla}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
    >
      <ScrollView style={{ width: '100%' }} contentContainerStyle={styles.contenido} keyboardShouldPersistTaps="handled">
        {/* Foto */}
        <Text style={styles.etiqueta}>📸 Foto del ticket</Text>
        {foto ? (
          <View style={styles.tarjeta}>
            <Image source={{ uri: foto }} style={styles.foto} resizeMode="contain" />
            <View style={styles.fila}>
              <Pressable style={styles.botonSecundario} onPress={() => pedirFoto('camara')}>
                <Text style={styles.textoSecundario}>Repetir foto</Text>
              </Pressable>
              <Pressable
                style={styles.botonSecundario}
                onPress={() => {
                  borrarFoto(foto);
                  setFoto(undefined);
                }}
              >
                <Text style={[styles.textoSecundario, { color: tema.negativo }]}>Quitar</Text>
              </Pressable>
            </View>
          </View>
        ) : (
          <View style={styles.fila}>
            <Pressable style={[styles.botonFoto, { backgroundColor: color }]} onPress={() => pedirFoto('camara')}>
              <Text style={styles.iconoFoto}>📷</Text>
              <Text style={styles.textoFoto}>Hacer foto</Text>
            </Pressable>
            <Pressable style={[styles.botonFoto, { backgroundColor: suave(color, 0.2) }]} onPress={() => pedirFoto('galeria')}>
              <Text style={styles.iconoFoto}>🖼️</Text>
              <Text style={[styles.textoFoto, { color: tema.texto }]}>Galería</Text>
            </Pressable>
          </View>
        )}
        {cargandoFoto && <ActivityIndicator color={color} style={{ marginTop: 10 }} />}

        {/* Lectura automática del ticket */}
        {progreso !== null && (
          <View style={[styles.tarjeta, styles.lectura]}>
            <Text style={styles.textoLectura}>🔍 Leyendo el ticket… {Math.round(progreso * 100)}%</Text>
            <View style={[styles.barra, { backgroundColor: suave(color, 0.2) }]}>
              <View style={[styles.barraRelleno, { width: `${progreso * 100}%`, backgroundColor: color }]} />
            </View>
          </View>
        )}
        {progreso === null && resultadoLectura !== '' && (
          <View style={[styles.tarjeta, styles.lectura]}>
            <Text style={styles.textoLectura}>{resultadoLectura}</Text>
            {textoLeido !== '' && (
              <Pressable onPress={() => setVerTexto((v) => !v)}>
                <Text style={[styles.enlace, { color }]}>{verTexto ? 'Ocultar texto leído' : 'Ver texto leído'}</Text>
              </Pressable>
            )}
            {verTexto && <Text style={styles.textoCrudo}>{textoLeido}</Text>}
          </View>
        )}
        {OCR_DISPONIBLE && foto && original && progreso === null && (
          <Pressable style={styles.botonLeer} onPress={() => leer(original)}>
            <Text style={[styles.enlace, { color }]}>🔍 {resultadoLectura ? 'Volver a leer el ticket' : 'Leer el ticket'}</Text>
          </Pressable>
        )}

        {/* Supermercado */}
        <Text style={styles.etiqueta}>🏪 Supermercado</Text>
        <TextInput
          style={styles.input}
          value={supermercado}
          onChangeText={(t) => {
            setSupermercado(t);
            setError('');
          }}
          placeholder="Ej. Mercadona"
          placeholderTextColor={tema.textoSuave}
        />
        {anteriores.length > 0 && (
          <View style={[styles.chips, { marginTop: 10 }]}>
            {anteriores.map((s) => (
              <Pressable
                key={s}
                onPress={() => setSupermercado(s)}
                style={[styles.chip, { backgroundColor: supermercado === s ? color : suave(color, 0.15) }]}
              >
                <Text style={[styles.chipTexto, supermercado === s && { color: '#fff' }]}>{s}</Text>
              </Pressable>
            ))}
          </View>
        )}

        {/* Apartado */}
        {compra && (
          <>
            <Text style={styles.etiqueta}>Apartado (opcional)</Text>
            <SelectorApartado categoriaId={compra.id} valor={subcategoriaId} onCambiar={setSubcategoriaId} />
          </>
        )}

        {/* Productos */}
        <Text style={styles.etiqueta}>🧾 Productos</Text>
        <View style={styles.tarjeta}>
          {lineas.map((l) => (
            <View key={l.clave} style={styles.linea}>
              <TextInput
                style={[styles.inputLinea, { flex: 1 }]}
                value={l.nombre}
                onChangeText={(t) => cambiarLinea(l.clave, 'nombre', t)}
                placeholder="Producto"
                placeholderTextColor={tema.textoSuave}
              />
              <TextInput
                style={[styles.inputLinea, styles.inputPrecio]}
                value={l.precio}
                onChangeText={(t) => cambiarLinea(l.clave, 'precio', t)}
                placeholder="0,00"
                placeholderTextColor={tema.textoSuave}
                keyboardType="decimal-pad"
              />
              <Pressable onPress={() => quitarLinea(l.clave)} hitSlop={8} accessibilityLabel="Quitar producto">
                <Text style={styles.quitar}>✕</Text>
              </Pressable>
            </View>
          ))}
          <Pressable style={styles.anadir} onPress={anadirLinea}>
            <Text style={[styles.anadirTexto, { color }]}>+ Añadir producto</Text>
          </Pressable>
          <View style={styles.filaSuma}>
            <Text style={styles.textoSuave}>Suma de productos</Text>
            <Text style={styles.textoSuma}>{formatEuros(sumaProductos)}</Text>
          </View>
        </View>

        {/* Total */}
        <Text style={styles.etiqueta}>💶 Total del ticket</Text>
        <TextInput
          style={styles.input}
          value={totalEscrito}
          onChangeText={(t) => {
            setTotalEscrito(t);
            setError('');
          }}
          placeholder={sumaProductos > 0 ? `${formatEuros(sumaProductos)} (suma de productos)` : 'Ej. 45,80'}
          placeholderTextColor={tema.textoSuave}
          keyboardType="decimal-pad"
        />
        {noCuadra && (
          <Text style={styles.aviso}>
            ⚠️ El total no coincide con la suma de productos ({formatEuros(sumaProductos)}). Se guardará el total que has escrito.
          </Text>
        )}

        {error ? <Text style={styles.error}>{error}</Text> : null}

        <Pressable style={[styles.boton, { backgroundColor: color }]} onPress={guardar}>
          <Text style={styles.botonTexto}>Guardar ticket · {formatEuros(total)}</Text>
        </Pressable>
        <Pressable style={styles.cancelar} onPress={cancelar}>
          <Text style={styles.textoSuave}>Cancelar</Text>
        </Pressable>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

function crearEstilos(tema: Tema) {
  return StyleSheet.create({
    pantalla: { flex: 1, width: '100%', alignSelf: 'stretch', backgroundColor: tema.fondo },
    contenido: { padding: 20, paddingBottom: 40 },
    etiqueta: { fontSize: 15, color: tema.texto, fontWeight: '700', marginBottom: 10, marginTop: 22 },
    tarjeta: { backgroundColor: tema.tarjeta, borderRadius: 20, padding: 14, ...sombra },
    fila: { flexDirection: 'row', gap: 10 },
    foto: { width: '100%', height: 260, borderRadius: 14, backgroundColor: tema.fondo, marginBottom: 12 },
    botonFoto: { flex: 1, borderRadius: 20, paddingVertical: 22, alignItems: 'center', ...sombra },
    iconoFoto: { fontSize: 30 },
    textoFoto: { color: '#fff', fontSize: 15, fontWeight: '800', marginTop: 6 },
    botonSecundario: { flex: 1, borderRadius: 14, padding: 12, alignItems: 'center', backgroundColor: tema.fondo },
    textoSecundario: { fontWeight: '700', color: tema.texto },
    input: {
      backgroundColor: tema.tarjeta,
      borderRadius: 16,
      padding: 16,
      fontSize: 16,
      color: tema.texto,
      borderWidth: 1,
      borderColor: tema.borde,
    },
    chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
    chip: { borderRadius: 14, paddingHorizontal: 14, paddingVertical: 8 },
    chipBorde: {
      borderWidth: 2,
      borderRadius: 20,
      paddingHorizontal: 12,
      paddingVertical: 6,
      backgroundColor: tema.tarjeta,
    },
    chipTexto: { fontSize: 14, color: tema.texto, fontWeight: '600' },
    linea: { flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 8 },
    inputLinea: {
      minWidth: 0,
      backgroundColor: tema.fondo,
      borderRadius: 12,
      paddingHorizontal: 12,
      paddingVertical: 10,
      fontSize: 15,
      color: tema.texto,
    },
    inputPrecio: { width: 90, textAlign: 'right' },
    quitar: { fontSize: 16, color: tema.textoSuave, paddingHorizontal: 4 },
    anadir: { paddingVertical: 10, alignItems: 'center' },
    anadirTexto: { fontWeight: '800', fontSize: 15 },
    filaSuma: {
      flexDirection: 'row',
      justifyContent: 'space-between',
      borderTopWidth: 1,
      borderTopColor: tema.borde,
      paddingTop: 10,
    },
    textoSuave: { color: tema.textoSuave, fontSize: 14 },
    textoSuma: { color: tema.texto, fontSize: 16, fontWeight: '800' },
    aviso: { color: tema.textoSuave, fontSize: 13, marginTop: 8 },
    error: { color: tema.negativo, marginTop: 16, fontWeight: '600' },
    boton: { borderRadius: 18, padding: 18, alignItems: 'center', marginTop: 28, ...sombra },
    botonTexto: { color: '#fff', fontSize: 17, fontWeight: '800' },
    cancelar: { alignItems: 'center', padding: 14 },
    lectura: { marginTop: 12, gap: 8 },
    textoLectura: { color: tema.texto, fontSize: 14, fontWeight: '600', lineHeight: 20 },
    barra: { height: 8, borderRadius: 4, overflow: 'hidden' },
    barraRelleno: { height: '100%', borderRadius: 4 },
    enlace: { fontWeight: '700', fontSize: 14 },
    textoCrudo: {
      fontFamily: Platform.OS === 'web' ? 'monospace' : undefined,
      fontSize: 12,
      color: tema.textoSuave,
      backgroundColor: tema.fondo,
      borderRadius: 10,
      padding: 10,
    },
    botonLeer: { alignItems: 'center', paddingTop: 12 },
  });
}
