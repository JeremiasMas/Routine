# 🎮 Rutina RPG

Un tracker de rutina que funciona como un videojuego: cada disciplina tiene **su propia
barra de XP, su propio nivel y su propia racha**. Sin cuentas, sin servidores, sin
dependencias — se instala en el teléfono y funciona sin conexión.

![Nivel de jugador, misiones diarias y rachas](icons/icon.svg)

## Qué trackea

| Actividad | Cuándo toca | Meta | Cómo suma XP |
|---|---|---|---|
| 📊 Análisis de datos | todos los días | 45 min | proporcional a los minutos |
| 👟 Pasos | todos los días | 10.000 | proporcional a los pasos |
| 💧 Agua | todos los días | 2,15 L (se calcula sola) | *hábito: no da XP* |
| 🇫🇷 Francés | todos los días | 10 min | Duolingo + Coffee Break French |
| 🎹 Piano | lun · vie · sáb · dom | 30 min | proporcional a los minutos |
| 🏋️ Gimnasio | lun · mié · vie | la rutina del día | XP por series; **el nivel lo da la fuerza** |
| 🥊 Muay Thai | mar · jue | 1h 30 por clase | racha semanal (2 clases desde sep. 2026, 1 antes) |
| ✍️ Escritura en Substack | 1 vez por semana | 1 publicación | racha semanal |
| 📏 Composición corporal | 1 vez por semana | 13% de grasa | medirte, no el resultado |

**Cada actividad sabe qué días le tocan.** Un martes sin piano o un sábado sin
gimnasio no rompen nada: son días libres, no faltas. Y si hacés de más un día libre,
suma igual — hacer extra nunca penaliza. Todo esto se edita desde **Ajustes**,
incluidos los días, y podés agregar disciplinas nuevas.

### La rutina del gimnasio

Las tres sesiones vienen cargadas como plantillas, con sus ejercicios y su
`3×10-15`:

| Día | Rutina | Ejercicios | Series |
|---|---|---|---|
| Lunes | Espalda / Bíceps + Abs | 10 | 30 |
| Miércoles | Hombros / Tríceps / Antebrazos | 14 | 42 |
| Viernes | Pecho / Piernas | 9 | 27 |

Al abrir el registro, la app **propone la rutina que toca ese día** y precarga los
pesos con lo último que levantaste en cada ejercicio: corregís lo que cambió y anotás
las repeticiones. Cada ejercicio terminado **se pliega solo**, así durante el
entrenamiento ves lo que falta y no lo que ya hiciste. Y si la última vez
cerraste las tres series en el tope del rango (15 reps), **precarga 2,5 kg más**
y te lo avisa: es la progresión que uno olvida entre series.

La XP del gimnasio mide **la rutina completada**, no el tonelaje: terminar el día de
pecho (27 series) vale lo mismo que el de hombros (42). El tonelaje se sigue
acumulando como estadística y alimenta los récords personales.

### Francés: Duolingo + podcast 🇫🇷

La moneda son **minutos de francés**, sumando dos fuentes:

| Fuente | Vale |
|---|---|
| 🦉 1 lección de Duolingo | 2 min |
| 🎧 1 episodio de Coffee Break French | 22 min |

Son minutos reales, sin ponderar. La tentación era darle un plus al podcast por
entrenar comprensión auditiva, o a Duolingo por su densidad de repetición, pero
**por minuto se compensan**: Duolingo es más intenso y el podcast más amplio.
El tiempo es el denominador honesto, y evita inventar multiplicadores que no se
pueden defender.

**Un episodio equivale a 11 lecciones.** Con la meta en 10 minutos, cinco
lecciones la cumplen justo y medio episodio también. Si querés cambiar la
equivalencia, está toda en `sources` dentro de `js/config.js`: tocás el número y
toda tu XP se recalcula sola.

### Agua: un hábito, no una disciplina 💧

Tomar agua se registra, cuenta racha y hace falta para el día perfecto, pero
**no tiene XP ni rangos propios**: no es algo que se entrene ni en lo que se
progrese. En el código es `leveled: false`, y cualquier actividad puede serlo.

### Fuerza relativa 💪

**El nivel del gimnasio lo da la fuerza que lográs, no la cantidad de veces que
vas.** Ir treinta veces a mover poco no sube de rango; levantar más, sí. Las
sesiones siguen dando XP (y alimentan tu nivel de jugador), pero el rango de la
actividad sale del promedio de fuerza.

Con tu peso corporal, la carga y las repeticiones estima el **1RM** (fórmula de
Epley) y lo expresa como **múltiplos de tu propio peso**, que es la medida que
permite comparar: 100 kg de sentadilla no significan lo mismo con 61 kg encima
que con 95.

**El 1RM sólo se estima con series de hasta 12 repeticiones.** A 5 reps las
cuatro fórmulas usuales coinciden dentro de ±4 kg; a 15 discrepan ±28, o sea
que tu 1RM "sería" cualquier cosa entre 111 y 139 kg según cuál elijas.
Promediarlas no arregla nada —Brzycki tira para arriba lo mismo que Lombardi
para abajo—, así que las series largas entrenan y suman XP, pero no fijan
récords ni mueven el nivel de fuerza. Como la rutina es de 10-15 reps, la app
te pide cada seis semanas **una serie pesada de 5 repeticiones** en los básicos
sólo para calibrar, y te avisa cuál está vencida.

