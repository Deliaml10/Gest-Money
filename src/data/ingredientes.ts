// Diccionario de ingredientes de las recetas.
// "claves": cómo suele aparecer el producto en los tickets (en MAYÚSCULAS, sin tildes; la Ñ va como N).
//   - Una clave puede tener varias palabras ("PAN RALLADO").
//   - Termina en * para aceptar cualquier final ("CHAMPI*" → CHAMPIÑON, CHAMPIÑONES).
//   - Sin *, también acepta el plural en S / ES.
// "excluye": si el producto contiene alguna de estas claves, no es este ingrediente.
// "basico": de despensa; no se cuenta como que falte para hacer una receta.

export type Ingrediente = {
  id: string;
  nombre: string;
  claves: string[];
  excluye?: string[];
  basico?: boolean;
};

export const INGREDIENTES: Ingrediente[] = [
  // --- Básicos de despensa ---
  { id: 'sal', nombre: 'Sal', claves: ['SAL'], basico: true },
  { id: 'aceite', nombre: 'Aceite de oliva', claves: ['ACEITE*', 'AOVE'], basico: true },
  { id: 'pimienta', nombre: 'Pimienta', claves: ['PIMIENTA*'], basico: true },
  { id: 'agua', nombre: 'Agua', claves: ['AGUA'], basico: true },
  { id: 'azucar', nombre: 'Azúcar', claves: ['AZUCAR*'], basico: true },
  { id: 'harina', nombre: 'Harina', claves: ['HARINA*'], basico: true },
  { id: 'vinagre', nombre: 'Vinagre', claves: ['VINAGRE*'], basico: true },
  { id: 'pimenton', nombre: 'Pimentón', claves: ['PIMENTON*'], basico: true },
  { id: 'oregano', nombre: 'Orégano', claves: ['OREGANO'], basico: true },
  { id: 'comino', nombre: 'Comino', claves: ['COMINO*'], basico: true },
  { id: 'laurel', nombre: 'Laurel', claves: ['LAUREL'], basico: true },
  { id: 'canela', nombre: 'Canela', claves: ['CANELA'], basico: true },
  { id: 'perejil', nombre: 'Perejil', claves: ['PEREJIL'], basico: true },
  { id: 'tomillo', nombre: 'Tomillo', claves: ['TOMILLO'], basico: true },
  { id: 'romero', nombre: 'Romero', claves: ['ROMERO'], basico: true },
  { id: 'curry', nombre: 'Curry', claves: ['CURRY'], basico: true },
  { id: 'nuez_moscada', nombre: 'Nuez moscada', claves: ['NUEZ MOSCADA'], basico: true },
  { id: 'guindilla', nombre: 'Guindilla', claves: ['GUINDILLA*', 'CAYENA'], basico: true },
  { id: 'maicena', nombre: 'Maicena', claves: ['MAICENA', 'HARINA DE MAIZ'], basico: true },
  { id: 'vainilla', nombre: 'Vainilla', claves: ['VAINILLA'], basico: true },

  // --- Verduras y hortalizas ---
  { id: 'patata', nombre: 'Patatas', claves: ['PATATA*'], excluye: ['FRITA*', 'CHIPS', 'SNACK'] },
  { id: 'cebolla', nombre: 'Cebolla', claves: ['CEBOLLA*'], excluye: ['FRITA'] },
  { id: 'ajo', nombre: 'Ajo', claves: ['AJO', 'AJOS'] },
  { id: 'tomate', nombre: 'Tomate', claves: ['TOMATE*'], excluye: ['FRITO', 'TRITURADO', 'CONCENTRADO', 'KETCHUP', 'SECO*', 'TAMIZADO'] },
  { id: 'tomate_frito', nombre: 'Tomate frito', claves: ['TOMATE FRITO', 'TOMATE TRITURADO', 'TOMATE TAMIZADO', 'TOMATE NATURAL TRITURADO'] },
  { id: 'pimiento', nombre: 'Pimiento', claves: ['PIMIENTO*'], excluye: ['PIQUILLO'] },
  { id: 'piquillo', nombre: 'Pimientos del piquillo', claves: ['PIQUILLO*'] },
  { id: 'calabacin', nombre: 'Calabacín', claves: ['CALABACIN*'] },
  { id: 'berenjena', nombre: 'Berenjena', claves: ['BERENJENA*'] },
  { id: 'zanahoria', nombre: 'Zanahoria', claves: ['ZANAHORIA*'] },
  { id: 'puerro', nombre: 'Puerro', claves: ['PUERRO*'] },
  { id: 'lechuga', nombre: 'Lechuga u hojas verdes', claves: ['LECHUGA*', 'ENSALADA', 'BROTE*', 'CANON*', 'RUCU*', 'RUCULA', 'ESCAROLA', 'MEZCLUM', 'COGOLLO*'] },
  { id: 'pepino', nombre: 'Pepino', claves: ['PEPINO*'] },
  { id: 'espinaca', nombre: 'Espinacas', claves: ['ESPINACA*'] },
  { id: 'champinon', nombre: 'Champiñones o setas', claves: ['CHAMPI*', 'SETA*', 'BOLETUS', 'PORTOBELLO'] },
  { id: 'brocoli', nombre: 'Brócoli', claves: ['BROCOLI*', 'BROCULI*'] },
  { id: 'coliflor', nombre: 'Coliflor', claves: ['COLIFLOR*'] },
  { id: 'judia_verde', nombre: 'Judías verdes', claves: ['JUDIA VERDE', 'JUDIAS VERDES', 'VAINA*', 'BAJOQUETA*'] },
  { id: 'guisante', nombre: 'Guisantes', claves: ['GUISANTE*'] },
  { id: 'maiz', nombre: 'Maíz dulce', claves: ['MAIZ'], excluye: ['HARINA', 'TORTITA*'] },
  { id: 'calabaza', nombre: 'Calabaza', claves: ['CALABAZA*'] },
  { id: 'aguacate', nombre: 'Aguacate', claves: ['AGUACATE*'] },
  { id: 'esparrago', nombre: 'Espárragos', claves: ['ESPARRAGO*'] },
  { id: 'alcachofa', nombre: 'Alcachofas', claves: ['ALCACHOFA*'] },
  { id: 'col', nombre: 'Col o repollo', claves: ['REPOLLO', 'COL', 'LOMBARDA'] },
  { id: 'apio', nombre: 'Apio', claves: ['APIO'] },
  { id: 'cebolleta', nombre: 'Cebolleta', claves: ['CEBOLLETA*', 'CEBOLLINO'] },
  { id: 'aceituna', nombre: 'Aceitunas', claves: ['ACEITUNA*', 'OLIVA*'], excluye: ['ACEITE*'] },

  // --- Frutas ---
  { id: 'limon', nombre: 'Limón', claves: ['LIMON*'] },
  { id: 'naranja', nombre: 'Naranja', claves: ['NARANJA*'], excluye: ['ZUMO', 'REFRESCO'] },
  { id: 'manzana', nombre: 'Manzana', claves: ['MANZANA*'], excluye: ['ZUMO'] },
  { id: 'platano', nombre: 'Plátano', claves: ['PLATANO*', 'BANANA*'] },
  { id: 'fresa', nombre: 'Fresas', claves: ['FRESA*', 'FRESON*'] },
  { id: 'pera', nombre: 'Pera', claves: ['PERA'] },
  { id: 'frutos_rojos', nombre: 'Frutos rojos', claves: ['FRUTOS ROJOS', 'ARANDANO*', 'FRAMBUESA*', 'MORA'] },
  { id: 'pina', nombre: 'Piña', claves: ['PINA'] },
  { id: 'mango', nombre: 'Mango', claves: ['MANGO*'] },

  // --- Carnes y embutidos ---
  { id: 'pollo', nombre: 'Pollo', claves: ['POLLO', 'PECHUGA*', 'CONTRAMUSLO*', 'MUSLO*', 'ALITA*', 'JAMONCITO*'], excluye: ['PAVO'] },
  { id: 'pavo', nombre: 'Pavo', claves: ['PAVO'] },
  { id: 'ternera', nombre: 'Ternera', claves: ['TERNERA', 'ANOJO', 'VACUNO', 'ENTRECOT', 'BABILLA', 'AGUJA'], excluye: ['PICADA', 'HAMBURGUESA*'] },
  { id: 'cerdo', nombre: 'Cerdo', claves: ['CERDO', 'LOMO', 'SOLOMILLO', 'CHULETA*', 'COSTILLA*', 'SECRETO', 'PRESA', 'PLUMA', 'CINTA'], excluye: ['PICADA', 'EMBUCHADO', 'CURADO'] },
  { id: 'carne_picada', nombre: 'Carne picada', claves: ['PICADA', 'CARNE PICADA', 'PICADO', 'HAMBURGUESA*', 'BURGER*'] },
  { id: 'jamon_serrano', nombre: 'Jamón serrano', claves: ['SERRANO', 'JAMON CURADO', 'JAMON IBERICO', 'TACOS JAMON', 'TAQUITOS'] },
  { id: 'jamon_york', nombre: 'Jamón cocido', claves: ['YORK', 'JAMON COCIDO', 'LACON', 'FIAMBRE*'] },
  { id: 'bacon', nombre: 'Bacon o panceta', claves: ['BACON', 'PANCETA*', 'TOCINO*'] },
  { id: 'chorizo', nombre: 'Chorizo', claves: ['CHORIZO*'] },
  { id: 'salchicha', nombre: 'Salchichas', claves: ['SALCHICHA*', 'FRANKFURT*'] },
  { id: 'morcilla', nombre: 'Morcilla', claves: ['MORCILLA*'] },

  // --- Pescados y marisco ---
  { id: 'atun', nombre: 'Atún', claves: ['ATUN', 'BONITO'] },
  { id: 'salmon', nombre: 'Salmón', claves: ['SALMON'] },
  { id: 'pescado_blanco', nombre: 'Pescado blanco', claves: ['PESCADO', 'MERLUZA', 'PESCADILLA', 'BACALAO', 'LENGUADO', 'DORADA', 'LUBINA', 'ABADEJO', 'RAPE', 'PANGA', 'TILAPIA'] },
  { id: 'gamba', nombre: 'Gambas o langostinos', claves: ['GAMBA*', 'LANGOSTINO*', 'CAMARON*', 'GAMBON*'] },
  { id: 'mejillon', nombre: 'Mejillones', claves: ['MEJILLON*'] },
  { id: 'calamar', nombre: 'Calamar o sepia', claves: ['CALAMAR*', 'SEPIA*', 'POTA', 'CHIPIRON*'] },
  { id: 'sardina', nombre: 'Sardinas o boquerones', claves: ['SARDINA*', 'BOQUERON*', 'CABALLA*'] },
  { id: 'surimi', nombre: 'Surimi', claves: ['SURIMI', 'PALITOS'] },

  // --- Huevos y lácteos ---
  { id: 'huevo', nombre: 'Huevos', claves: ['HUEVO*'] },
  { id: 'leche', nombre: 'Leche', claves: ['LECHE'], excluye: ['CONDENSADA', 'EVAPORADA', 'COCO', 'AVENA', 'ALMENDRA', 'ARROZ', 'CHOCOLATE', 'BATIDO'] },
  { id: 'nata', nombre: 'Nata', claves: ['NATA*'], excluye: ['MONTADA'] },
  { id: 'mantequilla', nombre: 'Mantequilla', claves: ['MANTEQUILLA*', 'MARGARINA*'] },
  { id: 'queso', nombre: 'Queso', claves: ['QUESO*', 'GOUDA', 'EDAM', 'EMMENTAL', 'MANCHEGO', 'CHEDDAR', 'BRIE', 'CAMEMBERT'], excluye: ['RALLADO', 'FRESCO', 'BURGOS', 'MOZZARELLA', 'PARMESANO', 'CREMA', 'UNTAR', 'REQUESON', 'MASCARPONE', 'CABRA', 'FETA'] },
  { id: 'queso_rallado', nombre: 'Queso rallado', claves: ['RALLADO', 'PARMESANO', 'GRANA PADANO', 'QUESO RALLADO'], excluye: ['PAN'] },
  { id: 'queso_fresco', nombre: 'Queso fresco', claves: ['QUESO FRESCO', 'BURGOS', 'REQUESON', 'FETA'] },
  { id: 'queso_cabra', nombre: 'Queso de cabra', claves: ['CABRA', 'RULO'] },
  { id: 'mozzarella', nombre: 'Mozzarella', claves: ['MOZZARELLA*'] },
  { id: 'queso_crema', nombre: 'Queso crema', claves: ['QUESO CREMA', 'QUESO UNTAR', 'PHILADELPHIA', 'MASCARPONE'] },
  { id: 'yogur', nombre: 'Yogur natural', claves: ['YOGUR*', 'YOGHURT*', 'KEFIR'] },

  // --- Cereales, pasta, legumbres y panes ---
  { id: 'arroz', nombre: 'Arroz', claves: ['ARROZ'], excluye: ['BEBIDA', 'TORTITA*', 'LECHE'] },
  { id: 'pasta', nombre: 'Pasta', claves: ['PASTA', 'MACARRON*', 'ESPAGUETI*', 'SPAGHETTI', 'TALLARIN*', 'PENNE', 'HELICE*', 'TAGLIATELLE', 'FUSILLI', 'RIGATONI', 'LAZO*', 'TORTELLINI', 'RAVIOLI'], excluye: ['PIZZA', 'HOJALDRE', 'BRICK', 'DIENTES'] },
  { id: 'fideo', nombre: 'Fideos', claves: ['FIDEO*', 'FIDEUA'] },
  { id: 'lasana', nombre: 'Placas de lasaña', claves: ['LASANA*', 'CANELON*'] },
  { id: 'lenteja', nombre: 'Lentejas', claves: ['LENTEJA*'] },
  { id: 'garbanzo', nombre: 'Garbanzos', claves: ['GARBANZO*'] },
  { id: 'alubia', nombre: 'Alubias', claves: ['ALUBIA*', 'JUDIA BLANCA', 'JUDIAS BLANCAS', 'JUDION*', 'FABA*'] },
  { id: 'pan', nombre: 'Pan', claves: ['PAN', 'BARRA*', 'BAGUETTE', 'CHAPATA', 'HOGAZA', 'PANECILLO*', 'BOLLERIA'], excluye: ['RALLADO', 'MOLDE', 'SANDWICH', 'PITA', 'BAO'] },
  { id: 'pan_molde', nombre: 'Pan de molde', claves: ['PAN DE MOLDE', 'MOLDE', 'SANDWICH'] },
  { id: 'pan_rallado', nombre: 'Pan rallado', claves: ['PAN RALLADO', 'EMPANAR'] },
  { id: 'tortilla_trigo', nombre: 'Tortillas de trigo', claves: ['WRAP*', 'FAJITA*', 'TORTILLA* TRIGO', 'BURRITO*'] },
  { id: 'masa_pizza', nombre: 'Masa de pizza', claves: ['MASA PIZZA', 'BASE PIZZA', 'MASA DE PIZZA'] },
  { id: 'hojaldre', nombre: 'Hojaldre', claves: ['HOJALDRE*'] },
  { id: 'masa_empanadilla', nombre: 'Obleas de empanadilla', claves: ['EMPANADILLA*', 'OBLEA*'] },
  { id: 'avena', nombre: 'Copos de avena', claves: ['AVENA', 'COPOS'], excluye: ['BEBIDA', 'LECHE'] },
  { id: 'cuscus', nombre: 'Cuscús', claves: ['CUSCUS', 'COUS COUS'] },
  { id: 'quinoa', nombre: 'Quinoa', claves: ['QUINOA', 'QUINUA'] },

  // --- Despensa y otros ---
  { id: 'caldo', nombre: 'Caldo', claves: ['CALDO*', 'PASTILLA* CALDO'] },
  { id: 'vino_blanco', nombre: 'Vino blanco', claves: ['VINO BLANCO', 'RIOJA BLANCO', 'VERDEJO', 'ALBARINO', 'RUEDA', 'BLANCO SECO'] },
  { id: 'vino_tinto', nombre: 'Vino tinto', claves: ['VINO TINTO', 'RIOJA*', 'CRIANZA*', 'TINTO', 'RIBERA', 'TEMPRANILLO'], excluye: ['BLANCO'] },
  { id: 'mayonesa', nombre: 'Mayonesa', claves: ['MAYONESA*', 'ALIOLI'] },
  { id: 'mostaza', nombre: 'Mostaza', claves: ['MOSTAZA*'] },
  { id: 'salsa_soja', nombre: 'Salsa de soja', claves: ['SALSA SOJA', 'SALSA DE SOJA', 'SOJA SALSA'] },
  { id: 'levadura', nombre: 'Levadura', claves: ['LEVADURA*', 'GASIFICANTE*'] },
  { id: 'chocolate', nombre: 'Chocolate', claves: ['CHOCOLATE*', 'CACAO'], excluye: ['GALLETA*', 'BATIDO', 'LECHE CHOCOLATE'] },
  { id: 'galleta', nombre: 'Galletas', claves: ['GALLETA*'] },
  { id: 'miel', nombre: 'Miel', claves: ['MIEL'] },
  { id: 'nuez', nombre: 'Nueces', claves: ['NUEZ', 'NUECES'], excluye: ['MOSCADA'] },
  { id: 'almendra', nombre: 'Almendras', claves: ['ALMENDRA*'], excluye: ['BEBIDA', 'LECHE'] },
  { id: 'leche_condensada', nombre: 'Leche condensada', claves: ['CONDENSADA'] },
  { id: 'gelatina', nombre: 'Gelatina', claves: ['GELATINA*', 'CUAJADA SOBRE', 'POSTRE CUAJADA'] },
  { id: 'tofu', nombre: 'Tofu', claves: ['TOFU'] },
  { id: 'hummus', nombre: 'Hummus', claves: ['HUMMUS', 'HUMUS'] },
  { id: 'pesto', nombre: 'Pesto', claves: ['PESTO'] },
  { id: 'ketchup', nombre: 'Kétchup', claves: ['KETCHUP'] },
];
