// Ajustes: metas, actividades, copia de seguridad.
import { el, formatValue, formatNumber, shortDate, weekdayShort, scheduleLabel, todayKey, addDays, plural, enLista, formatPreciso } from '../utils.js';
import {
  getData, getState, updateActivity, updateSettings, addActivity,
  removeActivity, exportData, importData, resetAll, bulkSetEntries,
  diasSinBackup, backupVencido, markExported, DIAS_SIN_BACKUP,
  previewMerge, mergeData, parseBackup, agregarPausa, quitarPausa,
  marcarBarra, desmarcarBarra, previaDeMarcarBarra,
} from '../state.js';
import { candidatosDeBarra, barraValida, aLado, BARRA_ASUMIDA, BARRA_MIN, BARRA_MAX } from '../barra.js';
import { GRUPOS, IDS, estadoDeSecciones } from '../ajustes.js';
import { parseStepsCsv, diffSteps, elegirArchivosDePasos } from '../steps-import.js';
import { TEMAS, aplicarTema, TEMA_POR_DEFECTO, colorDe, estiloDeBoton } from '../theme.js';
import { tramos, largo, esLibre } from '../pausas.js';
import {
  filasACsv, filasDeHistorial, filasDeGimnasio, filasDeCuerpo,
  COLUMNAS, COLUMNAS_GIMNASIO, COLUMNAS_CUERPO,
} from '../csv.js';
import { enApp, nativo, mensajeDeEstado, pedirPermiso, instalarHealthConnect, refrescar as refrescarNativo, guardarArchivo, compartirArchivo, puedeCompartir, puedeAvisar, estadoDelAviso, programarAviso, capacidades, hayConflictoDeOrigenes, usarSoloOrigen, origenPreferido, versionNativa, versionDeAndroid } from '../native.js';
import { listarEntradas, extraerTextos } from '../zip.js';
import { waterGoalMl, bodySummary } from '../body.js';
import { FASES, faseDe } from '../calorias.js';
import { stat } from '../ui/components.js';
import { nombreDeCopiaManual } from '../backup.js';
import { direccionValida, mandarAhora, estado as estadoEscritorio } from '../escritorio.js';
import { openSheet, closeSheet } from '../ui/sheet.js';
import { toast } from '../ui/feedback.js';

/**
 * Qué sección está abierta.
 *
 * Vive fuera del render a propósito: casi todo lo que se toca acá adentro
 * vuelve a dibujar la pantalla, y sin esto elegir un tema o cambiar de fase
 * cerraría la sección que estabas usando.
 */
let abierta = null;

/** Para llegar a Ajustes con una sección ya abierta (el aviso de copia vencida). */
export function abrirSeccion(id) {
  abierta = IDS.includes(id) ? id : null;
}

/**
 * Una sección del índice: la fila con su estado, y adentro lo de siempre.
 * Es un <details> nativo: se abre con el teclado y un lector de pantalla
 * dice si está abierta sin que haya que contárselo.
 */
function seccion({ id, icono, titulo }, { estado, alerta }, contenido, releer) {
  const linea = el('div', { class: 'ajuste__estado', text: estado });
  const nodo = el('details', {
    class: `ajuste${alerta ? ' ajuste--alerta' : ''}`, id: `ajuste-${id}`, open: abierta === id,
  },
    el('summary', { class: 'ajuste__cabeza' },
      el('span', { class: 'ajuste__icono', 'aria-hidden': 'true', text: icono }),
      el('div', { class: 'ajuste__titulo' },
        el('div', { class: 'ajuste__nombre', text: titulo }),
        linea),
      el('span', { class: 'ajuste__flecha', 'aria-hidden': 'true', text: '⌄' })),
    el('div', { class: 'ajuste__cuerpo' }, contenido));

  nodo.addEventListener('toggle', () => {
    if (!nodo.open) {
      if (abierta === id) abierta = null;
      // No todo lo de adentro redibuja la pantalla (un interruptor, la hora
      // del aviso): al cerrar, la fila vuelve a leer en qué quedó.
      const ahora = releer?.();
      if (ahora) {
        linea.textContent = ahora.estado;
        nodo.classList.toggle('ajuste--alerta', ahora.alerta);
      }
      return;
    }
    abierta = id;
    // De a una: con dos abiertas la pantalla vuelve a ser la tira larga.
    // En toda la pantalla, no sólo en su grupo.
    for (const otra of nodo.closest('.ajustes')?.querySelectorAll('details.ajuste[open]') || []) {
      if (otra !== nodo) otra.open = false;
    }
    // Al cerrarse una de arriba, ésta sube y puede quedar fuera de la vista.
    if (nodo.getBoundingClientRect().top < 0) nodo.scrollIntoView({ block: 'start' });
  });
  return nodo;
}

/** Una explicación que no hace falta leer cada vez: plegada, a un toque. */
function masInfo(titulo, ...contenido) {
  return el('details', { class: 'mas-info' },
    el('summary', { class: 'hint', text: titulo }),
    el('div', { class: 'mas-info__cuerpo' }, contenido));
}

export function render({ navigate }) {
  const data = getData();
  const state = getState();

  // Lo que hay adentro de cada sección. Son funciones para que sólo se arme
  // lo que este dispositivo muestra.
  const contenido = {
    metas: () => [
      el('p', { class: 'hint', text: 'Cumplir la meta de una actividad son 100 XP. Tocá una para cambiarla.' }),
      el('div', { class: 'list' }, data.activities.map((a) => el('button', {
        class: 'row', style: 'width:100%;text-align:left',
        onClick: () => editActivity(a, navigate),
      },
        el('span', { style: 'font-size:1.3rem', text: a.icon }),
        el('div', { class: 'row__main' },
          el('div', { text: a.name }),
          el('div', { class: 'row__sub', text: `${formatValue(a.goal, a.unit)} · ${a.streakMode === 'weekly' ? `${a.weeklyTarget}× por semana` : scheduleLabel(a.days)}` })),
        el('span', { class: 'muted', text: '✎' })))),
      el('button', { class: 'btn btn--block', onClick: () => editActivity(null, navigate) }, '+ Agregar actividad'),
    ],
    gimnasio: () => tarjetaDeBarra(navigate, data),
    libres: () => tarjetaDePausas(navigate),
    cuerpo: () => tarjetaDeCuerpo(navigate, data),
    calorias: () => tarjetaDeFase(navigate, data),
    pasos: () => [
      // Adentro de la app de Android los pasos llegan solos por Health Connect.
      enApp() ? tarjetaNativa(navigate) : null,
      tarjetaDeImportarPasos(navigate),
    ],
    aviso: () => tarjetaDeAviso(navigate),
    widget: () => tarjetaDelWidget(),
    escritorio: () => tarjetaDelEscritorio(navigate, data),
    aspecto: () => selectorDeTema(navigate),
    preferencias: () => el('div', { class: 'card' },
      toggle('Sonidos', 'Efectos al sumar XP y subir de nivel.', data.settings.sound, (v) => updateSettings({ sound: v })),
      toggle('Celebraciones', 'Confeti y pantalla al subir de nivel.', data.settings.celebrate !== false, (v) => updateSettings({ celebrate: v }))),
    datos: () => tarjetaDeDatos(navigate),
  };

  const disponible = { puedeAvisar: puedeAvisar(), enApp: enApp() };
  const leerEstados = () => estadoDeSecciones(getData(), {
    hoy: todayKey(),
    diasSinCopia: diasSinBackup(),
    copiaVencida: backupVencido(),
    enApp: enApp(),
    widgetListo: widgetPuesto(),
    origenDePasos: nombreDelOrigen(),
    aviso: disponible.puedeAvisar ? estadoDelAviso() : null,
  });
  const estados = leerEstados();

  const root = el('div', { class: 'ajustes' });
  for (const grupo of GRUPOS) {
    const visibles = grupo.secciones.filter((sec) => !sec.soloSi || disponible[sec.soloSi]);
    if (!visibles.length) continue;
    root.append(el('div', { class: 'section-title' }, el('h2', { text: grupo.titulo })));
    root.append(el('div', { class: 'ajustes__grupo' },
      visibles.map((sec) => seccion(sec, estados[sec.id], contenido[sec.id](), () => leerEstados()[sec.id]))));
  }

  root.append(pieDeVersion(state, data));
  return root;
}