**Por qué no es un promedio de kilos ni de ratios.** Promediar kilos deja que la
sentadilla y el peso muerto tapen a todo lo demás. Promediar ratios tampoco
sirve: 1,5× el peso corporal es *intermedio* en sentadilla y casi *élite* en
press militar. Lo que se promedia es **la posición de cada movimiento en su
propia escala**, así todos pesan igual. El resultado cae en una de seis bandas
—Novato de sala, Fierrero, Atleta, Fuerte, Bestia y Titán— y la app te dice
**qué movimiento está frenando el promedio** y cuántos kilos le faltan.

Con pocos movimientos cargados el promedio es poco representativo, así que la
app lo avisa hasta que tengas al menos tres.

Cada movimiento básico se ubica en una escala de cinco niveles —Principiante,
Novato, Intermedio, Avanzado y Élite— y la app te dice **cuántos kilos te faltan
para el siguiente**. Los ejercicios con estándar son sentadilla, press de banca,
banca inclinada, press militar, remo con barra, peso muerto rumano y dominadas;
los aislados (vuelos, face pulls, tríceps) no reciben nivel, porque no existen
referencias serias de fuerza relativa para ellos.

Dos detalles que hacen que el número sea honesto:

- En **dominadas la carga es tu peso corporal + el lastre**. Antes un set sin
  lastre calculaba 1RM cero y nunca registraba récord.
- En los ejercicios de peso corporal el récord se mide en **veces tu peso**, no
  en kilos absolutos: así subir de peso no regala un récord que no entrenaste.

Los niveles son referencias generales (del tipo de las tablas de ExRx o Strength
Level). Varían con el peso corporal y con la técnica, así que sirven para
ubicarte y ver progresión, no para discutir decimales.

### Composición corporal 📏

Con **cintura, cuello, estatura y peso** calcula el porcentaje de grasa por el
método de circunferencias de la **Marina de EE.UU.**, y de ahí saca masa magra,
kilos de grasa e IMC. Cada medición se compara con la anterior y la pantalla de
la actividad grafica la tendencia de grasa y de peso.

**El rango sale del porcentaje medido, no de la XP**, y cada nombre describe
dónde estás:

| Grasa corporal | Rango |
|---|---|
| 25% o más | Punto de partida |
| 20 – 25% | En progreso |
| 17 – 20% | Saludable |
| 15 – 17% | Atlético |
| 13 – 15% | Definido |
| menos de 13% | **Marcado** — la meta |

La escalera **termina en la meta del 13% a propósito**: por debajo de ahí ya no
es salud sino preparación de competencia, y una app de rutina no debería
empujar hacia allá con rangos nuevos.

Dos aclaraciones que importan:

- El método tiene un **margen de error de ±3 puntos**. Sirve para ver hacia dónde
  vas, no para creerle el decimal a una medición suelta. Medite siempre igual
  (a la mañana, en ayunas) o la comparación no vale.
- La XP se gana **por medirte, no por el resultado**. Bajar de grasa no da puntos
  y subir no los quita: lo que la app premia es la constancia del seguimiento.

La fórmula se elige en *Ajustes*: la de 3 medidas (cintura, cuello y estatura) es
la que se usa para hombres; la de 4, que suma la cadera, para mujeres.

### Agua 💧

La meta sale de tu peso a razón de **35 ml por kilo** — con 61,5 kg son 2,15 L —
y **se recalcula sola** cada vez que registrás una medición nueva. Se carga con
botones de vaso (250 ml), botella (500 ml) o litro.

### Pasos desde Samsung Health 👟

**Lo que no se puede:** sincronizar en vivo. Samsung Health no expone una API web;
su SDK es solo para apps Android dentro de su programa de socios, y Health Connect
—por donde Samsung Health comparte datos en Android— tampoco es accesible desde un
navegador. Ninguna app web puede leer tus pasos directamente, y prometer lo
contrario sería mentira.

**Lo que sí:** importar la **exportación oficial** de Samsung Health, que podés
repetir cuando quieras:

1. Samsung Health → ⚙ Ajustes → **Descargar datos personales**.
2. En *Ajustes → Pasos*, soltá el **ZIP tal cual te llega**.

La app lo abre sola —con `DecompressionStream`, sin ninguna librería—, busca
adentro el archivo de pasos e ignora el resto del export (sueño, pulsaciones y
demás). También acepta un CSV suelto si preferís.

Antes de tocar nada te muestra **una vista previa**: cuántos días entran, cuáles son
nuevos y cuáles pisan algo que habías cargado a mano. El export trae varias filas por
día (una por reloj, una por teléfono y una agregada), así que toma **el máximo de cada
día** en lugar de sumarlas — sumar contaría los pasos dos o tres veces. También acepta
un CSV común con columnas de fecha y pasos.

### Modo caminata 👣

Lo único que el navegador sí da es el **acelerómetro crudo** (`devicemotion`), y
caminar deja una firma muy clara en esa señal: un pico por pisada, entre 1,5 y 2,5
por segundo. El modo caminata —en la pantalla de Pasos— detecta esos picos y cuenta.

El detector (`js/pedometer.js`) es una función pura sobre la serie de muestras, sin
DOM ni reloj, y por eso se puede probar con señales sintéticas. Lo que hace:

