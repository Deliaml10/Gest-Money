export type Tema = {
  id: TemaId;
  nombre: string;
  fondo: string;
  tarjeta: string;
  texto: string;
  textoSuave: string;
  primario: string;
  primarioOscuro: string;
  /** Texto claro sobre el color primario */
  sobrePrimario: string;
  /** Colores de las burbujas decorativas de la tarjeta de inicio */
  burbuja1: string;
  burbuja2: string;
  positivo: string;
  negativo: string;
  borde: string;
  /** Fondo exterior en la vista previa del ordenador */
  fondoWeb: string;
};

export type TemaId = 'lavanda' | 'oceano' | 'atardecer' | 'bosque';

export const TEMAS: Record<TemaId, Tema> = {
  lavanda: {
    id: 'lavanda',
    nombre: '💜 Lavanda',
    fondo: '#f4f1ff',
    tarjeta: '#ffffff',
    texto: '#2b2350',
    textoSuave: '#7a7397',
    primario: '#7c5cff',
    primarioOscuro: '#5b3fd9',
    sobrePrimario: '#ece7ff',
    burbuja1: '#ff6b8b',
    burbuja2: '#ffa94d',
    positivo: '#20c997',
    negativo: '#ff6b8b',
    borde: '#e6e1fa',
    fondoWeb: '#d9dde3',
  },
  oceano: {
    id: 'oceano',
    nombre: '🌊 Océano',
    fondo: '#eef7fc',
    tarjeta: '#ffffff',
    texto: '#16324a',
    textoSuave: '#64819a',
    primario: '#1c8fd6',
    primarioOscuro: '#126aa3',
    sobrePrimario: '#e1f2fd',
    burbuja1: '#20c997',
    burbuja2: '#74e0ff',
    positivo: '#20c997',
    negativo: '#f0607a',
    borde: '#d6e9f5',
    fondoWeb: '#d4e1ea',
  },
  atardecer: {
    id: 'atardecer',
    nombre: '🌅 Atardecer',
    fondo: '#fff4ef',
    tarjeta: '#ffffff',
    texto: '#4a2420',
    textoSuave: '#9a6f66',
    primario: '#f2664b',
    primarioOscuro: '#c94a33',
    sobrePrimario: '#ffe9e3',
    burbuja1: '#ffc145',
    burbuja2: '#e0457b',
    positivo: '#2bb57d',
    negativo: '#d63a52',
    borde: '#f8e0d7',
    fondoWeb: '#eadad3',
  },
  bosque: {
    id: 'bosque',
    nombre: '🌿 Bosque',
    fondo: '#f0f8f1',
    tarjeta: '#ffffff',
    texto: '#1f3a2a',
    textoSuave: '#6b8a76',
    primario: '#2f9e5b',
    primarioOscuro: '#22774a',
    sobrePrimario: '#e3f6e9',
    burbuja1: '#c3e85c',
    burbuja2: '#ffd43b',
    positivo: '#2f9e5b',
    negativo: '#e5534b',
    borde: '#d9eddf',
    fondoWeb: '#d5e2d8',
  },
};

export const TEMA_POR_DEFECTO: TemaId = 'lavanda';

/** Color con transparencia, para fondos suaves (color en formato #rrggbb). */
export function suave(color: string, opacidad = 0.15): string {
  const alfa = Math.round(opacidad * 255).toString(16).padStart(2, '0');
  return `${color}${alfa}`;
}

export const sombra = {
  shadowColor: '#000000',
  shadowOpacity: 0.08,
  shadowRadius: 12,
  shadowOffset: { width: 0, height: 4 },
  elevation: 3,
} as const;