/** Estatura y fórmula: lo que alimenta el cálculo de grasa, agua y calorías. */
function tarjetaDeCuerpo(navigate, data) {
  const estatura = el('input', { type: 'number', min: '100', max: '230', step: '0.5', value: String(data.settings.height || 160) });
  const formula = el('select', {},
    el('option', { value: '3', selected: (data.settings.bodyFormula || '3') === '3' }, 'Cintura, cuello y estatura'),
    el('option', { value: '4', selected: data.settings.bodyFormula === '4' }, 'Cintura, cuello, cadera y estatura'));
  const guardarPerfil = () => {
    updateSettings({ height: Math.max(100, Number(estatura.value) || 160), bodyFormula: formula.value });
    navigate();
    toast('✅', 'Perfil actualizado.');
  };
  estatura.addEventListener('change', guardarPerfil);
  formula.addEventListener('change', guardarPerfil);
  const linea = bodySummary(
    { weight: data.settings.weight, waist: data.settings.waist, neck: data.settings.neck, hip: data.settings.hip },
    data.settings,
  );
  return el('div', { class: 'card' },
    el('div', { class: 'field' }, el('label', { text: 'Estatura (cm)' }), estatura),
    el('div', { class: 'field' }, el('label', { text: 'Fórmula de grasa corporal' }), formula),
    linea.fatPct != null
      ? el('p', { class: 'hint' },
          `Línea de base: ${formatNumber(linea.waist)} cm de cintura y ${formatNumber(linea.neck)} de cuello con ${formatNumber(linea.weight)} kg dan ` +
          `${formatNumber(linea.fatPct)}% de grasa (${formatNumber(linea.mass.fat)} kg) y ${formatNumber(linea.mass.lean)} kg de masa magra.`)
      : null,
    el('p', { class: 'hint', style: 'margin-top:8px' },
      `Con ${formatNumber(data.settings.weight || 61.5)} kg la meta de agua es ${formatValue(waterGoalMl(data.settings.weight || 61.5), 'ml')} por día y se actualiza sola cada vez que te medís.`),
    masInfo('Cómo se calcula la grasa',
      el('p', { class: 'hint' },
        'Método de circunferencias de la Marina de EE.UU. La versión de 3 medidas es la que se usa para hombres; la de 4, que suma la cadera, para mujeres.')));
}

/** Traer los pasos de la exportación de Samsung Health. */
function tarjetaDeImportarPasos(navigate) {
  return el('div', { class: 'card' },
    el('ol', { class: 'hint', style: 'margin:0;padding-left:18px;line-height:1.7' },
      el('li', {}, 'Samsung Health → ⚙ Ajustes → ', el('b', {}, 'Descargar datos personales'), '.'),
      el('li', {}, 'Elegí acá el ', el('b', {}, 'ZIP tal cual te llega'), ': la app busca sola el archivo de pasos adentro. (También acepta un CSV suelto.)')),
    el('div', { class: 'btn-row', style: 'margin-top:12px' },
      el('button', { class: 'btn btn--primary', style: estiloDeBoton('#34d399'), onClick: () => importarPasos(navigate) }, '⬆ Importar pasos (ZIP o CSV)')),
    masInfo('Por qué hay que importarlos',
      el('p', { class: 'hint' },
        'Samsung Health no tiene una conexión en vivo para aplicaciones web: su SDK es solo para apps Android del programa de socios, y Health Connect no se puede leer desde el navegador. Lo que sí funciona es traer los datos de su exportación oficial, que podés repetir cuando quieras.'),
      el('p', { class: 'hint', style: 'margin-top:8px' },
        'Para una caminata suelta hay otro camino, sin esperar la exportación: el ',
        el('b', {}, 'modo caminata'), ' en la pantalla de Pasos cuenta con el acelerómetro del teléfono ',
        'mientras tenés la app abierta. Sirve para la caminata del día, no para el total: ',
        'el navegador no recibe el sensor con la pantalla apagada.')));
}

/** La copia de seguridad, importar, el CSV y borrar todo. */
function tarjetaDeDatos(navigate) {
  const dias = diasSinBackup();
  const copia = dias === null ? null
    : !backupVencido()
      ? el('p', { class: 'hint', style: 'color:var(--ok)' },
        dias === 0 ? '✓ Copia de seguridad hecha hoy.' : `✓ Última copia hace ${dias} ${dias === 1 ? 'día' : 'días'}.`)
      : el('div', { class: 'row', style: 'border-color:color-mix(in srgb, var(--danger) 45%, var(--line));background:rgba(251,113,133,.08);margin-bottom:10px' },
        el('span', { style: 'font-size:1.3rem' }, '⚠️'),
        el('div', { class: 'row__main' },
          el('div', { style: 'font-weight:650', text: dias === Infinity ? 'Nunca exportaste tu progreso' : `Hace ${dias} días que no exportás` }),
          el('div', { class: 'row__sub', text: 'Si se borran los datos de este navegador, se pierde todo.' })));
  return el('div', { class: 'card' },
    copia,
    el('p', { class: 'hint' }, 'Todo se guarda solamente en este dispositivo, en el navegador. Exportá de vez en cuando para no perder el progreso si borrás los datos del navegador o cambiás de teléfono.'),
    // La copia automática va a Descargas, que está en el mismo teléfono: te
    // salva de borrar la app, no de perderlo. Esto la saca de acá adentro.
    puedeCompartir()
      ? el('p', { class: 'hint', style: 'margin-top:8px' },
          'La copia automática queda en Descargas, en este mismo teléfono. ',
          'Mandala a Drive o al chat de vos mismo y deja de depender de un solo aparato.')
      : null,
    el('div', { class: 'btn-row', style: 'margin-top:12px' },
      el('button', { class: 'btn', onClick: doExport }, '⬇ Exportar'),
      puedeCompartir() ? el('button', { class: 'btn', onClick: doCompartir }, '📤 Mandar') : null,
      el('button', { class: 'btn', onClick: () => doImport(navigate) }, '⬆ Importar'),
      el('button', { class: 'btn', onClick: doExportCsv }, '📊 CSV')),
    // Aparte y abajo: no puede quedar al lado de "Exportar" como un botón más.
    el('div', { class: 'btn-row', style: 'margin-top:16px' },
      el('button', { class: 'btn btn--danger', onClick: () => doReset(navigate) }, 'Borrar todo')));
}

/**
 * Qué versión tenés puesta.
 *
 * Con la app instalada de costado y un APK nuevo cada vez, "¿tenés el build
 * con el arreglo?" no se podía contestar mirando la pantalla.
 *
 * El origen va al lado del número porque sin eso el número engaña: con
 * conexión la app carga la web, que puede ser más nueva que el APK; la copia
 * que el APK trae es la que se usa cuando la red falla, y esa sí es
 * exactamente de esta versión.
 */
function pieDeVersion(state, data) {
  const v = versionNativa();
  const lineas = [];

  lineas.push(v
    ? `Rutina ${v.nombre} · build ${v.codigo} · ${v.offline ? 'copia del APK' : 'en línea'}`
    : 'Rutina · web');
  lineas.push(`${state.activities.length} disciplinas · ${plural(Object.keys(data.entries).length, 'día registrado', 'días registrados')}`);
  if (v?.telefono) lineas.push(`Android ${versionDeAndroid(v.android)} · ${v.telefono}`);
  if (v?.offline) lineas.push('Sin conexión: esto es lo que el APK trajo adentro.');

  return el('p', { class: 'hint', style: 'margin-top:18px;text-align:center' },
    lineas.map((t, i) => el('div', { text: t, style: i === 0 ? 'font-weight:650' : '' })));
}

function toggle(label, hint, checked, onChange) {
  const input = el('input', { type: 'checkbox', checked, role: 'switch', 'aria-label': label });
  input.addEventListener('change', () => onChange(input.checked));
  return el('label', { class: 'switch' },
    el('div', {}, el('div', { class: 'switch__label', text: label }), el('div', { class: 'switch__hint', text: hint })),
    input);
}