- **Calibra medio segundo** el valor de la gravedad y después *reprocesa* esas
  muestras, para no perder los primeros pasos de la caminata.
- **Umbral adaptativo** sobre la amplitud reciente: el teléfono en el bolsillo sacude
  diez veces más que en la mano, y un umbral fijo o pierde una cosa o cuenta ruido en
  la otra.
- **Intervalo mínimo de 250 ms** entre picos. Cada zancada deja dos golpes —el talón
  al apoyar y el pie al despegar—; sin esto el contador casi se duplica.
- **Cuatro picos rítmicos** antes de empezar a contar. Levantar el teléfono da uno o
  dos picos grandes; caminar da muchos y parejos. Cuando llega el cuarto, los cuatro
  se cobran juntos.
- Los filtros se calculan **sobre el tiempo transcurrido**, no sobre el número de
  muestras: los teléfonos entregan el sensor entre 16 y 60 ms y el resultado tiene que
  ser el mismo.

**El límite, que es duro:** el navegador no recibe el acelerómetro con la pantalla
apagada ni con la app en segundo plano. Sirve para la caminata deliberada —abrís el
panel, guardás el teléfono, caminás—, no para el total del día. Lo caminado se suma a
lo que ya haya en el día (no lo pisa) y se guarda cada 30 segundos, así que si la app
se cierra de golpe no se pierde.

Para el total del día automático hace falta una app nativa que lea Health Connect o
`Sensor.TYPE_STEP_COUNTER`; eso no se puede hacer desde la web, y la importación del
ZIP sigue siendo el camino para eso.

### La app de Android 🤖

El modo caminata tiene un techo que no se puede levantar desde la web: con la
pantalla apagada el navegador no entrega el acelerómetro. Para el total del día
hace falta una pieza nativa, y está en `android/`.

La app **no cuenta pasos**: los lee de **Health Connect**, que es por donde Samsung
Health los comparte. Eso tiene dos ventajas sobre contarlos por nuestra cuenta: es
exactamente el mismo número que ves en Samsung Health, y el problema de que el reloj
y el teléfono cuenten lo mismo ya viene resuelto —Health Connect deduplica.

Por dentro es la misma web metida en un `WebView` más un puente
(`addJavascriptInterface`). La web se carga de GitHub Pages en vez de venir
empaquetada, así que **cada push actualiza la app** sin recompilar ni reinstalar
nada; el service worker se sigue encargando del modo offline.

Del lado web, `js/native.js` escucha el evento `rutina-pasos` que manda la app:

- **Pisa lo cargado a mano**, porque Health Connect es el número real.
- **Nunca toca un día que no vino en la lectura**, para no borrar lo que anotaste
  por culpa de una lectura vacía.
- **No reescribe si el número no cambió**: cada escritura recalcula todo y
  dispararía celebraciones repetidas al volver a la app.
- Adentro de la app **el modo caminata se esconde**: sumaría encima del total del
  sistema y contaría doble.

En *Ajustes → Pasos* aparece el estado de la conexión y un desplegable de
diagnóstico (versión de la app, teléfono, estado de Health Connect, permiso, días
recibidos, qué soporta el WebView) para cuando algo no anda.

**Si el número no coincide con Samsung Health**, la causa habitual es que haya más
de una app escribiendo pasos: Health Connect suma lo que escribe cada una, así que
dos midiendo la misma caminata la cuentan dos veces. La app lee el total **por
aplicación de origen**, avisa cuando hay más de una y te deja elegir contar de una
sola.

**El APK lo compila GitHub Actions**, no hace falta Android Studio. Cada push a
`main` que toque `android/` deja el último APK en el release `apk`:

    https://github.com/JeremiasMas/Routine/releases/tag/apk

Es un APK de debug, firmado con la clave de debug: alcanza para instalarlo de
costado y evita tener que guardar un keystore en el repo.

### Mancuernas ⚖️

En los ejercicios que se hacen con una mancuerna en cada mano se anota el peso
de **una sola**: es el número escrito en la mancuerna y el que uno compara con
la vez anterior. La app cuenta las dos para el tonelaje, porque las dos manos
mueven peso.

La columna del peso lo dice (`kg ×2 ↔`) y **se puede cambiar tocándola**: hay
ejercicios que se hacen con barra o con mancuernas según el día, y eso no lo
puede adivinar la app. Los que traen "mancuerna" o "dumbbell" en el nombre
arrancan marcados.

Esto no afecta tu nivel de fuerza: los movimientos que alimentan las tablas de
fuerza (sentadilla, banca, press militar, remo, peso muerto rumano, dominadas)
son todos de barra o de peso corporal, donde no hay ambigüedad.

### Temas 🎨

Cinco, en *Ajustes → Aspecto*: **Consola** (el azul original), **Brasa** (negro
puro y rojo encendido), **Sangre fría** (gris oscuro, rojo profundo), **Carmín**
(negro cálido, rojo vivo y dorado) y **Ateneo** (el del teléfono). Cada uno sólo
redefine variables de CSS: ninguna pantalla sabe qué tema está puesto.

Ateneo es el único que también cambia la forma: sin aurora ni degradés, líneas
finas, serif para títulos y cifras, versalitas en las etiquetas, la barra de abajo
como una línea con palabras, y los emojis dibujados en línea, del color de cada
disciplina.

