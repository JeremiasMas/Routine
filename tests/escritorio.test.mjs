import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';
import {
  direccionValida, paquete, huella, tocaMandar, mandar, programar, mandarAhora, reiniciar, estado,
  ESPERA_MS, VERSION_ESCRITORIO,
} from '../js/escritorio.js';
import { derive } from '../js/derive.js';
import { DEFAULT_ACTIVITIES } from '../js/config.js';

// El resumen del día en la computadora. Viene apagado, sale sólo a un script
// de Google con token, y nunca manda más que el resumen del widget.

const BUENA = 'https://script.google.com/macros/s/AKfycbx1234567890abcdefghijk/exec?token=0123456789abcdef0123';

// Un martes cualquiera, como en los tests del widget.
function estadoDePrueba() {
  return derive({ activities: DEFAULT_ACTIVITIES, entries: {}, unlocked: {} }, '2026-09-22');
}

test('sólo acepta la dirección de un script publicado, con su token', () => {
  assert.equal(direccionValida(BUENA), true);
  assert.equal(direccionValida(`  ${BUENA}  `), true, 'los espacios del copiar y pegar no la invalidan');
  for (const mala of [
    '', null, undefined, 42,
    'http://script.google.com/macros/s/AKfycbx1234567890abcdefghijk/exec?token=0123456789abcdef0123',
    'https://script.google.com.evil.com/macros/s/AKfycbx1234567890abcdefghijk/exec?token=0123456789abcdef0123',
    'https://script.google.com/macros/s/AKfycbx1234567890abcdefghijk/exec',
    'https://script.google.com/macros/s/AKfycbx1234567890abcdefghijk/exec?token=corto',
    'https://script.google.com/macros/s/AKfycbx1234567890abcdefghijk/dev?token=0123456789abcdef0123',
    'https://ejemplo.com/exec?token=0123456789abcdef0123',
  ]) {
    assert.equal(direccionValida(mala), false, String(mala));
  }
});

test('lo que viaja es el resumen del widget y nada más', () => {
  const p = paquete(estadoDePrueba(), new Date('2026-12-19T19:05:00Z'));
  assert.deepEqual(Object.keys(p).sort(), ['enviado', 'resumen', 'v']);
  assert.equal(p.v, VERSION_ESCRITORIO);
  assert.equal(p.enviado, '2026-12-19T19:05:00.000Z');
  assert.ok(Array.isArray(p.resumen.misiones));
  const texto = JSON.stringify(p);
  for (const prohibido of ['entries', 'weight', 'waist', 'pausas', 'settings', 'sets']) {
    assert.ok(!texto.includes(`"${prohibido}"`), `se coló ${prohibido}`);
  }
  // Entra holgado en una propiedad de Apps Script (9 KB).
  assert.ok(texto.length < 8500, `${texto.length} bytes`);
});

test('sin dirección no se manda nada, y lo repetido tampoco', () => {
  const r = paquete(estadoDePrueba()).resumen;
  assert.equal(tocaMandar({}, r, null), false);
  assert.equal(tocaMandar({ escritorioUrl: '' }, r, null), false);
  assert.equal(tocaMandar({ escritorioUrl: 'cualquiera' }, r, null), false);
  assert.equal(tocaMandar({ escritorioUrl: BUENA }, r, null), true);
  assert.equal(tocaMandar({ escritorioUrl: BUENA }, r, huella(r)), false);
});

test('se manda como texto plano y sin pedir la respuesta (el script no contesta CORS)', async () => {
  let pedido = null;
  const ok = await mandar(`${BUENA} `, '{"a":1}', (url, op) => { pedido = { url, op }; return Promise.resolve({}); });
  assert.equal(ok, true);
  assert.equal(pedido.url, BUENA);
  assert.equal(pedido.op.method, 'POST');
  assert.equal(pedido.op.mode, 'no-cors');
  assert.match(pedido.op.headers['Content-Type'], /^text\/plain/);
  assert.equal(await mandar(BUENA, '{}', () => Promise.reject(new Error('sin red'))), false);
  assert.equal(await mandar(BUENA, '{}', null), false);
});