function editActivity(activity, navigate) {
  const isNew = !activity;
  const a = activity || { name: '', icon: '🎯', color: '#22d3ee', unit: 'min', goal: 30, step: 5, streakMode: 'daily', weeklyTarget: 3 };
  const f = {};
  const field = (key, label, attrs = {}) => {
    f[key] = el('input', { value: a[key] ?? '', ...attrs });
    return el('div', { class: 'field' }, el('label', { text: label }), f[key]);
  };

  const mode = el('select', {},
    el('option', { value: 'daily', selected: a.streakMode !== 'weekly' }, 'Todos los días'),
    el('option', { value: 'weekly', selected: a.streakMode === 'weekly' }, 'X veces por semana'));
  const weeklyTarget = el('input', { type: 'number', min: '1', max: '7', value: String(a.weeklyTarget || 3) });
  const weeklyField = el('div', { class: 'field', style: a.streakMode === 'weekly' ? '' : 'display:none' },
    el('label', { text: 'Veces por semana' }), weeklyTarget);
  mode.addEventListener('change', () => { weeklyField.style.display = mode.value === 'weekly' ? '' : 'none'; });

  // Días en que toca: los libres no rompen la racha.
  const diasSel = new Set(a.days || []);
  const diaBtns = [1, 2, 3, 4, 5, 6, 0].map((d) => {
    const btn = el('button', {
      type: 'button', class: `presets-day${diasSel.has(d) ? ' is-active' : ''}`,
      style: `--c:${colorDe(a)}`, 'aria-pressed': diasSel.has(d) ? 'true' : 'false',
      onClick: () => {
        if (diasSel.has(d)) diasSel.delete(d); else diasSel.add(d);
        btn.classList.toggle('is-active', diasSel.has(d));
        btn.setAttribute('aria-pressed', diasSel.has(d) ? 'true' : 'false');
      },
    }, weekdayShort(d));
    return btn;
  });
  const diasField = el('div', { class: 'field' },
    el('label', { text: 'Días en que toca' }),
    el('div', { class: 'presets' }, diaBtns),
    el('p', { class: 'hint' }, 'Sin ninguno marcado se espera todos los días. Los días libres no rompen la racha, y si hacés de más igual suma.'));

  const body = el('div', {},
    el('p', { class: 'hint', style: 'margin-bottom:12px' }, 'La meta es la vara de 100 XP: si la subís, cada registro rinde menos; si la bajás, rinde más. Tu XP acumulada se recalcula sola.'),
    el('div', { class: 'field-row' },
      field('icon', 'Emoji', { maxlength: '4' }),
      field('color', 'Color', { type: 'color' })),
    field('name', 'Nombre'),
    el('div', { class: 'field-row' },
      field('goal', 'Meta diaria', { type: 'number', min: '1', step: 'any', inputmode: 'decimal' }),
      field('unit', 'Unidad')),
    el('div', { class: 'field' }, el('label', { text: 'Frecuencia esperada' }), mode),
    weeklyField,
    diasField,
    el('div', { class: 'btn-row' },
      el('button', { class: 'btn btn--primary btn--block', onClick: save }, isNew ? 'Crear actividad' : 'Guardar'),
      !isNew && !['datos', 'piano', 'gym', 'muaythai', 'pasos', 'duolingo', 'substack'].includes(a.id)
        ? el('button', { class: 'btn btn--danger', onClick: () => { removeActivity(a.id); closeSheet(); navigate(); } }, 'Eliminar')
        : null));

  function save() {
    const patch = {
      name: f.name.value.trim() || a.name || 'Nueva actividad',
      icon: f.icon.value.trim() || '🎯',
      color: f.color.value || a.color,
      unit: f.unit.value.trim() || 'min',
      goal: Math.max(1, Number(f.goal.value) || 1),
      streakMode: mode.value,
      weeklyTarget: Math.max(1, Number(weeklyTarget.value) || 1),
      days: [...diasSel].sort(),
    };
    if (isNew) addActivity(patch);
    else updateActivity(a.id, patch);
    closeSheet();
    navigate();
    toast('✅', isNew ? 'Actividad creada.' : 'Meta actualizada.');
  }

  openSheet(isNew ? 'Nueva actividad' : `Editar ${a.name}`, body);
}

/** Importa pasos de uno o más CSV, mostrando antes qué va a cambiar. */
function importarPasos(navigate) {
  const input = el('input', { type: 'file', accept: '.zip,.csv,text/csv,application/zip', multiple: true });
  input.addEventListener('change', async () => {
    const archivos = [...(input.files || [])];
    if (!archivos.length) return;

    const porDia = new Map();
    const errores = [];
    let descartadas = 0;
    /** Un ZIP puede traer varios CSV; un CSV suelto es uno solo. */
    async function textosDe(archivo) {
      if (!/\.zip$/i.test(archivo.name)) return [{ name: archivo.name, text: await archivo.text() }];
      const buffer = await archivo.arrayBuffer();
      // Primero se eligen los nombres y recién después se descomprime: un
      // export trae miles de archivos y no tiene sentido abrirlos todos.
      const nombres = listarEntradas(buffer).filter((e) => !e.name.endsWith('/')).map((e) => e.name);
      const elegidos = new Set(elegirArchivosDePasos(nombres));
      if (!elegidos.size) throw new Error('no encontré ningún archivo de pasos adentro del ZIP');
      return extraerTextos(buffer, (n) => elegidos.has(n));
    }

    for (const archivo of archivos) {
      try {
        for (const { name, text } of await textosDe(archivo)) {
          const r = parseStepsCsv(text);
          if (r.error) { errores.push(`${name.split('/').pop()}: ${r.error}`); continue; }
          descartadas += r.skipped;
          for (const { date, steps } of r.days) porDia.set(date, Math.max(porDia.get(date) || 0, steps));
        }
      } catch (err) {
        errores.push(`${archivo.name}: ${err.message}`);
      }
    }

    const dias = [...porDia.entries()].map(([date, steps]) => ({ date, steps }))
      .sort((a, b) => a.date.localeCompare(b.date));
    if (!dias.length) {
      openSheet('No se pudo importar', el('div', {},
        el('p', { class: 'hint' }, errores.join(' · ') || 'No encontré días con pasos en esos archivos.'),
        el('button', { class: 'btn btn--block', style: 'margin-top:14px', onClick: closeSheet }, 'Entendido')));
      return;
    }

    const cambios = diffSteps(dias, getData().entries);
    const muestra = dias.length > 6 ? [...dias.slice(0, 3), null, ...dias.slice(-3)] : dias;
    openSheet('Revisá antes de importar', el('div', {},
      el('div', { class: 'stat-grid' },
        stat(cambios.total, 'Días'),
        stat(cambios.nuevos, 'Nuevos'),
        stat(cambios.cambiados, 'Se pisan'),
        stat(cambios.iguales, 'Ya estaban')),
      el('div', { class: 'section-title' },
        el('h2', { text: 'Qué se va a cargar' }),
        el('small', { text: `${shortDate(dias[0].date)} – ${shortDate(dias[dias.length - 1].date)}` })),
      el('div', { class: 'list' }, muestra.map((d) => d === null
        ? el('div', { class: 'row', style: 'justify-content:center;color:var(--muted)' }, '⋯')
        : el('div', { class: 'row' },
            el('div', { class: 'row__main', text: shortDate(d.date) }),
            el('div', { class: 'row__value', text: formatNumber(d.steps) })))),
      descartadas ? el('p', { class: 'hint', style: 'margin-top:10px', text: `Se descartaron ${descartadas} filas que no tenían fecha o número de pasos válidos.` }) : null,
      errores.length ? el('p', { class: 'hint', style: 'margin-top:10px;color:var(--danger)', text: errores.join(' · ') }) : null,
      cambios.cambiados
        ? el('p', { class: 'hint', style: 'margin-top:10px' }, `Ojo: ${cambios.cambiados} ${cambios.cambiados === 1 ? 'día ya tenía' : 'días ya tenían'} pasos cargados a mano y se van a reemplazar por los de Samsung Health.`)
        : null,
      el('div', { class: 'btn-row', style: 'margin-top:16px' },
        el('button', { class: 'btn btn--primary btn--block', style: estiloDeBoton('#34d399'),
          onClick: () => {
            bulkSetEntries('pasos', dias.map((d) => ({ date: d.date, value: d.steps, source: 'samsung-health' })));
            closeSheet();
            navigate();
            toast('👟', `<b>${cambios.total} días</b> de pasos importados.`, 4000);
          } }, `Importar ${cambios.total} días`),
        el('button', { class: 'btn', onClick: closeSheet }, 'Cancelar'))));
  });
  input.click();
}

/**
 * Qué hacer con el gasto del día.
 *
 * La app calcula cuánto gastás; lo que hagas con ese número es tuyo. Por eso
 * el gasto se muestra siempre y la fase sólo lo corre: nadie quiere que una
 * app le decida un déficit por su cuenta.
 */
function tarjetaDeFase(navigate, data) {
  const actual = faseDe(data.settings);
  const opciones = Object.entries(FASES).map(([id, f]) => {
    const b = el('button', {
      class: 'segmento__opcion', type: 'button', role: 'radio',
      'aria-checked': String(id === actual),
      onClick: () => { updateSettings({ fase: id }); navigate?.(); },
      text: f.nombre,
    });
    return b;
  });

  return el('div', { class: 'card' },
    el('div', {
      // Con cuatro opciones no entran los nombres en una fila de teléfono:
      // "Ganar músculo" y "Bajar grasa" se parten al medio. En grilla de dos
      // columnas entran enteros y se siguen leyendo de más a menos comida.
      class: `segmento${opciones.length > 3 ? ' segmento--grilla' : ''}`,
      role: 'radiogroup', 'aria-label': 'Qué hacés con el gasto',
      style: '--c:#34d399',
    }, opciones),
    el('p', { class: 'hint', style: 'margin-top:10px', text: FASES[actual].nota }),
    camposDeComidaFija(data),
    masInfo('De dónde sale el gasto',
      el('p', { class: 'hint' },
        'El gasto sale de tu masa magra y de lo que entrenás, no de un multiplicador. ',
        'Los METs de cada actividad son referencias, no mediciones tuyas: ubican, no deciden decimales.')));
}

