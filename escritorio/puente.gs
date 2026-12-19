/**
 * Puente entre Rutina RPG y la computadora (Rainmeter).
 *
 * Va en script.google.com, en tu cuenta. La app le manda el resumen de hoy
 * (POST) y Rainmeter lo lee (GET). Guarda sólo el último resumen: no hay
 * historial que filtrar porque no hay historial.
 *
 * Una vez, desde el editor: elegí crearToken y tocá Ejecutar. El token sale
 * en el registro. Si alguna vez la dirección se filtra, volvé a correrla: el
 * token viejo deja de servir en el acto.
 *
 * Implementar como aplicación web: ejecutar como "yo", acceso "cualquier
 * persona". Sin el token correcto no contesta nada.
 */

const PROPIEDADES = PropertiesService.getScriptProperties();

/** Lo que cabe en una propiedad de Apps Script es 9 KB; un día real anda por 2. */
const MAXIMO = 8500;

function tokenValido_(e) {
  const esperado = PROPIEDADES.getProperty('TOKEN');
  const dado = (e && e.parameter && e.parameter.token) || '';
  return Boolean(esperado) && dado === esperado;
}

function respuesta_(objeto) {
  return ContentService.createTextOutput(JSON.stringify(objeto))
    .setMimeType(ContentService.MimeType.JSON);
}

/** La app manda el resumen del día. */
function doPost(e) {
  if (!tokenValido_(e)) return respuesta_({ ok: false });
  let datos;
  try {
    datos = JSON.parse(e.postData.contents);
  } catch (error) {
    return respuesta_({ ok: false });
  }
  const resumen = datos && datos.resumen;
  if (!resumen || typeof resumen !== 'object' || !Array.isArray(resumen.misiones)) {
    return respuesta_({ ok: false });
  }
  const texto = JSON.stringify({ v: datos.v || 1, recibido: new Date().toISOString(), resumen: resumen });
  if (texto.length > MAXIMO) return respuesta_({ ok: false });
  PROPIEDADES.setProperty('ULTIMO', texto);
  return respuesta_({ ok: true });
}

/** Rainmeter lee el último resumen. */
function doGet(e) {
  if (!tokenValido_(e)) return respuesta_({ ok: false });
  const texto = PROPIEDADES.getProperty('ULTIMO');
  return ContentService.createTextOutput(texto || '{}')
    .setMimeType(ContentService.MimeType.JSON);
}

/** Correla una vez desde el editor. Genera el token y lo muestra en el registro. */
function crearToken() {
  const token = Utilities.getUuid().replace(/-/g, '');
  PROPIEDADES.setProperty('TOKEN', token);
  Logger.log('Token: ' + token);
}
