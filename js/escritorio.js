/**
 * El resumen del día, también en la computadora.
 *
 * Todo vive en el teléfono, y así tiene que seguir: esto es opcional y viene
 * apagado. Con una dirección cargada en Ajustes, la app le manda el resumen
 * de hoy —el mismo que dibuja el widget— a un script de Google en tu propia
 * cuenta (escritorio/puente.gs), y la computadora lo lee de ahí.
 *
 * Sale sólo el día: qué toca, cuánto llevás, racha y nivel. Nada de
 * historial, medidas ni cargas del gimnasio. Quien tenga la dirección puede
 * leer eso y nada más, porque el script no guarda otra cosa.
 *
 * Lo que decide va separado de lo que manda, para poder probarlo sin red.
 */
import { resumenDelDia } from './resumen.js';

/**
 * Cuánto se espera antes de mandar. Cargar una sesión del gimnasio son veinte
 * cambios seguidos: sin esto salían veinte pedidos, y el último es el único
 * que importa.
 */
export const ESPERA_MS = 15000;

/** Versión de lo que viaja. El script y Rainmeter la miran antes de leer. */
export const VERSION_ESCRITORIO = 1;

const PREFIJO = 'https://script.google.com/macros/s/';

/**
 * ¿Es una dirección de un script publicado, con su token?
 *
 * Estricta a propósito: un error de tipeo no puede terminar mandando tu día a
 * cualquier lado. Tiene que ser un script de Google (/exec) y traer el token
 * que genera crearToken() en el puente.
 */
export function direccionValida(url) {
  if (typeof url !== 'string') return false;
  const limpia = url.trim();
  if (!limpia.startsWith(PREFIJO)) return false;
  let u;
  try { u = new URL(limpia); } catch { return false; }
  if (u.protocol !== 'https:' || u.hostname !== 'script.google.com') return false;
  if (!/^\/macros\/s\/[\w-]{20,}\/exec$/.test(u.pathname)) return false;
  return /^[\w-]{16,}$/.test(u.searchParams.get('token') || '');
}

/** Lo que viaja: el resumen del widget y cuándo salió. */
export function paquete(state, ahora = new Date()) {
  return {
    v: VERSION_ESCRITORIO,
    enviado: ahora.toISOString(),
    resumen: resumenDelDia(state),
  };
}

/**
 * Lo que distingue un resumen de otro. La hora de envío queda afuera: dos
 * resúmenes iguales no se mandan dos veces.
 */
export function huella(resumen) {
  return JSON.stringify(resumen);
}

/** ¿Hay que mandar? Puro: decide con lo que recibe. */
export function tocaMandar(settings, resumen, ultimaHuella) {
  if (!direccionValida(settings?.escritorioUrl)) return false;
  return huella(resumen) !== ultimaHuella;
}

/**
 * Manda sin esperar respuesta legible.
 *
 * Un script de Google no contesta los permisos que pide el navegador para
 * leer la respuesta (CORS). Con 'no-cors' y texto plano el pedido sale igual
 * y el script lo recibe; lo único que se pierde es saber qué contestó, y la
 * prueba de que llegó la da Rainmeter mostrándolo.
 */
export function mandar(url, cuerpo, red = globalThis.fetch) {
  if (typeof red !== 'function') return Promise.resolve(false);
  return red(url.trim(), {
    method: 'POST',
    mode: 'no-cors',
    headers: { 'Content-Type': 'text/plain;charset=utf-8' },
    body: cuerpo,
    keepalive: true,
  }).then(() => true, () => false);
}

/** Lo último que pasó, para la fila de Ajustes. Vive en memoria: no ensucia el respaldo. */
export const estado = { ultimoEnvio: null, fallo: false };

let ultimaHuella = null;
let temporizador = null;

/**
 * Programa un envío. Si llega otro cambio antes de ESPERA_MS, el reloj vuelve
 * a empezar y sale sólo el último.
 */
export function programar(state, settings, { espera = ESPERA_MS, red, reloj = globalThis } = {}) {
  if (temporizador) reloj.clearTimeout(temporizador);
  temporizador = null;
  const resumen = resumenDelDia(state);
  if (!tocaMandar(settings, resumen, ultimaHuella)) return false;
  temporizador = reloj.setTimeout(() => {
    temporizador = null;
    const p = paquete(state);
    mandar(settings.escritorioUrl, JSON.stringify(p), red).then((ok) => {
      estado.fallo = !ok;
      if (ok) {
        estado.ultimoEnvio = p.enviado;
        ultimaHuella = huella(p.resumen);
      }
    });
  }, espera);
  return true;
}

/** Manda ya, sin esperar (al guardar la dirección en Ajustes). */
export function mandarAhora(state, settings, red) {
  ultimaHuella = null;
  return programar(state, settings, { espera: 0, red });
}

/** Para los tests: arranca de cero. */
export function reiniciar() {
  ultimaHuella = null;
  if (temporizador) globalThis.clearTimeout(temporizador);
  temporizador = null;
  estado.ultimoEnvio = null;
  estado.fallo = false;
}