Los temas rojos además **remapean el color de cada disciplina** a una gama cálida.
El color de cada actividad sigue distinguiéndolas —que es para lo que está— pero
sin dejar islas azules en una pantalla que no lo es.

### Dónde estás 📊

En *Progreso*, un análisis por disciplina que sale de datos ya cargados: nada
estimado a ojo. Para cada una, la tendencia de las últimas cuatro semanas contra
las cuatro previas, y qué porcentaje de los días que tocaban cumpliste — que no
es lo mismo que cuánto hiciste: se puede entrenar mucho en ráfagas y tener una
constancia mala.

Lo específico de cada una:

- **Gimnasio.** Qué movimiento conviene empujar, medido en **cuánto sube el nivel
  general por kilo de esfuerzo**. El salto más barato no es el que más rinde: a un
  movimiento al que le falta poco suele faltarle poco porque ya está por terminar
  su banda, y subirlo casi no mueve el promedio. Además marca los **ejercicios
  trabados**: los que seguís haciendo y hace más de un mes que no dan un récord
  (distinto de uno que abandonaste, que no es un problema sino una decisión).
- **Cuerpo.** Ajusta una recta sobre las mediciones recientes y proyecta cuándo
  llegás al 13%. Con menos de tres mediciones o menos de tres semanas no proyecta
  nada, porque con dos puntos cualquier ruido parece una tendencia.
- **Francés.** El reparto entre Duolingo y el podcast, y por qué importa: una
  fuente entrena el oído y la otra te hace producir.

### Copias de seguridad 💾

Importar **fusiona** en vez de reemplazar. Desde que la app de Android tiene su
propio almacenamiento, el historial puede vivir en dos lugares a la vez, y
reemplazar convertía cualquier despiste en pérdida de datos. Ahora, para cada día
y cada actividad, gana el registro modificado más tarde —lo único que se puede
decidir sin preguntar—, la configuración de este dispositivo no se toca, y antes
de tocar nada te muestra qué va a cambiar. Reemplazar sigue estando, para lo que
sirve: restaurar un teléfono nuevo.

Adentro de la app, además, se guarda una copia en Descargas **una vez por semana,
sola**. En el navegador no se puede: una descarga necesita un gesto tuyo.

### Historial previo a la app 📜

Lo que ya venías haciendo antes de instalarla no arranca en cero. En
`js/seed.js` el historial anterior se declara por tramos —"tantas veces por
semana, estos días, desde tal fecha hasta tal otra"— y se expande a registros
reales en una instalación nueva:

```js
// Muay Thai: una clase por semana desde agosto de 2025…
{ activityId: 'muaythai', from: '2025-08-05', to: '2026-09-06', weekdays: [2], value: 90 },
// …y dos por semana desde principios de septiembre de 2026.
{ activityId: 'muaythai', from: '2026-09-07', to: '2026-09-18', weekdays: [2, 4], value: 90 },
```

Son 61 clases y 91 horas y media que llegan como nivel 11, racha de 59 semanas
y el logro *Nak Muay* ya desbloqueado. Si alguna fecha no coincide, editá el
tramo: los registros se regeneran solos.

Y lo que llevabas hecho **sin fechas** entra como acumulado en
`ACUMULADO_PREVIO`: 613 minutos de análisis de datos y 4 publicaciones de
Substack. Suma al total y a la XP como si lo hubieras cumplido a razón de una
meta por vez, pero **no inventa una racha que no ocurrió**.

### Metas con vigencia

Los objetivos cambian, y el pasado se juzga con el que regía entonces. El muay
thai pasó de una clase por semana a dos, así que la actividad lleva
`weeklyTargetHistory`:

```js
weeklyTargetHistory: [
  { from: '2025-08-04', target: 1 },
  { from: '2026-09-07', target: 2 },
],
```

Sin esto, subir la vara hoy convertiría un año entero de constancia en
cincuenta y seis semanas incumplidas y la racha se caería a dos. Con esto, la
racha son las 59 semanas que de verdad entrenaste.

### Patrón semanal

El detalle de cada actividad muestra el promedio por día de la semana de las
últimas doce semanas, con cuántas veces cumpliste la meta ese día y cuál es el
más flojo. Un promedio general esconde que un día puntual arrastre al resto:
sobre 180 días reales de pasos, el martes llegaba a la meta el 23% de las veces
contra el 62-84% del resto de los días. Aparece sólo cuando hay al menos tres
semanas de datos.

## Ataraxia: la versión para ella 🏛️

En `ataraxia/` vive una segunda app, independiente de esta, con cuatro hábitos
y nada más. Se publica junto con la otra en GitHub Pages:

    https://jeremiasmas.github.io/Routine/ataraxia/

Guarda todo en su propio espacio del navegador y tiene su propio service
worker, así que las dos apps no se pisan aunque compartan el sitio.

- **👟 Pasos con dos metas.** Un *día largo* de 8.000 de lunes a viernes, un
  *día suave* de 4.000 el sábado, y ni el domingo ni el miércoles piden pasos.
  Todo se cambia en *Ajustes*: las dos cifras y qué día es cada cosa.
  Cumplir cualquiera de las dos vale 100 XP. Un día puntual se cambia desde
  *Hoy* sin tocar el plan, y un día libre no corta la racha.