/**
 * Las barras.
 *
 * En el gimnasio se cargan discos de a pares y se piensa en "20 por lado";
 * el total con la barra adentro había que sumarlo de cabeza en cada serie.
 * Acá se dice una vez con qué barra se hace cada ejercicio, y desde ahí el
 * registrador pide el peso por lado y suma solo.
 *
 * La tarjeta sólo cuenta qué está marcado; el panel aparte es donde se marca,
 * porque es algo que se hace una vez por barra y no un ajuste de todos los días.
 */
function tarjetaDeBarra(navigate, data) {
  const candidatos = candidatosDeBarra(data);
  const marcados = candidatos.filter((c) => c.barra !== null);
  // Agrupado por barra: repetir "barra de 15 kg" detrás de cada ejercicio es
  // decir tres veces lo mismo.
  const porBarra = new Map();
  for (const c of marcados) porBarra.set(c.barra, [...(porBarra.get(c.barra) || []), c.nombre]);
  // Lo que la rutina sabe que es de barra y todavía no tiene una: sin eso,
  // "marqué tres" no dice si terminaste o si te faltan cinco.
  const faltan = candidatos.filter((c) => c.deBarra && c.barra === null).map((c) => c.nombre);
  const estado = [
    ...[...porBarra].map(([kg, nombres]) => `Con barra de ${formatNumber(kg)} kg: ${enLista(nombres)}.`),
    !marcados.length ? 'Todavía no marcaste ninguna: en todos los ejercicios se anota el total.' : null,
    faltan.length ? `${marcados.length ? 'Falta' : 'Para marcar'}: ${enLista(faltan)}.` : null,
  ].filter(Boolean).join(' ');
  return el('div', { class: 'card' },
    el('p', { class: 'hint' },
      'Decí con qué barra hacés cada ejercicio y cuánto pesa. Desde ahí, al registrar cargás el peso que hay de cada lado y la barra la suma la app.'),
    el('p', { class: 'hint', style: 'margin-top:8px', text: estado }),
    el('div', { class: 'btn-row', style: 'margin-top:12px' },
      el('button', { class: 'btn', type: 'button', onClick: () => misBarras(navigate) }, '🏋️ Mis barras')));
}

function misBarras(navigate) {
  const candidatos = candidatosDeBarra(getData());
  // Nada arranca tildado, ni lo ya marcado. En un gimnasio hay varias barras
  // —la del rack, la corta, la EZ— y cada pasada es UNA: su peso y sus
  // ejercicios. Si lo ya marcado viniera tildado, al cargar la segunda barra
  // se llevaría puestos los ejercicios de la primera. Y qué se hace con cada
  // barra lo decís vos: el nombre no alcanza para saberlo.
  const elegidos = new Set();
  const gimnasio = getData().activities.find((a) => a.kind === 'gym');
  const color = gimnasio ? colorDe(gimnasio) : '#fb7185';

  const peso = el('input', {
    type: 'number', inputmode: 'decimal', step: '0.5',
    min: String(BARRA_MIN), max: String(BARRA_MAX),
    placeholder: String(BARRA_ASUMIDA), value: '',
    'aria-label': 'Cuánto pesa esta barra, en kilos',
  });
  // Lo único que toca registros viejos, y por eso va plegado y vacío: sólo
  // hace falta si el total lo venías sumando con una barra que no era.
  const antes = el('input', {
    type: 'number', inputmode: 'decimal', step: '0.5',
    min: String(BARRA_MIN), max: String(BARRA_MAX), value: '',
    'aria-label': 'Con cuántos kilos de barra venías sumando',
  });
  const valorDeAntes = () => (barraValida(antes.value) ? Number(antes.value) : undefined);

  const resumen = el('div', { 'aria-live': 'polite', style: 'margin-top:12px' });
  const reabrir = () => { navigate?.(); misBarras(navigate); };
  const aplicar = el('button', {
    class: 'btn btn--primary', type: 'button', style: estiloDeBoton(color),
    onClick: () => {
      const hecho = marcarBarra([...elegidos], Number(peso.value), valorDeAntes());
      // El panel vuelve a abrirse limpio en vez de cerrarse: si hay otra
      // barra, se carga a continuación, y lo recién marcado ya figura.
      reabrir();
      toast('🏋️', `${hecho.series > 0 ? `${plural(hecho.series, 'serie corregida', 'series corregidas')}. ` : ''}Listo: en ${hecho.marcados === 1 ? 'ese ejercicio' : 'esos ejercicios'} cargás el peso por lado. Si usás otra barra, marcala ahora.`, 5000);
    },
  }, 'Guardar');

  const kilos = (n) => `${formatNumber(n)} kg`;
  const lado = (total, barra) => {
    const l = aLado(total, barra);
    return l === null ? null : `${formatPreciso(l, 3)} por lado`;
  };
  const filas = candidatos.map((c) => {
    const caja = el('input', { type: 'checkbox', checked: elegidos.has(c.clave) });
    const sub = el('div', { class: 'row__sub' });
    caja.addEventListener('change', () => {
      if (caja.checked) elegidos.add(c.clave); else elegidos.delete(c.clave);
      pintar();
    });
    const quitar = c.barra !== null
      ? el('button', {
        class: 'icon-btn', type: 'button', 'aria-label': `Quitar la barra de ${c.nombre}`,
        onClick: (e) => {
          e.preventDefault();
          const hecho = desmarcarBarra([c.clave]);
          reabrir();
          toast('↩', `${c.nombre} vuelve a anotarse por total.${hecho.series > 0 ? ` ${plural(hecho.series, 'serie vuelve', 'series vuelven')} a como ${hecho.series === 1 ? 'estaba' : 'estaban'}.` : ''}`, 4500);
        },
      }, '✕')
      : null;
    return {
      c, sub, caja,
      nodo: el('label', { class: 'row elegir', style: `--c:${color}` },
        caja,
        el('div', { class: 'row__main' }, el('div', { text: c.nombre }), sub),
        quitar),
    };
  });

  // Arriba, los que la rutina sabe que son de barra (y lo que ya marcaste,
  // sea lo que sea); el resto, plegado.
  const deBarra = filas.filter((f) => f.c.deBarra || f.c.barra !== null);
  const otros = filas.filter((f) => !deBarra.includes(f));
  const sinMarcar = deBarra.filter((f) => f.c.barra === null);

  function pintar() {
    const escrito = peso.value.trim() !== '';
    const valido = barraValida(peso.value);
    const kg = Number(peso.value);
    const p = valido && elegidos.size ? previaDeMarcarBarra([...elegidos], kg, valorDeAntes()) : null;
    const cambios = new Map((p?.filas || []).map((f) => [f.clave, f]));

    for (const { c, sub } of filas) {
      const f = cambios.get(c.clave);
      const tildado = valido && elegidos.has(c.clave);
      if (f) {
        // Hay registros que cambian: se muestra el antes y el después, y
        // cuánto queda por lado, que es lo que se puede comprobar de memoria.
        const nuevo = c.ultimo + f.delta;
        sub.textContent = `Última vez: ${kilos(c.ultimo)} → ${kilos(nuevo)}${lado(nuevo, kg) ? ` = ${lado(nuevo, kg)}` : ''} · ${plural(f.series, 'serie cambia', 'series cambian')}`;
      } else if (!c.ultimo) {
        // Está en la rutina pero todavía no lo anotaste con peso.
        sub.textContent = c.barra !== null ? `✓ Barra de ${kilos(c.barra)}` : 'Todavía sin registros';
      } else if (tildado) {
        // La cuenta a la vista: si el lado no es lo que cargás, la barra o
        // el ejercicio están mal puestos, y se ve antes de guardar.
        sub.textContent = lado(c.ultimo, kg)
          ? `Última vez: ${kilos(c.ultimo)} = ${lado(c.ultimo, kg)}`
          : `Última vez: ${kilos(c.ultimo)}, menos que esta barra sola`;
      } else if (c.barra !== null) {
        sub.textContent = `✓ Barra de ${kilos(c.barra)}${lado(c.ultimo, c.barra) ? ` · última vez ${lado(c.ultimo, c.barra)}` : ''}`;
      } else {
        sub.textContent = `Última vez: ${kilos(c.ultimo)} · ${plural(c.sesiones, 'sesión', 'sesiones')}`;
      }
    }

    const lineas = [];
    if (!escrito) lineas.push('Poné cuánto pesa esta barra.');
    else if (!valido) lineas.push(`Una barra pesa entre ${BARRA_MIN} y ${BARRA_MAX} kg.`);
    else if (!elegidos.size) lineas.push('Tildá lo que hacés con esta barra.');
    else if (!p.series && !p.marcados) lineas.push(`Eso ya está marcado con una barra de ${kilos(p.kg)}.`);
    else if (!p.series) {
      lineas.push(`Lo que ya anotaste no cambia. Desde ahora, en ${p.marcados === 1 ? 'ese ejercicio' : 'esos ejercicios'} cargás el peso de cada lado y la app suma los ${kilos(p.kg)} de la barra.`);
      lineas.push('Fijate que el "por lado" de cada uno sea lo que cargás: si no coincide, la barra no es esa.');
    } else {
      lineas.push(`${plural(p.series, 'serie cambia', 'series cambian')} de peso, en ${plural(p.sesiones, 'sesión', 'sesiones')}: los discos son los mismos y cambia la barra. No cambia ninguna serie, repetición ni meta: lo que estaba cumplido sigue cumplido.`);
      lineas.push(p.xpDespues !== p.xpAntes
        ? `Los récords se vuelven a decidir con el peso real, y eso mueve cuáles días fueron récord: la XP de gimnasio pasa de ${formatNumber(p.xpAntes)} a ${formatNumber(p.xpDespues)}.`
        : 'Los récords y el nivel de fuerza se recalculan con el peso real. La XP no cambia.');
      if (p.nivelDespues !== p.nivelAntes) lineas.push(`Tu nivel general pasa de ${p.nivelAntes} a ${p.nivelDespues}.`);
      if (p.sinTocar) lineas.push(`${plural(p.sinTocar, 'serie queda', 'series quedan')} como ${p.sinTocar === 1 ? 'está' : 'están'}: sin peso anotado, o tan ${p.sinTocar === 1 ? 'liviana' : 'livianas'} que no ${p.sinTocar === 1 ? 'pudo' : 'pudieron'} incluir la barra.`);
      lineas.push('Se deshace con la ✕ de cada ejercicio.');
    }
    resumen.replaceChildren(...lineas.map((t, i) => el('p', { class: 'hint', style: i ? 'margin-top:6px' : '', text: t })));
    aplicar.disabled = !(p && (p.series > 0 || p.marcados > 0));
  }
  peso.addEventListener('input', pintar);
  antes.addEventListener('input', pintar);
  pintar();

  const cuerpo = el('div', {},
    el('p', { class: 'hint', style: 'margin-bottom:12px' },
      'De a una barra por vez: cuánto pesa y qué hacés con ella. Si usás varias —la del rack, la corta, la EZ—, guardás una y el panel queda abierto para la siguiente.'),
    el('div', { class: 'field' }, el('label', { text: 'Esta barra pesa (kg)' }), peso),
    el('p', { class: 'hint' },
      'La olímpica larga, de 2,2 m, pesa 20 kg y la de 2 m, 15. Las más cortas o finas varían mucho: lo seguro es pesarlas o preguntar en el gimnasio.'),
    el('div', { class: 'section-title', style: 'margin-top:14px' },
      el('h2', { text: 'Qué hacés con esta barra' }),
      sinMarcar.length > 1
        ? el('button', {
          class: 'btn btn--ghost', type: 'button',
          style: 'min-height:30px;padding:0 10px;font-size:.76rem;white-space:nowrap;flex:0 0 auto',
          'aria-label': 'Tildar todas las que faltan marcar',
          onClick: () => {
            for (const f of sinMarcar) { f.caja.checked = true; elegidos.add(f.c.clave); }
            pintar();
          },
        }, 'Tildar todas')
        : null),
    el('div', { class: 'list' }, deBarra.map((f) => f.nodo)),
    // Lo demás —poleas, máquinas— no lleva barra. Queda a mano por si la
    // rutina cambia o hacés algo que la app no conoce.
    otros.length
      ? el('details', { style: 'margin-top:10px' },
        el('summary', { class: 'hint', style: 'cursor:pointer', text: `Otro ejercicio (${otros.length})` }),
        el('div', { class: 'list', style: 'margin-top:8px' }, otros.map((f) => f.nodo)))
      : null,
    el('details', { style: 'margin-top:14px' },
      el('summary', { class: 'hint', style: 'cursor:pointer', text: '¿La venías sumando con otro peso?' }),
      el('p', { class: 'hint', style: 'margin:8px 0' },
        'Sólo si los totales que anotaste los sumabas con una barra que no era: por ejemplo, la contabas como 20 y pesa 15. En ese caso los totales viejos están corridos y se corrigen: los discos no cambian. Si sumabas con el peso de arriba, dejalo vacío.'),
      el('div', { class: 'field' }, el('label', { text: 'La venía contando como (kg)' }), antes)),
    resumen,
    el('div', { class: 'btn-row', style: 'margin-top:16px' },
      el('button', { class: 'btn', type: 'button', onClick: closeSheet }, 'Listo'),
      aplicar));

  openSheet('Mis barras', cuerpo);
}

