/**
 * Temas. Cada uno redefine variables de CSS y nada más: ninguna pantalla sabe
 * de qué tema se trata, así que agregar uno nuevo es agregar un bloque en el
 * CSS y una línea acá.
 */
import { DEFAULT_ACTIVITIES } from './config.js';

export const TEMAS = [
  { id: 'consola', nombre: 'Consola', desc: 'El original: azul noche.',
    muestra: ['#080b16', '#7dd3fc', '#fbbf24'] },
  { id: 'brasa', nombre: 'Brasa', desc: 'Negro puro y rojo encendido. El más oscuro.',
    muestra: ['#000000', '#ef2b34', '#f59e0b'] },
  { id: 'sangre', nombre: 'Sangre fría', desc: 'Gris oscuro y rojo profundo. Sobrio.',
    muestra: ['#0a0a0c', '#c62828', '#d4a017'] },
  { id: 'carmin', nombre: 'Carmín', desc: 'Negro cálido, rojo vivo y dorado.',
    muestra: ['#050304', '#ff3b47', '#ffc233'] },
  { id: 'ateneo', nombre: 'Ateneo', desc: 'El del teléfono: negro, blanco y un rojo. Serif y líneas finas.',
    muestra: ['#050505', '#cd0000', '#fafafa'] },
];

export const TEMA_POR_DEFECTO = 'consola';

export function esTema(id) {
  return TEMAS.some((t) => t.id === id);
}

/** El color de la barra del navegador, para que no desentone con el fondo. */
export function colorDeTema(id) {
  return (TEMAS.find((t) => t.id === id) || TEMAS[0]).muestra[0];
}

/**
 * Aplica un tema al documento. El de fábrica no pone atributo, así que el CSS
 * base sigue siendo el camino por defecto y no hace falta duplicarlo.
 */
export function aplicarTema(id) {
  const tema = esTema(id) ? id : TEMA_POR_DEFECTO;
  const raiz = document.documentElement;
  if (tema === TEMA_POR_DEFECTO) raiz.removeAttribute('data-tema');
  else raiz.dataset.tema = tema;
  document.querySelector('meta[name="theme-color"]')?.setAttribute('content', colorDeTema(tema));
  emojisEnLinea(tema === 'ateneo');
  return tema;
}

/*
 * Ateneo dibuja los emojis en línea con su propia tipografía, pero el selector
 * de variación U+FE0F —el que llevan ⚔️, ⚙️ o 🏋️— le pide el emoji a color al
 * navegador, y eso le gana a cualquier fuente: quedaban tres o cuatro a color
 * entre los de línea. Con el tema puesto se lo saca del texto que se muestra;
 * lo guardado no se toca.
 */
const VS16 = '\uFE0F';
let observador = null;

/** Saca el selector de un nodo de texto, o de todos los que cuelgan de un elemento. */
export function sinSelectorDeEmoji(raiz) {
  const quitar = (t) => { if (t.data.includes(VS16)) t.data = t.data.replaceAll(VS16, ''); };
  if (raiz.nodeType === 3) return quitar(raiz);
  if (raiz.nodeType !== 1) return;
  const recorrido = document.createTreeWalker(raiz, 4);
  while (recorrido.nextNode()) quitar(recorrido.currentNode);
}

function emojisEnLinea(activo) {
  if (typeof MutationObserver === 'undefined' || !document.body) return;
  if (!activo) { observador?.disconnect(); observador = null; return; }
  if (observador) return;
  observador = new MutationObserver((cambios) => {
    for (const c of cambios) {
      if (c.type === 'characterData') sinSelectorDeEmoji(c.target);
      else c.addedNodes.forEach(sinSelectorDeEmoji);
    }
  });
  observador.observe(document.body, { childList: true, subtree: true, characterData: true });
  sinSelectorDeEmoji(document.body);
}

/**
 * Cada disciplina tiene su color, y en el tema de fábrica son fríos (cian,
 * violeta, celeste). En los temas rojos eso desentona: quedan islas azules en
 * una pantalla que no lo es. Acá se remapean a una gama cálida que sigue
 * distinguiendo una disciplina de otra —que es para lo que está el color— sin
 * traer de vuelta el azul.
 */
const PALETA_CALIDA = {
  datos: '#ef4444',
  piano: '#f97316',
  gym: '#dc2626',
  muaythai: '#f43f5e',
  pasos: '#f59e0b',
  frances: '#fb7185',
  agua: '#a8a29e',
  cuerpo: '#fb923c',
  substack: '#fbbf24',
};

/**
 * Ateneo no tiene más color que el rojo: las disciplinas se reparten entre
 * blancos, grises y rojos. Distingue menos que la cálida, y está bien: en ese
 * tema el que distingue es el emoji, dibujado en línea.
 */
const PALETA_ATENEO = {
  datos: '#cd0000',
  piano: '#fafafa',
  gym: '#d6d6d6',
  muaythai: '#ff5a5a',
  pasos: '#eee7d8',
  frances: '#b8b8b8',
  agua: '#8c8c8c',
  cuerpo: '#8f0000',
  substack: '#f2b3b3',
};

/** Escalera de rangos en gama cálida, de apagado a encendido. */
const TIERS_CALIDOS = ['#9a8b90', '#c2703a', '#e07a2b', '#ef4444', '#dc2626', '#fbbf24'];
const TIERS_ATENEO = ['#6b6b6b', '#8c8c8c', '#a3a3a3', '#d6d6d6', '#fafafa', '#cd0000'];