- **🚦 Semáforo de comidas.** Desayuno, almuerzo, merienda y cena (la colación
  se activa aparte), cada una en rojo, amarillo o verde. El rojo también da
  algo de XP: anotarlo ya es honestidad, y si diera cero la tentación sería no
  anotar. El día se cumple con todo anotado y a lo sumo una comida en rojo.
- **🧘‍♀️ Mini rutina de postura.** Seis ejercicios en unos cinco minutos, para la
  cabeza adelantada, los hombros cerrados y la espalda alta. Tiene un modo
  guiado con cuenta regresiva.

- **💪 Ejercicio en casa, miércoles y sábado, de 45 minutos a una hora.** Se
  anota qué se hizo (funcional, fuerza, pilates, yoga, cardio, baile, una clase
  en video…) y cuánto duró. Llegar a
  los 45 minutos vale 100 XP y la hora suma hasta 30 más; pasarse no suma, y
  una sesión más corta da XP pero no cuenta para la semana. El día que toca
  hace falta para el día pleno, pero la racha se cuenta en semanas: si el
  miércoles se complica y la sesión pasa al jueves, la semana se cumple igual.

**Pasos automáticos en Android.** El mismo código de `android/` compila dos
apps: Rutina y Ataraxia. Son dos *flavors* de Gradle que sólo cambian la
página que abren, el nombre, el ícono y el `applicationId`
(`com.jeremiasmas.ataraxia`). Rutina conserva el suyo, así el APK nuevo sigue
actualizando encima del instalado. Ataraxia lee los pasos de Health Connect con
el mismo puente: en un Xiaomi o Poco los escribe Mi Fitness (con la
sincronización a Health Connect activada), Google Fit o el contador del
teléfono. Si aportan dos a la vez, se elige cuál contar. No trae los widgets de
Rutina. El release `apk` publica los dos archivos:

    https://github.com/JeremiasMas/Routine/releases/download/apk/ataraxia.apk

- **⚖️ Peso, con los niveles de IMC de la OMS pasados a kilos para su
  altura (165 cm):** saludable de 50,4 a 68,1 kg, sobrepeso hasta 81,7, y así.
  Muestra la curva de las pesadas con la franja saludable detrás, cuánto
  cambió en cuatro semanas y cuánto falta para la meta, que es opcional. Como
  en Rutina, la XP se gana por pesarse (una vez por semana), no por el
  resultado. Y no acepta metas por debajo del rango saludable.
  **Los lunes recuerda pesarse:** en *Hoy* aparece un aviso hasta que se
  anota el peso, y la app de Android además manda una notificación a las 8.
  El día y la hora se cambian en *Ajustes*. La notificación la programa
  `Recordatorio.kt` con AlarmManager, una semana por vez, y se vuelve a
  programar sola al reiniciar el teléfono. Sólo Ataraxia declara el
  receptor y el permiso de notificaciones: Rutina no los pide.

- **🔔 Recordatorio nocturno del semáforo:** desde las 21:30, si ese día
  falta anotar alguna comida, aparece un aviso en *Hoy*. En Android llega
  además como notificación, que no suena si el semáforo ya está completo:
  la web le avisa al teléfono cada vez que cambia. `Recordatorio.kt` maneja
  ahora varios recordatorios (peso semanal, semáforo diario), cada uno con
  su alarma, su notificación y sus preferencias.
- **💊 Creatina:** un tick por día, con su racha en la tarjeta. A las 9,
  si todavía no la marcó, aparece un aviso con un botón "Ya la tomé", y en
  Android una notificación que no suena si ya la marcó. No da XP: es un
  suplemento, no un logro.
- **🌸 Mi práctica:** un tick diario para marcar que hizo su tarea, sin
  más detalle. Suma 100 XP y lleva su racha en la misma tarjeta, pero no
  entra en el día pleno ni en el panel de rachas: es algo personal y no
  tiene que poder arruinar un día.

Cumplir todo lo que tocaba en el día lo hace *pleno* y suma 50 XP. Los niveles
no son generales sino **filósofos, uno por nivel y en orden de nacimiento**:
se arranca con Tales de Mileto y se llega al 60 con Camus, que pidió imaginar
a Sísifo feliz. La paleta es toda en azules.

## Clima: qué ponerte hoy 🧥

En `clima/` vive una tercera app, que te avisa con notificaciones cortas
**qué ponerte, si llevar paraguas y cuándo conviene salir a caminar** en
Buenos Aires. Arriba de todo, la app muestra lo mismo en tres líneas:

    Remera ☔
    🧥🌧️ a la vuelta
    Caminá 13–14:30 h · faltan 40 min

Sin temperaturas, que ya da el reloj del teléfono: sólo lo que cambia lo que
hacés. La ropa va escrita; el paraguas y la lluvia, en emoji
para ahorrar renglón: 🌂 por las dudas, ☔ va a llover, 🌧️/🌦️ cuándo llueve
(seguro/quizás) y 🧥 abrigo para la vuelta. Lo que no aplica no se ve:

| Cuándo | Qué ponerte |
|---|---|
| Día de oficina, antes de llegar | Lo de la ida, con el paraguas si llueve en cualquier momento del día (lo llevás desde casa). Abajo, corto, cuándo llueve o si a la vuelta hace falta más abrigo: "🌧️ al almuerzo", "🧥 a la vuelta" |
| En la oficina | Nada, hasta una hora antes de salir |
| De una hora antes de salir hasta llegar a casa | Lo de la vuelta |
| Ya en casa | Nada; desde las 20, lo de mañana |
| Home office | Lo de tu próxima caminata; sin caminata, nada |
| Fin de semana | Lo de salir ahora |