test('veinte cambios seguidos salen en un solo pedido, con lo último', async () => {
  reiniciar();
  const relojes = [];
  const reloj = {
    setTimeout: (fn, ms) => { relojes.push({ fn, ms, vivo: true }); return relojes.length; },
    clearTimeout: (id) => { if (relojes[id - 1]) relojes[id - 1].vivo = false; },
  };
  const envios = [];
  const red = (url, op) => { envios.push(JSON.parse(op.body)); return Promise.resolve({}); };
  const st = estadoDePrueba();
  for (let i = 0; i < 20; i++) programar(st, { escritorioUrl: BUENA }, { red, reloj });
  const vivos = relojes.filter((r) => r.vivo);
  assert.equal(vivos.length, 1);
  assert.equal(vivos[0].ms, ESPERA_MS);
  vivos[0].fn();
  await new Promise((r) => setImmediate(r));
  assert.equal(envios.length, 1);
  assert.ok(estado.ultimoEnvio);
  // Mismo resumen: no vuelve a salir.
  assert.equal(programar(st, { escritorioUrl: BUENA }, { red, reloj }), false);
  reiniciar();
});

test('al guardar la dirección sale enseguida aunque el resumen sea el mismo', async () => {
  reiniciar();
  const envios = [];
  const red = (url, op) => { envios.push(op.body); return Promise.resolve({}); };
  assert.equal(mandarAhora(estadoDePrueba(), { escritorioUrl: BUENA }, red), true);
  await new Promise((r) => setTimeout(r, 10));
  assert.equal(envios.length, 1);
  reiniciar();
});

test('la app lo engancha al arrancar y el modo offline lo incluye', () => {
  const app = readFileSync(new URL('../js/app.js', import.meta.url), 'utf8');
  assert.match(app, /subscribe\(\(state\) => programarEscritorio\(state, getData\(\)\.settings\)\);/);
  const sw = readFileSync(new URL('../sw.js', import.meta.url), 'utf8');
  assert.ok(sw.includes("'./js/escritorio.js'"));
});

// ── El puente (Apps Script) ────────────────────────────────────────────────

function puente() {
  const props = new Map();
  const salidas = [];
  const ctx = {
    PropertiesService: { getScriptProperties: () => ({ getProperty: (k) => props.get(k) ?? null, setProperty: (k, v) => props.set(k, v) }) },
    ContentService: {
      MimeType: { JSON: 'json' },
      createTextOutput: (t) => { const o = { t, setMimeType: () => o }; salidas.push(o); return o; },
    },
    Utilities: { getUuid: () => 'aaaaaaaa-bbbb-cccc-dddd-eeeeeeeeeeee' },
    Logger: { log: () => {} },
    JSON, Date, Array, Boolean,
  };
  vm.createContext(ctx);
  vm.runInContext(readFileSync(new URL('../escritorio/puente.gs', import.meta.url), 'utf8'), ctx);
  return { ctx, props };
}

test('el puente guarda sólo el último resumen y sólo con el token', () => {
  const { ctx, props } = puente();
  const leer = (o) => JSON.parse(o.t);
  // Sin token generado, nadie entra.
  assert.equal(leer(ctx.doGet({ parameter: { token: '' } })).ok, false);
  ctx.crearToken();
  const token = props.get('TOKEN');
  assert.equal(token, 'aaaaaaaabbbbccccddddeeeeeeeeeeee');
  const cuerpo = JSON.stringify({ v: 1, resumen: { fecha: '2026-12-19', misiones: [] }, extra: 'no se guarda' });
  assert.equal(leer(ctx.doPost({ parameter: { token: 'otro' }, postData: { contents: cuerpo } })).ok, false);
  assert.equal(leer(ctx.doPost({ parameter: { token }, postData: { contents: 'no es json' } })).ok, false);
  assert.equal(leer(ctx.doPost({ parameter: { token }, postData: { contents: '{"resumen":{}}' } })).ok, false);
  assert.equal(leer(ctx.doPost({ parameter: { token }, postData: { contents: cuerpo } })).ok, true);
  const guardado = leer(ctx.doGet({ parameter: { token } }));
  assert.equal(guardado.resumen.fecha, '2026-12-19');
  assert.equal(guardado.extra, undefined);
  assert.ok(guardado.recibido);
  assert.equal(leer(ctx.doGet({ parameter: { token: 'otro' } })).ok, false);
  // Uno demasiado grande no pisa el último bueno.
  const enorme = JSON.stringify({ resumen: { misiones: ['x'.repeat(9000)] } });
  assert.equal(leer(ctx.doPost({ parameter: { token }, postData: { contents: enorme } })).ok, false);
  assert.equal(leer(ctx.doGet({ parameter: { token } })).resumen.fecha, '2026-12-19');
});
