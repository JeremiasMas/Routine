import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { inflateSync } from 'node:zlib';

// El ícono es un objeto 3D suelto, sin fondo, como los del paquete de íconos
// del teléfono. El de Android antes era un PNG sin canal alfa: un cuadrado
// lleno, que en un escritorio de íconos sueltos se ve como una baldosa.
// Esto cuida que los PNG sigan teniendo transparencia de verdad.

const raiz = new URL('../', import.meta.url);
const ICONOS = [
  ['icons/icon-192.png', 192],
  ['icons/icon-512.png', 512],
  ['android/app/src/main/res/mipmap-xxhdpi/ic_launcher.png', 192],
  ['android/app/src/main/res/mipmap-xxxhdpi/ic_launcher.png', 512],
];

/** Lee un PNG RGBA de 8 bits sin dependencias: ancho, alto y alfa de un píxel. */
function leerPng(ruta) {
  const buf = readFileSync(new URL(ruta, raiz));
  assert.equal(buf.toString('latin1', 1, 4), 'PNG', `${ruta} no es un PNG`);
  const ancho = buf.readUInt32BE(16);
  const alto = buf.readUInt32BE(20);
  const bits = buf[24];
  const tipo = buf[25];
  const datos = [];
  for (let i = 8; i < buf.length;) {
    const largo = buf.readUInt32BE(i);
    const nombre = buf.toString('latin1', i + 4, i + 8);
    if (nombre === 'IDAT') datos.push(buf.subarray(i + 8, i + 8 + largo));
    i += 12 + largo;
  }
  const crudo = inflateSync(Buffer.concat(datos));
  const bpp = 4;
  const fila = ancho * bpp;
  const px = Buffer.alloc(alto * fila);
  for (let y = 0; y < alto; y += 1) {
    const filtro = crudo[y * (fila + 1)];
    for (let x = 0; x < fila; x += 1) {
      const v = crudo[y * (fila + 1) + 1 + x];
      const a = x >= bpp ? px[y * fila + x - bpp] : 0;
      const b = y > 0 ? px[(y - 1) * fila + x] : 0;
      const c = x >= bpp && y > 0 ? px[(y - 1) * fila + x - bpp] : 0;
      let pred = 0;
      if (filtro === 1) pred = a;
      else if (filtro === 2) pred = b;
      else if (filtro === 3) pred = (a + b) >> 1;
      else if (filtro === 4) {
        const p = a + b - c;
        const pa = Math.abs(p - a); const pb = Math.abs(p - b); const pc = Math.abs(p - c);
        pred = pa <= pb && pa <= pc ? a : (pb <= pc ? b : c);
      }
      px[y * fila + x] = (v + pred) & 0xff;
    }
  }
  return { ancho, alto, bits, tipo, alfa: (x, y) => px[y * fila + x * bpp + 3] };
}

for (const [ruta, lado] of ICONOS) {
  test(`${ruta}: ${lado}×${lado}, con transparencia`, () => {
    const png = leerPng(ruta);
    assert.equal(png.ancho, lado);
    assert.equal(png.alto, lado);
    // Tipo 6 = RGBA. El ícono viejo del APK era tipo 2 (RGB, sin alfa).
    assert.equal(png.tipo, 6, 'el PNG perdió el canal alfa');
    assert.equal(png.bits, 8);
    // Las cuatro esquinas son fondo: transparentes del todo.
    const u = lado - 1;
    for (const [x, y] of [[0, 0], [u, 0], [0, u], [u, u]]) {
      assert.equal(png.alfa(x, y), 0, `${ruta}: la esquina ${x},${y} no es transparente`);
    }
    // Y en el centro está el objeto, opaco.
    assert.equal(png.alfa(Math.round(lado * 0.45), Math.round(lado * 0.54)), 255, `${ruta}: el centro quedó vacío`);
  });
}

test('el manifiesto no pide recortar el ícono con una máscara', () => {
  // Un ícono suelto, sin fondo, recortado como "maskable" pierde los bordes.
  const manifiesto = JSON.parse(readFileSync(new URL('manifest.webmanifest', raiz), 'utf8'));
  for (const i of manifiesto.icons) assert.equal(i.purpose, 'any', i.src);
  assert.deepEqual(manifiesto.icons.map((i) => i.src), ['icons/icon.svg', 'icons/icon-192.png', 'icons/icon-512.png']);
});

test('el SVG es la fuente, y no trae un fondo que tape el lienzo', () => {
  const svg = readFileSync(new URL('icons/icon.svg', raiz), 'utf8');
  assert.match(svg, /viewBox="0 0 512 512"/);
  assert.doesNotMatch(svg, /<rect[^>]*width="512"/, 'el SVG volvió a tener un fondo lleno');
});