La línea de la caminata desaparece con la meta de pasos cumplida. Las
temperaturas de ida y vuelta siguen en la app.

    https://jeremiasmas.github.io/Routine/clima/

Está calibrada para alguien que se crió en **Río Grande**:

- **El viento de menos de 20 km/h no cuenta.** Allá ese es el aire quieto; sólo
  el que pasa de ahí te enfría (0,1 °C por km/h).
- **Los niveles de ropa saltan unos 4 °C más abajo** que los de un porteño. La
  app te muestra con qué iría alguien de acá, para comparar.
- **El calor húmedo sí pesa:** desde 22 °C manda la sensación térmica, y por
  encima de 27 °C no te propone caminar.
- **El frío húmedo porteño** (85% de humedad o más, por debajo de 15 °C) resta un grado.

| Lo que sentís | Ropa |
|---|---|
| menos de 3° | 🧣 Abrigo completo |
| 3 – 7° | 🧥 Campera |
| 7 – 13° | 🧥 Campera liviana |
| 13 – 19° | 👔 Manga larga |
| 19 – 25° | 👕 Remera |
| 25° o más | 🥵 Lo más liviano |

**Paraguas:** ☔ con 0,3 mm o más en una hora *y* 50% de probabilidad;
🌂 "por las dudas" con una de las dos, o desde 40%. Los umbrales son altos a
propósito: en un día de chubascos sueltos la probabilidad se infla aunque no
llueva, y un 25–30% en Buenos Aires casi nunca moja. Una tormenta en el
pronóstico cuenta sólo si su probabilidad pasa el 40%. Lo que ya pasó no cuenta: la lluvia de la ida no te hace
llevar paraguas al mediodía. Con ráfagas de 55 km/h o más, capucha en vez de
paraguas.

**Tu semana:** oficina **martes, miércoles y jueves de 9 a 18**, con **una
hora de colectivo** de cada lado (salís de casa a las 8 y llegás a las 19).
**Lunes y viernes, home office** en el mismo horario y sin viaje. Todos esos
días, **almuerzo libre de 13 a 14:30**. El fin de semana es libre. Todo se
cambia en *Horarios y meta*.

En home office la ropa es para salir al almuerzo; pasado el almuerzo, para
cuando terminás a las 18.

**Lo fijo de la semana**, sacado de tu calendario: K1 martes y jueves de 20:30
a 22, y gimnasio miércoles de 19 a 20 y viernes de 18 a 20. Ahí la app nunca propone caminar: alcanza con que un rato se pise un
minuto con algo fijo para que no se ofrezca. Se agregan, cambian o sacan en
*Horarios y meta → Ocupado*.

Los días de oficina la ropa sale de la temperatura **a la ida (8 a 9) y a la
vuelta (18 a 19)**, y te avisa si a la vuelta refresca o te sobra abrigo. El
paraguas mira además el almuerzo, porque a esa hora también salís. Desde las
20 h el plan de ropa pasa a ser el de mañana.

### Caminatas y pasos 👟

- **El almuerzo** es tu caminata de los días de trabajo: la app revisa si el
  clima acompaña de 13 a 14:30 y, si no, te propone otro rato fuera del
  horario de trabajo: los días de oficina, después de las 19; en home office,
  desde las 18, porque no hay colectivo. Nunca te propone caminar en horas de
  escritorio, ni a la mañana: ninguna propuesta empieza antes de las 12.
- **Tus horarios de lunes a viernes** (hasta tres, opcionales): la app revisa el próximo.
  Si llueve, hace calor, sopla fuerte o pega mucho el sol, te propone el mejor
  otro rato del día. Si está bien pero hay un horario claramente más cómodo,
  también te lo dice ("19 h ok, mejor 20–21 h").
- **Fines de semana** (o si no cargaste horarios): te da el horario óptimo,
  buscando lo más cerca de 15° de sensación, con poca chance de lluvia y sin
  ráfagas. El fin de semana además **busca sol para la vitamina D**: índice
  UV entre 3 y 6, que es cuando la piel la fabrica sin quemarse (con 15 a 20
  minutos con brazos y cara alcanza). En primavera eso suele ser a media
  tarde, nunca al mediodía. El widget marca esos ratos con
  "al sol", y si viene nublado la app lo dice.
- **Cuánto te falta:** con los pasos de hoy y tu meta (10.000 por defecto) te
  dice cuántos minutos te faltan, a 100 pasos por minuto, el mismo número que
  usa Rutina. Esa duración decide cuánto rato hace falta buscar. Si tenés
  varias caminatas pendientes, se reparte entre ellas. Con la meta cumplida,
  te deja tranquilo.
- **De dónde salen los pasos:** en la app de Android, de Health Connect, igual
  que en Rutina. El permiso es de cada app, así que en Clima hay que darlo una
  vez (hay un botón). Si Health Connect suma dos apps (el contador del teléfono
  y Samsung Health, por ejemplo), elegís de cuál contar. En el navegador los
  cargás a mano.
- Si de noche todavía te faltan pasos y queda un rato bueno, la caminata sigue
  siendo la de hoy.