/**
 * Lo que comés todos los días sin pensarlo.
 *
 * No es registrar comida: es una constante, como tu estatura. Con esto
 * cargado, la pantalla principal deja de decirte cuánto gastás y pasa a
 * decirte lo único sobre lo que decidís: cuánto te queda para la comida
 * variable.
 */
function camposDeComidaFija(data) {
  const num = (clave, valor) => el('input', {
    type: 'number', inputmode: 'numeric', min: '0', step: '1', value: valor || '',
    placeholder: '0',
    onChange: (e) => updateSettings({ [clave]: Math.max(0, Number(e.target.value) || 0) }),
  });
  return el('div', { style: 'margin-top:14px' },
    el('div', { class: 'field-row' },
      el('div', { class: 'field' },
        el('label', { text: 'Comidas fijas (kcal)' }),
        num('fijoKcal', data.settings?.fijoKcal)),
      el('div', { class: 'field' },
        el('label', { text: 'Y su proteína (g)' }),
        num('fijoProteina', data.settings?.fijoProteina))),
    el('p', { class: 'hint', style: 'margin-top:-4px' },
      'Lo que comés todos los días sin decidirlo: desayuno, meriendas, lo de la noche. ',
      'Cargado una vez, Hoy te muestra lo que te queda para la comida variable en vez del gasto total. ',
      'Vacío, te muestra el objetivo del día entero.'));
}

/**
 * El aviso de lo que falta hoy.
 *
 * La app sabía desde siempre qué racha se te corta esta noche y no te lo
 * podía decir: ese dato existía sólo si abrías la app, justo lo que no hacés
 * el día que te la olvidás.
 */
function tarjetaDeAviso(navigate) {
  const estado = estadoDelAviso();
  if (!estado) return el('div', {});
  const activo = !!estado.activo;
  const hora = `${String(estado.hora ?? 19).padStart(2, '0')}:${String(estado.minuto ?? 0).padStart(2, '0')}`;

  const card = el('div', { class: 'card' },
    toggle('Avisarme lo que falta', 'Una notificación por día, sólo si queda algo sin hacer.',
      activo, (v) => {
        const [h, m] = hora.split(':');
        programarAviso({ activo: v, hora: Number(h), minuto: Number(m) });
        navigate();
      }));

  if (activo) {
    card.append(el('div', { class: 'field', style: 'margin-top:12px;margin-bottom:0' },
      el('label', { text: 'A qué hora' }),
      el('input', {
        type: 'time', value: hora,
        onChange: (e) => {
          const [h, m] = (e.target.value || '19:00').split(':');
          programarAviso({ activo: true, hora: Number(h), minuto: Number(m) });
        },
      })));
    card.append(el('p', { class: 'hint', style: 'margin-top:8px' },
      'Si a esa hora ya cerraste el día, no suena. Y cuando hay una racha en juego ',
      'el aviso la nombra, en vez de decirte que "falta algo".'));
  }

  if (estado.permiso === false) {
    card.append(el('p', { class: 'hint', style: 'margin-top:8px;color:var(--gold)' },
      '⚠️ El teléfono todavía no tiene permiso para mostrar notificaciones.'));
    card.append(el('button', {
      class: 'btn', style: 'margin-top:8px',
      onClick: () => { pedirPermiso(); setTimeout(navigate, 600); },
    }, 'Dar permiso'));
  }

  return card;
}

/** La copia, fuera del teléfono. */
function doCompartir() {
  const nombre = nombreDeCopiaManual();
  if (compartirArchivo(nombre, exportData())) {
    // Se marca como exportada igual que al guardar: el aviso de los catorce
    // días cuenta copias hechas, no adónde fueron a parar.
    markExported();
    return;
  }
  toast('📤', 'No se pudo abrir el menú de compartir.');
}