/** Los temas que no usan los colores de fábrica, y qué usan en su lugar. */
const PALETAS = {
  brasa: PALETA_CALIDA, sangre: PALETA_CALIDA, carmin: PALETA_CALIDA, ateneo: PALETA_ATENEO,
};
const TIERS = {
  brasa: TIERS_CALIDOS, sangre: TIERS_CALIDOS, carmin: TIERS_CALIDOS, ateneo: TIERS_ATENEO,
};
const CALIDOS = new Set(Object.keys(PALETAS));

function temaActual() {
  return (typeof document !== 'undefined' && document.documentElement.dataset.tema) || TEMA_POR_DEFECTO;
}

/** El color con el que viene cada disciplina de fábrica. */
const DE_FABRICA = new Map(DEFAULT_ACTIVITIES.map((a) => [a.id, a.color]));

/**
 * El color de una actividad en el tema puesto.
 *
 * La paleta cálida existe para que los colores de fábrica —pensados para el
 * tema azul— no desentonen en un tema rojo. No para pisar una decisión: si
 * elegiste un color a mano, ese gana en cualquier tema. Una actividad que
 * agregaste vos no tiene color de fábrica, así que siempre usa el suyo.
 */
export function colorDe(actividad, tema = temaActual()) {
  const propio = actividad?.color;
  if (!CALIDOS.has(tema)) return propio;
  if (propio && propio !== DE_FABRICA.get(actividad?.id)) return propio;
  return PALETAS[tema][actividad?.id] || propio;
}

/** El color de un rango en el tema puesto. */
export function colorDeRango(tier, indice, tema = temaActual()) {
  if (!CALIDOS.has(tema)) return tier?.color;
  if (!Number.isFinite(indice)) return tier?.color;
  const escalera = TIERS[tema];
  return escalera[Math.min(escalera.length - 1, Math.max(0, indice))] || tier?.color;
}

/** ¿Este tema usa la gama cálida? */
export function esCalido(tema = temaActual()) {
  return CALIDOS.has(tema);
}

/* ---------------------------------------------------------------------------
   La tinta sobre un botón de color
   --------------------------------------------------------------------------- */

export const TINTA_OSCURA = '#071018';
export const TINTA_CLARA = '#ffffff';

/** Los segundos colores de cada tema, hacia donde se va el degradé del botón. */
const SEGUNDO = { consola: '#a78bfa', brasa: '#7f1d1d', sangre: '#7a1f1f', carmin: '#9f1239', ateneo: '#7a0000' };

function aRgb(hex) {
  const h = String(hex || '').trim().replace('#', '');
  const largo = h.length === 3 ? h.split('').map((c) => c + c).join('') : h;
  if (!/^[0-9a-f]{6}$/i.test(largo)) return null;
  return [0, 2, 4].map((i) => parseInt(largo.slice(i, i + 2), 16));
}

/** Luminancia relativa de WCAG, de 0 (negro) a 1 (blanco). */
export function luminancia(hex) {
  const rgb = aRgb(hex);
  if (!rgb) return null;
  const [r, g, b] = rgb.map((v) => {
    const c = v / 255;
    return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

/** Contraste WCAG entre dos colores, de 1 a 21. */
export function contraste(a, b) {
  const la = luminancia(a);
  const lb = luminancia(b);
  if (la === null || lb === null) return null;
  return (Math.max(la, lb) + 0.05) / (Math.min(la, lb) + 0.05);
}

function mezclar(a, b, parteDeA) {
  const ra = aRgb(a);
  const rb = aRgb(b);
  if (!ra || !rb) return a;
  return '#' + ra.map((v, i) => Math.round(v * parteDeA + rb[i] * (1 - parteDeA)).toString(16).padStart(2, '0')).join('');
}

/**
 * Con qué color se escribe sobre un botón de este color.
 *
 * El texto del botón principal era siempre casi negro, pensado para el celeste
 * del tema de fábrica. En los temas rojos el botón es un degradé que termina en
 * bordó, y "Registrar hoy" quedaba en negro sobre rojo oscuro: 3,4 de contraste
 * en la punta clara y 2,5 en la otra, cuando lo legible arranca en 4,5.
 *
 * Se elige la tinta que mejor se lee en el PEOR extremo del degradé, no en el
 * promedio: un botón con media palabra ilegible es un botón ilegible.
 *
 * @param {string} color el color del botón (--c)
 * @param {string} [tema]
 * @returns {string} TINTA_OSCURA o TINTA_CLARA
 */
export function tintaSobre(color, tema = temaActual()) {
  if (luminancia(color) === null) return TINTA_OSCURA;
  // El mismo degradé que arma el CSS: del color al 55% de color con el segundo.
  const extremos = [color, mezclar(color, SEGUNDO[tema] || SEGUNDO.consola, 0.55)];
  const peor = (tinta) => Math.min(...extremos.map((e) => contraste(tinta, e)));
  return peor(TINTA_CLARA) > peor(TINTA_OSCURA) ? TINTA_CLARA : TINTA_OSCURA;
}

/** El estilo en línea de un botón principal: su color y la tinta que le va. */
export function estiloDeBoton(color, tema = temaActual()) {
  return `--c:${color};--sobre:${tintaSobre(color, tema)}`;
}