El pronóstico es de [Open-Meteo](https://open-meteo.com) (sin clave ni cuenta),
para Belgrano, y queda guardado para abrir sin conexión. La lluvia se decide
por consenso de tres modelos (europeo, estadounidense y alemán): cuenta el del
medio, y si ninguno moja, la probabilidad sola no avisa. Un modelo solo suele
avisar lluvia que no llega. Si esa consulta falla, usa el pronóstico de siempre.

### Las notificaciones

Sale en un APK propio, `clima.apk`, del mismo release que los otros:

    https://github.com/JeremiasMas/Routine/releases/download/apk/clima.apk

En vez de widget, avisa con notificaciones, siempre con qué ponerte (y ☔/🌂
si hace falta paraguas):

| Cuándo | Título | Texto |
|---|---|---|
| Día de oficina, 7:30 (media hora antes de salir) | Lo de la ida: "Remera ☔" | Lo que pide la vuelta o el almuerzo ("🧥🌧️ a la vuelta"), o "Para ir a la oficina" |
| Día de oficina, 17 (una hora antes de salir) | Lo de la vuelta | "Para volver a casa" |
| 15 minutos antes de caminar, si te faltan pasos | "Caminá 13–14:30 h · faltan 40 min" | Qué ponerte para ese rato |

La primera vez que abrís la app pide el permiso de notificaciones. Funciona con
la app cerrada: una alarma por vez (`NotificacionesClima.kt`) que, al sonar,
lee los pasos de hoy de Health Connect, baja un pronóstico nuevo si pasó una
hora, muestra lo que toca y programa la próxima. Qué dice cada una y cuándo lo
decide `Avisos.kt`, con la lógica de `ClimaLogica.kt`, que repite la de
`clima/js/logica.js`. Un test compara las constantes y los niveles de ropa de
los dos archivos. Si tocás un umbral, tocalo en los dos. Lo único que la app
no sabe por su cuenta es tu horario: se lo pasa la web cada vez que la abrís.

## Cómo funciona la XP

La regla de oro: **cumplir la meta vale 100 XP, sea la actividad que sea.** Así 45
minutos de datos y 10.000 pasos pesan lo mismo, y el progreso es relativo a cada
disciplina en lugar de a la unidad que usa.

- **Progreso parcial** → proporcional (media meta = 50 XP).
- **Pasarse** → suma, con rendimiento decreciente y tope en 160 XP. Un día heroico
  no reemplaza la constancia.
- **Racha** → +2% por día consecutivo, hasta +50%.
- **Escudos de racha** 🛡 → cada 7 días de racha ganás un escudo (máximo 2). Si un día
  no llegás, se gasta un escudo y la racha sobrevive. Un día malo no borra un mes bueno.
- **Día perfecto** ⭐ → completar todo lo que tocaba *ese* día suma 50 XP, y
  llegar al 80% suma 20. Fallar una misión no vale lo mismo que fallar todas:
  con un lunes de seis misiones, el todo-o-nada invitaba a abandonar el día
  entero apenas se perdía una.
- **Récord personal** 🥇 → superar tu 1RM estimado en un ejercicio suma 25 XP.
- **Logros** 🏆 → 20 medallas con XP propia, desde "Primer paso" hasta "Centurión".

Cada actividad sube de nivel en su propia curva (cada nivel cuesta más que el
anterior) y atraviesa **rangos con nombre propio**: los umbrales son los mismos
para todas —niveles 1, 5, 10, 20, 35 y 50— pero el nombre lo pone la
disciplina, porque "Adepto" no dice nada y "Nak Su" sí.

| Actividad | 1 | 5 | 10 | 20 | 35 | 50 |
|---|---|---|---|---|---|---|
| 📊 Datos | Curioso | Analista Jr. | Analista | Analista Sr. | Científico de datos | Oráculo |
| 🎹 Piano | Primeras teclas | Estudiante | Intérprete | Concertista | Virtuoso | Maestro de capilla |
| 🏋️ Gimnasio* | Novato de sala | Fierrero | Atleta | Fuerte | Bestia | Titán |
| 🥊 Muay Thai | Luk Sit | Nak Muay | Nak Su | Campeón de estadio | Kru | Ajarn |
| 👟 Pasos | Paseante | Caminante | Andariego | Trotamundos | Explorador | Nómade |
| 💧 Agua | Gota | Arroyo | Río | Cascada | Lago | Océano |
| 🇫🇷 Francés | A1 · Débutant | A2 · Élémentaire | B1 · Intermédiaire | B2 · Avancé | C1 · Autonome | C2 · Maîtrise |
| ✍️ Substack | Borrador | Cronista | Editorialista | Ensayista | Escritor | Pluma consagrada |

\* El gimnasio no usa los umbrales de XP: sus seis rangos corresponden a las
bandas de fuerza relativa (de "empezando" a "élite").

El agua no aparece porque es un hábito sin niveles, y la composición corporal
tiene su propia escalera, la de los porcentajes de grasa.

El muay thai usa el escalafón tradicional (discípulo, peleador, guerrero,
instructor, gran maestro) y el francés los niveles reales del Marco Común
Europeo. Una actividad que agregues vos usa los nombres genéricos salvo que le
pongas `tierNames`.

La suma de todo alimenta tu **nivel de jugador**, que sí tiene títulos propios:
Aspirante → Iniciado → Disciplinado → Imparable → Veterano → Campeón → Mito
viviente.

Nada de esto se guarda "congelado": la XP, los niveles y las rachas se recalculan
siempre desde tu historial. Si cambiás una meta, todo tu progreso se reajusta solo.

## Cómo usarla

Es un sitio estático: no necesita build ni instalación de paquetes.

```bash
npm start           # abre http://localhost:8080
# o, sin npm:
python3 -m http.server 8080
```

> Hay que servirla por HTTP: abrir `index.html` con doble clic no funciona porque el
> navegador bloquea los módulos de JavaScript en `file://`.

### Instalarla en el teléfono

1. Publicala en **GitHub Pages**: en el repositorio, *Settings → Pages → Source:
   **GitHub Actions***. Es un clic, una sola vez, y hay que hacerlo a mano: el
   token de Actions no tiene permiso para crear el sitio por su cuenta. Después
   de eso, el workflow incluido (`.github/workflows/pages.yml`) la despliega en
   cada push a `main`.
2. Abrí la URL en el teléfono → menú del navegador → **"Agregar a pantalla de inicio"**.
3. Queda como una app: pantalla completa, ícono propio y funciona sin señal.

### Tests

```bash
npm test            # 92 tests: XP, rangos, rachas, fuerza, cuerpo e importación
```

## Tus datos

Todo vive **solo en tu dispositivo** (`localStorage` del navegador). No hay servidor ni
cuenta: nadie más ve tu progreso. La contracara es que si borrás los datos del navegador
o cambiás de teléfono, se pierde.

Por eso en *Ajustes* hay **Exportar** e **Importar**: bajás un `.json` con todo
tu historial y lo restaurás donde quieras. Y como nadie se acuerda de hacerlo,
**a los 14 días sin exportar la app te lo reclama** en el tablero y en Ajustes,
con el aviso puesto donde vas a verlo todos los días.

## Estructura

```
index.html              Cáscara de la app
css/styles.css          Tema oscuro, mobile-first
js/
  config.js             Actividades, agenda semanal, rutinas del gym y logros
  xp.js                 Matemática pura: XP, niveles, 1RM  (con tests)
  body.js               Grasa corporal, IMC y meta de agua  (con tests)
  strength.js           Fuerza relativa y niveles por ejercicio  (con tests)
  seed.js               Historial previo a la app  (con tests)
  steps-import.js       Lectura del CSV de Samsung Health  (con tests)
  zip.js                Lector de ZIP sin dependencias  (con tests)
  derive.js             Deriva niveles, rachas y récords del historial (con tests)
  state.js              Persistencia y detección de eventos de juego
  utils.js              Fechas locales, formato y helpers de DOM
  ui/                   Componentes, avisos, panel modal y formularios de registro
  views/                Hoy · Progreso · Logros · Ajustes
  app.js                Router y celebraciones
sw.js                   Service worker (modo offline)
tests/                  node --test, sin dependencias
```

## Créditos

El ícono de la diana viene de [SVG Repo](https://www.svgrepo.com/show/466442/target-2.svg)
(colección *Flat Color*), recoloreado para el fondo oscuro de la app: los
anillos, que venían en negro, van en claro.

El widget de anillos usa la tipografía del tema *Ateneo*: Ateneo Serif (Cormorant
Garamond con cifras de caja alta) y Cormorant SC, ambas con licencia SIL Open Font
License ([`android/LICENCIA-FUENTES.txt`](android/LICENCIA-FUENTES.txt)). El tema
Ateneo de la app usa además Jost para el texto y Noto Emoji para dibujar los emojis
en línea, con la misma licencia.

## Ideas para más adelante

- Gráfico de progresión de 1RM por ejercicio a lo largo del tiempo.
- Temporizador de descanso entre series.
- Recordatorios de agua a lo largo del día.
- Una app Android mínima que lea Health Connect y escriba en este historial:
  es el único camino real a la sincronización automática de pasos.
- Sincronización entre dispositivos (hoy el `.json` exportado cumple esa función).

## El resumen del día en la computadora 🖥️

Opcional y apagado de fábrica. Con una dirección cargada en **Ajustes → Escritorio**,
la app manda el resumen de hoy —el mismo que dibuja el widget: qué toca, cuánto
llevás, racha y nivel— a un script de Google en tu cuenta
([`escritorio/puente.gs`](escritorio/puente.gs)). La computadora lo lee de ahí;
la suite de Rainmeter *Ateneo* lo muestra como una fila de anillos.

Sale sólo el día. Ni historial, ni medidas, ni cargas del gimnasio: el script
guarda el último resumen y nada más, y sin el token no contesta.

1. En [script.google.com](https://script.google.com), un proyecto nuevo con el contenido de `escritorio/puente.gs`.
2. Ejecutá `crearToken` una vez: el token sale en el registro.
3. *Implementar → Nueva implementación → Aplicación web*. Ejecutar como: yo. Acceso: cualquier persona.
4. A la dirección que termina en `/exec` agregale `?token=` y el token. Esa misma va en Ajustes y en Rainmeter.

Los cambios seguidos se agrupan (sale uno cada 15 segundos como mucho) y un resumen
igual al anterior no se vuelve a mandar. Si la dirección se filtra, corré
`crearToken` de nuevo y la vieja deja de servir.