function doExport() {
  const nombre = nombreDeCopiaManual();
  // Adentro de la app de Android el blob no descarga nada: lo guarda la app.
  if (guardarArchivo(nombre, exportData())) {
    markExported();
    toast('⬇', 'Copia guardada en Descargas.');
    return;
  }
  const blob = new Blob([exportData()], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const link = el('a', { href: url, download: nombre });
  document.body.append(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
  markExported();
  toast('⬇', 'Copia de seguridad descargada.');
}

function doImport(navigate) {
  const input = el('input', { type: 'file', accept: 'application/json,.json' });
  input.addEventListener('change', async () => {
    const file = input.files?.[0];
    if (!file) return;
    let texto;
    try {
      texto = await file.text();
      parseBackup(texto);
    } catch (err) {
      toast('⚠️', `No se pudo leer el archivo: ${err.message}`, 5000);
      return;
    }
    mostrarPreviaDeImportacion(texto, navigate);
  });
  input.click();
}

/**
 * Antes de tocar nada, qué va a pasar. Fusionar es lo normal —los datos pueden
 * estar repartidos entre la app y el navegador— y reemplazar queda como lo que
 * es: una restauración desde cero.
 */
function mostrarPreviaDeImportacion(texto, navigate) {
  const r = previewMerge(texto);
  const linea = (n, singular, plural_) => (n > 0
    ? el('li', {}, el('b', { text: formatNumber(n) }), ` ${n === 1 ? singular : plural_}`)
    : null);

  const detalle = el('ul', { class: 'hint', style: 'margin:10px 0 0;padding-left:18px;line-height:1.8' },
    linea(r.diasNuevos, 'día que no tenías', 'días que no tenías'),
    linea(r.registrosNuevos, 'registro nuevo en días que ya tenías', 'registros nuevos en días que ya tenías'),
    linea(r.reemplazados, 'registro que el archivo tiene más actualizado', 'registros que el archivo tiene más actualizados'),
    linea(r.actividadesNuevas, 'actividad que no existía acá', 'actividades que no existían acá'));

  // El archivo puede traer corregido el peso de una barra. Eso no suma
  // registros pero sí cambia pesos de acá, y hay que decirlo antes.
  const barra = r.barraAjustadas > 0
    ? el('p', { class: 'hint', style: 'margin-top:10px' },
        `El archivo trae corregido el peso de una barra: ${plural(r.barraAjustadas, 'serie de acá se ajusta', 'series de acá se ajustan')} a esa corrección, para que las dos copias hablen de los mismos kilos.`)
    : null;

  const cuerpo = el('div', {},
    r.total > 0
      ? el('p', { class: 'hint' }, 'Se va a sumar a lo que ya tenés. Nada de lo que está cargado acá se pierde: cuando un registro está en los dos lados, queda el más reciente.')
      : el('p', { class: 'hint' }, barra
        ? 'El archivo no trae registros que no tengas ya.'
        : 'El archivo no trae nada que no tengas ya. Fusionar no va a cambiar nada.'),
    r.total > 0 ? detalle : null,
    barra,
    r.conservados > 0
      ? el('p', { class: 'hint', style: 'margin-top:10px' },
          `${formatNumber(r.conservados)} ${r.conservados === 1 ? 'registro de acá es más nuevo y se queda' : 'registros de acá son más nuevos y se quedan'}.`)
      : null,
    el('div', { class: 'btn-row', style: 'margin-top:16px' },
      el('button', { class: 'btn', onClick: closeSheet }, 'Cancelar'),
      el('button', { class: 'btn btn--primary', style: estiloDeBoton('#34d399'), onClick: () => {
        const res = mergeData(texto);
        closeSheet();
        location.hash = '#/';
        navigate?.();
        toast('⬆', res.total > 0
          ? `Fusionado: ${formatNumber(res.total)} ${res.total === 1 ? 'registro' : 'registros'}.`
          : res.barraAjustadas > 0 ? 'Peso de la barra ajustado.' : 'No había nada nuevo que sumar.');
      } }, 'Fusionar')),
    el('details', { style: 'margin-top:14px' },
      el('summary', { class: 'hint', style: 'cursor:pointer', text: 'O reemplazar todo por el archivo' }),
      el('p', { class: 'hint', style: 'margin-top:8px' },
        'Borra lo que tengas acá y deja exactamente lo que trae el archivo. Sirve para restaurar un teléfono nuevo, no para juntar dos copias.'),
      el('button', { class: 'btn btn--danger', style: 'margin-top:10px', onClick: () => {
        importData(texto);
        closeSheet();
        location.hash = '#/';
        navigate?.();
        toast('⬆', 'Progreso restaurado.');
      } }, 'Reemplazar todo')));

  openSheet('Revisá antes de importar', cuerpo);
}

function doReset(navigate) {
  const body = el('div', {},
    el('p', { class: 'hint' }, 'Se borra todo lo que registraste en la app: XP, niveles, rachas y logros de este dispositivo. No se puede deshacer, así que si no exportaste una copia, hacelo antes. El historial previo a la app (las clases de muay thai desde 2025) se vuelve a cargar, porque no depende de lo que hagas acá.'),
    el('div', { class: 'btn-row', style: 'margin-top:16px' },
      el('button', { class: 'btn btn--block', onClick: () => closeSheet() }, 'Mejor no'),
      el('button', { class: 'btn btn--danger', onClick: () => { resetAll(); closeSheet(); location.hash = '#/'; navigate(); toast('🧹', 'Empezás de cero.'); } }, 'Sí, borrar todo')));
  openSheet('¿Borrar todo el progreso?', body);
}


/**
 * Cómo poner el widget y qué esperar de él. Un widget que nadie sabe que
 * existe es código que no hace nada, y el de la pantalla de bloqueo es el que
 * más explicación necesita porque Android no deja hacer lo obvio.
 */
/** ¿Esta versión del APK trae el widget? */
function widgetPuesto() {
  return typeof window.RutinaNativa?.guardarResumen === 'function';
}

function tarjetaDelWidget() {
  // El título ya lo dice la fila de la sección: acá sólo lo que se hace.
  if (!widgetPuesto()) {
    return el('div', { class: 'card' },
      el('p', { class: 'hint', text: 'Esta versión de la app todavía no lo trae: hace falta reinstalar el APK.' }));
  }
  return el('div', { class: 'card' },
    el('p', { class: 'hint' },
      'Las misiones de hoy, sin abrir la app. Para ponerlo: mantené apretado un espacio vacío de la pantalla de inicio, ',
      'entrá en Widgets, buscá Rutina y arrastralo.'),
    masInfo('Cómo funciona',
      el('p', { class: 'hint' },
        'Tocando una misión se abre la app en esa actividad. Las que se cumplen con un ',
        'número obvio —minutos, agua— traen un ✓ que las marca sin abrir nada: quedan en ',
        'amarillo hasta la próxima vez que entres, que es cuando se registran de verdad ',
        'con la fecha del día en que las tocaste.'),
      el('p', { class: 'hint', style: 'margin-top:8px' },
        'El gimnasio y las mediciones no traen ✓ a propósito: ahí no hay un valor obvio que ',
        'registrar y ponerlo sería inventarte el dato.'),
      el('p', { class: 'hint', style: 'margin-top:8px' },
        'Pasada la medianoche el widget no sabe solo qué toca: muestra "Día nuevo" hasta ',
        'que abras la app una vez.')),
    masInfo('Y en la pantalla de bloqueo',
      el('p', { class: 'hint' },
        'No se pueden poner widgets —Android los sacó en la versión 5— pero en Samsung ',
        'podés elegir Rutina como uno de los dos atajos de abajo, en Ajustes → ',
        'Pantalla de bloqueo → Atajos.')));
}

/**
 * El resumen del día en la computadora: una dirección y nada más.
 *
 * Se guarda sólo si es la de un script de Google con su token. Un error de
 * tipeo no puede mandar tu día a cualquier lado, así que una dirección rara
 * se rechaza en vez de guardarse "para ver si anda".
 */
function tarjetaDelEscritorio(navigate, data) {
  const actual = data.settings.escritorioUrl || '';
  const campo = el('input', {
    type: 'url', value: actual, autocomplete: 'off', spellcheck: 'false',
    placeholder: 'https://script.google.com/macros/s/…/exec?token=…',
  });
  const guardar = () => {
    const url = campo.value.trim();
    if (!direccionValida(url)) {
      toast('⚠️', 'Esa dirección no es la de tu script: tiene que terminar en /exec?token=…');
      return;
    }
    updateSettings({ escritorioUrl: url });
    mandarAhora(getState(), getData().settings);
    navigate();
    toast('🖥️', 'Listo: el resumen de hoy sale para la computadora.');
  };
  const apagar = () => {
    updateSettings({ escritorioUrl: '' });
    navigate();
    toast('🖥️', 'Apagado: el resumen ya no sale del teléfono.');
  };
  const ultimo = estadoEscritorio.ultimoEnvio
    ? `Último envío: ${new Date(estadoEscritorio.ultimoEnvio).toLocaleTimeString('es-AR', { hour: '2-digit', minute: '2-digit' })}.`
    : null;

  return el('div', { class: 'card' },
    el('p', { class: 'hint' },
      'Manda el resumen de hoy —qué toca, cuánto llevás, racha y nivel— a un script de Google en tu cuenta, ',
      'para verlo en la computadora. No sale nada más: ni historial, ni medidas, ni cargas del gimnasio.'),
    el('div', { class: 'field', style: 'margin-top:12px' },
      el('label', { text: 'Dirección del script' }), campo),
    el('div', { class: 'btn-row', style: 'margin-top:12px' },
      el('button', { class: 'btn btn--primary', onClick: guardar }, actual ? 'Guardar' : 'Activar'),
      actual ? el('button', { class: 'btn', onClick: apagar }, 'Apagar') : null),
    actual && (ultimo || estadoEscritorio.fallo)
      ? el('p', { class: 'hint', style: 'margin-top:8px' },
          estadoEscritorio.fallo ? '⚠️ El último envío no salió: sin conexión. Se reintenta con el próximo cambio.' : ultimo)
      : null,
    masInfo('Cómo se arma',
      el('p', { class: 'hint' },
        '1. En script.google.com, un proyecto nuevo: pegá el contenido de escritorio/puente.gs (está en el repositorio).'),
      el('p', { class: 'hint', style: 'margin-top:8px' },
        '2. Elegí la función crearToken y tocá Ejecutar: el token aparece en el registro.'),
      el('p', { class: 'hint', style: 'margin-top:8px' },
        '3. Implementar → Nueva implementación → Aplicación web. Ejecutar como: yo. Quién tiene acceso: cualquier persona.'),
      el('p', { class: 'hint', style: 'margin-top:8px' },
        '4. Copiá la dirección que termina en /exec, agregale ?token= y el token, y pegala acá y en Rainmeter.')),
    masInfo('Quién puede verlo',
      el('p', { class: 'hint' },
        'Quien tenga la dirección completa, con el token, ve el resumen de hoy. Sin el token, el script no ',
        'contesta nada. Si la dirección se filtra, corré crearToken de nuevo: el token viejo deja de servir.')));
}

/**
 * Estado del puente con Health Connect. Sólo aparece adentro de la app de
 * Android: en Chrome no hay puente que mostrar.
 */
/**
 * De cuál se está contando, con el nombre que se ve en pantalla.
 *
 * Decía "según Samsung Health" fijo, y en cuanto se contaba del teléfono el
 * número y la fuente no se correspondían.
 */
function nombreDelOrigen() {
  const elegido = nativo.diagnostico?.origenElegido;
  if (!elegido) return 'Health Connect';
  const o = (nativo.origenes || []).find((x) => x.paquete === elegido);
  return o?.nombre || 'Health Connect';
}

function tarjetaNativa(navigate) {
  const msg = mensajeDeEstado(nativo.estado);
  const dias = Object.keys(nativo.dias || {}).length;
  const hoy = nativo.dias?.[todayKey()];

  const card = el('div', { class: 'card' },
    el('div', { style: 'display:flex;align-items:center;gap:10px' },
      el('span', { style: 'font-size:1.3rem', text: msg.ok ? '✅' : '⚠️' }),
      el('div', { style: 'flex:1;min-width:0' },
        el('div', { style: 'font-weight:700', text: 'Health Connect' }),
        el('div', { class: 'hint', text: msg.texto }))));

  // Con dos apps escribiendo, Health Connect las suma y el total sale
  // inflado. Antes esto abría un cartel con botones cada vez que entrabas;
  // ahora `decidirOrigen` ya eligió el contador del teléfono y acá sólo se
  // dice de cuál se está contando, con la forma de cambiarlo plegada.
  const conflicto = hayConflictoDeOrigenes(nativo.origenes);
  if (conflicto) {
    card.append(el('details', { class: 'plegado', style: 'margin-top:12px' },
      el('summary', { class: 'plegado__cabeza' },
        el('span', { class: 'plegado__tilde', text: '👟' }),
        el('b', { text: `Contando: ${nombreDelOrigen()}` }),
        el('span', { class: 'plegado__nota',
          text: `${conflicto.cuantas} apps escriben pasos` }),
        el('span', { class: 'plegado__flecha', text: '⌄' })),
      el('div', { class: 'plegado__cuerpo' },
        el('p', { class: 'hint' },
          'Health Connect suma lo que escribe cada una, así que el total queda más alto ',
          `que el de cualquiera sola: hoy suman ${formatNumber(conflicto.total)} entre todas. `,
          'Por eso se cuenta de una.'),
        el('div', { class: 'list', style: 'margin-top:10px' },
          nativo.origenes.map((o) => el('div', { class: 'row' },
            el('div', { class: 'row__main' },
              el('div', { text: o.nombre }),
              el('div', { class: 'row__sub row__sub--id', text: o.paquete })),
            el('div', { class: 'row__value', text: formatNumber(o.pasos) })))),
        el('div', { class: 'btn-row', style: 'margin-top:10px;flex-wrap:wrap' },
          nativo.origenes.map((o) => el('button', {
            class: `btn${nativo.diagnostico?.origenElegido === o.paquete ? ' btn--primary' : ''}`,
            onClick: () => { updateSettings({ pasosOrigen: o.paquete }); usarSoloOrigen(o.paquete); navigate?.(); },
          }, `Sólo ${o.nombre}`)),
          el('button', {
            class: `btn${!nativo.diagnostico?.origenElegido ? ' btn--primary' : ''}`,
            onClick: () => { updateSettings({ pasosOrigen: 'todas' }); usarSoloOrigen(''); navigate?.(); },
          }, 'Sumar todas')),
        el('p', { class: 'hint', style: 'margin-top:8px' },
          'El contador del teléfono sólo cuenta lo que caminás con el teléfono encima. ',
          'Si salís con el reloj y sin él, esos pasos no entran.'))));
  }

  if (msg.ok) {
    card.append(el('p', { class: 'hint', style: 'margin-top:10px' },
      hoy != null
        ? `Hoy llevás ${formatNumber(hoy)} pasos, contados de ${nombreDelOrigen()}. `
        : 'Todavía no hay pasos registrados hoy. ',
      dias > 0 ? `Se sincronizan los últimos ${dias} días con datos, cada vez que abrís la app.` : ''));
    card.append(el('div', { class: 'btn-row', style: 'margin-top:12px' },
      el('button', { class: 'btn', onClick: () => refrescarNativo() }, '🔄 Volver a leer')));
  } else if (msg.accion) {
    card.append(el('div', { class: 'btn-row', style: 'margin-top:12px' },
      el('button', { class: 'btn btn--primary', style: estiloDeBoton('#34d399'),
        onClick: () => (msg.accion === 'permiso' ? pedirPermiso() : instalarHealthConnect()) },
        msg.boton)));
  }

  if (nativo.diagnostico) {
    const d = nativo.diagnostico;
    card.append(el('details', { style: 'margin-top:12px' },
      el('summary', { class: 'hint', style: 'cursor:pointer', text: 'Diagnóstico' }),
      el('div', { class: 'hint', style: 'margin-top:8px;line-height:1.7' },
        el('div', { text: `App: versión ${d.version || '—'}` }),
        el('div', { text: `Teléfono: ${d.telefono || '—'} (Android API ${d.android || '—'})` }),
        el('div', { text: `Health Connect: estado ${d.sdkHealthConnect}` }),
        el('div', { text: `Permiso de pasos: ${d.permiso ? 'concedido' : 'falta'}` }),
        el('div', { text: `Sensor de pasos del sistema: ${d.sensorDePasos ? 'sí' : 'no'}` }),
        el('div', { text: `Días recibidos: ${dias}` }),
        el('div', { text: `Contando de: ${nativo.diagnostico?.origenElegido || 'todas las apps'}` }),
        ...(nativo.origenes || []).map((o) => el('div', { text: `· ${o.nombre}: ${formatNumber(o.pasos)} hoy` })),
        (() => {
          const c = capacidades();
          return el('div', { text: `WebView: Chrome ${c.chrome || '—'} · ZIP ${c.zip ? 'sí' : 'NO'} · guardar ${c.guardar ? 'sí' : 'NO'}` });
        })())));
  }

  return card;
}


/** Elegir tema: se ve el cambio al tocarlo, sin recargar ni confirmar. */
function selectorDeTema(navigate) {
  const actual = getData().settings?.tema || TEMA_POR_DEFECTO;
  const card = el('div', { class: 'card' });
  const lista = el('div', { class: 'temas' });

  for (const tema of TEMAS) {
    const opcion = el('button', {
      class: `tema${tema.id === actual ? ' tema--activo' : ''}`,
      'aria-pressed': tema.id === actual ? 'true' : 'false',
      onClick: () => {
        aplicarTema(tema.id);
        updateSettings({ tema: tema.id });
        navigate?.();
      },
    },
      el('span', { class: 'tema__muestra', style: `background:${tema.muestra[0]}` },
        el('i', { style: `background:${tema.muestra[1]}` }),
        el('i', { style: `background:${tema.muestra[2]}` })),
      el('span', { class: 'tema__texto' },
        el('b', { text: tema.nombre }),
        el('small', { text: tema.desc })));
    lista.append(opcion);
  }

  card.append(lista);
  return card;
}


/**
 * Declarar días que no cuentan, de dos formas distintas porque son dos cosas
 * distintas.
 *
 * **Vacaciones**: un tramo de días que sale del cálculo. Los escudos cubren un
 * despiste suelto, pero un viaje de una semana se los come y corta la racha
 * igual, que es castigar por vivir.
 *
 * **Excusa**: un día y una disciplina. El martes que no llegaste a muay thai
 * por un evento de trabajo. Perdonar el día entero por eso se lleva también el
 * gimnasio y el agua, y perdonar de más vacía la racha de sentido tanto como
 * cortarla de menos.
 *
 * Ninguna de las dos regala XP: descansar no es entrenar.
 */
function tarjetaDePausas(navigate) {
  const data = getData();
  const lista = tramos(data.pausas);
  const card = el('div', { class: 'card' });
  const nombreDe = (id) => {
    const a = data.activities.find((x) => x.id === id);
    return a ? `${a.icon} ${a.name}` : null;
  };

  /** Qué cubre un tramo, dicho en palabras. null = el día entero. */
  const alcance = (t) => {
    if (!t.actividades) return null;
    const nombres = t.actividades.map(nombreDe).filter(Boolean);
    return nombres.length ? `Sólo ${nombres.join(', ')}` : 'Sólo disciplinas que ya no están';
  };

  card.append(el('p', { class: 'hint' },
    'Lo declarado sale del cálculo: no suma XP ni corta rachas. ',
    el('b', { text: 'Vacaciones' }), ' para un viaje o una gripe, que son varios días. ',
    el('b', { text: 'Excusa' }), ' para el entrenamiento suelto que no pudiste hacer — ',
    'un evento de trabajo y te perdiste muay thai: el resto del día sigue contando.'));

  if (lista.length) {
    card.append(el('div', { class: 'list', style: 'margin-top:12px' },
      lista.slice().reverse().map((t) => {
        const solo = alcance(t);
        const partes = [t.tipo === 'excusa' ? 'Excusa' : `Vacaciones · ${largo(t)} ${largo(t) === 1 ? 'día' : 'días'}`];
        if (solo) partes.push(solo);
        if (t.motivo) partes.push(t.motivo);
        return el('div', { class: 'row' },
          el('div', { class: 'row__main' },
            el('div', { text: `${t.tipo === 'excusa' ? '📝' : '🌴'} ${t.desde === t.hasta ? shortDate(t.desde) : `${shortDate(t.desde)} → ${shortDate(t.hasta)}`}` }),
            el('div', { class: 'row__sub', text: partes.join(' · ') })),
          el('button', { class: 'icon-btn', 'aria-label': 'Quitar', onClick: () => {
            quitarPausa(t);
            navigate?.();
            toast('↩', 'Ese tramo vuelve a contar.');
          } }, '🗑'));
      })));

    // Cuántas excusas llevás en el mes. No bloquea nada: la racha es tuya, pero
    // si te estás excusando todas las semanas eso es un dato sobre la rutina.
    const desdeHaceUnMes = addDays(todayKey(), -30);
    const excusas = lista.filter((t) => t.tipo === 'excusa' && t.hasta >= desdeHaceUnMes).length;
    if (excusas) {
      card.append(el('p', { class: 'hint', style: 'margin-top:8px' },
        `${excusas} ${excusas === 1 ? 'excusa' : 'excusas'} en los últimos 30 días.`));
    }
  }

  // --- El formulario, con un modo por tipo ---
  let modo = 'vacaciones';

  const desde = el('input', { type: 'date', value: todayKey() });
  const hasta = el('input', { type: 'date', value: todayKey() });
  const dia = el('input', { type: 'date', value: todayKey() });
  const motivo = el('input', { type: 'text', placeholder: 'Motivo (opcional)', maxlength: '60' });

  // En vacaciones se puede no acotar nada; una excusa es siempre de una
  // disciplina, porque si no es justamente un día de vacaciones.
  const quienVacaciones = el('select', {},
    el('option', { value: '', text: 'Todo el día' }),
    data.activities.map((a) => el('option', { value: a.id, text: `Sólo ${a.icon} ${a.name}` })));
  const quienExcusa = el('select', {},
    data.activities.map((a) => el('option', { value: a.id, text: `${a.icon} ${a.name}` })));

  const campoVacaciones = el('div', {},
    el('div', { class: 'field-row' },
      el('div', { class: 'field' }, el('label', { text: 'Desde' }), desde),
      el('div', { class: 'field' }, el('label', { text: 'Hasta' }), hasta)),
    el('div', { class: 'field' }, el('label', { text: 'Qué protege' }), quienVacaciones));
  const campoExcusa = el('div', {},
    el('div', { class: 'field' }, el('label', { text: 'Día' }), dia),
    el('div', { class: 'field' }, el('label', { text: 'Qué te perdiste' }), quienExcusa));

  const botones = [];
  const accion = el('button', { class: 'btn btn--primary btn--block', style: estiloDeBoton('#f59e0b') }, 'Declarar vacaciones');

  const pintar = () => {
    const esExcusa = modo === 'excusa';
    campoVacaciones.style.display = esExcusa ? 'none' : '';
    campoExcusa.style.display = esExcusa ? '' : 'none';
    accion.textContent = esExcusa ? 'Excusar ese día' : 'Declarar vacaciones';
    motivo.placeholder = esExcusa ? 'Motivo (un evento de trabajo, por ejemplo)' : 'Motivo (opcional)';
    // Dorado y no verde: el verde en esta app quiere decir "cumplido". Y el
    // mismo dorado para las dos, porque las dos significan lo mismo —"esto no
    // cuenta"—: lo que el color distingue es la elegida, no la opción.
    for (const b of botones) b.setAttribute('aria-checked', String(b.dataset.modo === modo));
  };

  for (const [valor, texto] of [['vacaciones', '🌴 Vacaciones'], ['excusa', '📝 Excusa']]) {
    const b = el('button', {
      class: 'segmento__opcion', type: 'button', role: 'radio', 'aria-checked': 'false',
      onClick: () => { modo = valor; pintar(); },
    }, texto);
    b.dataset.modo = valor;
    botones.push(b);
  }

  accion.onclick = () => {
    if (modo === 'excusa') {
      if (!dia.value || !quienExcusa.value) return;
      agregarPausa({ desde: dia.value, hasta: dia.value, tipo: 'excusa', motivo: motivo.value, actividades: [quienExcusa.value] });
      motivo.value = '';
      navigate?.();
      toast('📝', `${nombreDe(quienExcusa.value) || 'Esa disciplina'} no cuenta ese día.`);
      return;
    }
    if (!desde.value) return;
    const fin = hasta.value && hasta.value >= desde.value ? hasta.value : desde.value;
    const actividades = quienVacaciones.value ? [quienVacaciones.value] : [];
    agregarPausa({ desde: desde.value, hasta: fin, tipo: 'vacaciones', motivo: motivo.value, actividades });
    motivo.value = '';
    navigate?.();
    const nombre = nombreDe(quienVacaciones.value);
    toast('🌴', nombre ? `${nombre} deja de contar esos días.` : 'Esos días dejan de contar.');
  };

  card.append(
    el('div', {
      class: 'segmento', role: 'radiogroup', 'aria-label': 'Qué querés declarar',
      style: 'margin:16px 0 14px;--c:#f59e0b',
    }, botones),
    campoVacaciones,
    campoExcusa,
    el('div', { class: 'field' }, el('label', { text: 'Motivo' }), motivo),
    el('div', { class: 'btn-row', style: 'margin-top:12px' }, accion));
  pintar();

  return card;
}


/**
 * Los datos en CSV, para analizarlos. La copia de seguridad es un JSON
 * anidado pensado para restaurar; esto es formato largo, una fila por día y
 * actividad, que es como lo espera cualquier herramienta de análisis.
 *
 * Van tres archivos porque son tres formas distintas: el día a día, las
 * series del gimnasio y las mediciones. Meterlos en uno obligaría a dejar
 * media tabla vacía en cada fila.
 */
function doExportCsv() {
  const state = getState();
  const libre = (fecha, id) => esLibre(state.pausas, fecha, id);
  const fecha = todayKey();
  const archivos = [
    [`rutina-diario-${fecha}.csv`, filasACsv(filasDeHistorial(state, { libre }), COLUMNAS)],
    [`rutina-gimnasio-${fecha}.csv`, filasACsv(filasDeGimnasio(state), COLUMNAS_GIMNASIO)],
    [`rutina-cuerpo-${fecha}.csv`, filasACsv(filasDeCuerpo(state), COLUMNAS_CUERPO)],
  ].filter(([, contenido]) => contenido.split('\r\n').length > 2);   // con cabecera sola no sirve

  if (!archivos.length) {
    toast('📊', 'Todavía no hay nada que exportar.');
    return;
  }
  for (const [nombre, contenido] of archivos) {
    if (!guardarArchivo(nombre, contenido)) descargar(nombre, contenido, 'text/csv');
  }
  toast('📊', `${archivos.length} ${archivos.length === 1 ? 'archivo' : 'archivos'} listos.`);
}

/** Descarga un archivo en el navegador, cuando no está la app para guardarlo. */
function descargar(nombre, contenido, tipo) {
  const url = URL.createObjectURL(new Blob([contenido], { type: tipo }));
  const link = el('a', { href: url, download: nombre });
  document.body.append(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
