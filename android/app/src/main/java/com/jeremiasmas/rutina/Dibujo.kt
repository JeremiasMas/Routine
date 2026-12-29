package com.jeremiasmas.rutina

import android.content.Context
import android.graphics.Bitmap
import android.graphics.Canvas
import android.graphics.Color
import android.graphics.Paint
import android.graphics.RectF
import android.graphics.Typeface
import android.util.TypedValue
import kotlin.math.max
import kotlin.math.min

/**
 * Anillos y barras para los widgets.
 *
 * Un widget no dibuja: RemoteViews sólo sabe poner texto, visibilidad y
 * colores en vistas que ya existen, y no hay ninguna que haga un arco. Así
 * que el anillo se pinta acá en un Bitmap y se manda con setImageViewBitmap.
 *
 * Todo entra en dp y sale en píxeles de esta pantalla: un tamaño fijo en px
 * se vería diminuto en un teléfono denso y gigante en uno viejo.
 */
object Dibujo {

  /** Un arco del anillo: cuánto va cumplido y de qué color. */
  data class Arco(val pct: Float, val color: Int)

  /** Lo que queda del anillo sin cumplir, en el mismo color pero apagado. */
  private const val ALFA_PISTA = 46

  /** Qué parte del lado ocupa el trazo cuando hay un solo anillo. */
  private const val GROSOR = 0.17f

  /** Y qué parte de su franja cuando son varios. El resto es el aire entre ellos. */
  private const val PARTE_DE_LA_FRANJA = 0.62f

  /**
   * Qué parte del radio queda libre en el medio.
   *
   * Sin esto, repartir el radio entre seis aros deja al de más adentro con el
   * tamaño de un punto: deja de leerse como un aro. El hueco le saca a todos
   * un poco de grosor y le devuelve al último su forma.
   */
  private const val HUECO = 0.22f

  /** En trazo fino (Ateneo) el aro es un hilo: menos franja y menos lado. */
  private const val PARTE_FINA = 0.4f
  private const val GROSOR_FINO = 0.08f

  private fun px(c: Context, dp: Float) = dp * c.resources.displayMetrics.density

  /**
   * Anillos concéntricos, el primero por fuera.
   *
   * El radio se reparte en una franja por anillo, así que entran los que sean
   * sin que el de adentro se cierre sobre sí mismo. El trazo nunca pasa del
   * grosor de un anillo solo: si no, con uno quedaría un disco en vez de un aro.
   *
   * @param ladoDp el lado del cuadrado, en dp
   * @param arcos  de afuera hacia adentro
   * @param centro texto en el medio, o null
   * @param fino   trazo de hilo en vez de banda
   */
  fun anillos(
    c: Context,
    ladoDp: Float,
    arcos: List<Arco>,
    centro: String? = null,
    colorCentro: Int = Color.WHITE,
    fino: Boolean = false,
  ): Bitmap {
    val lado = max(1f, px(c, ladoDp))
    val bitmap = Bitmap.createBitmap(lado.toInt(), lado.toInt(), Bitmap.Config.ARGB_8888)
    val lienzo = Canvas(bitmap)

    val pincel = Paint(Paint.ANTI_ALIAS_FLAG).apply {
      style = Paint.Style.STROKE
      strokeCap = Paint.Cap.ROUND
    }
    val medio = lado / 2f
    // El píxel de más es para que el suavizado del borde no quede cortado.
    val radioMax = medio - 1f
    val franja = radioMax * (1f - HUECO) / max(1, arcos.size)
    val grosor = if (fino) min(franja * PARTE_FINA, lado * GROSOR_FINO)
      else min(franja * PARTE_DE_LA_FRANJA, lado * GROSOR)
    pincel.strokeWidth = grosor

    for ((i, arco) in arcos.withIndex()) {
      val radio = radioMax - franja * i - grosor / 2f
      if (radio <= 0f) break

      pincel.color = arco.color
      pincel.alpha = ALFA_PISTA
      lienzo.drawCircle(medio, medio, radio, pincel)

      val parte = min(1f, max(0f, arco.pct))
      if (parte <= 0f) continue
      pincel.alpha = 255
      val caja = RectF(medio - radio, medio - radio, medio + radio, medio + radio)
      // Arranca arriba y gira como un reloj, que es como se lee un progreso.
      lienzo.drawArc(caja, -90f, parte * 360f, false, pincel)
    }

    if (!centro.isNullOrEmpty()) {
      val texto = Paint(Paint.ANTI_ALIAS_FLAG).apply {
        color = colorCentro
        typeface = Typeface.create(Typeface.DEFAULT, Typeface.BOLD)
        textAlign = Paint.Align.CENTER
        textSize = lado * if (centro.length > 3) 0.21f else 0.26f
      }
      // baseline, no centro: drawText apoya el texto en la línea de base.
      lienzo.drawText(centro, medio, medio - (texto.descent() + texto.ascent()) / 2f, texto)
    }
    return bitmap
  }

  /** Una barra redondeada que se llena de izquierda a derecha. */
  fun barra(c: Context, anchoDp: Float, altoDp: Float, pct: Float, colorRelleno: Int): Bitmap {
    val ancho = max(1f, px(c, anchoDp))
    val alto = max(1f, px(c, altoDp))
    val bitmap = Bitmap.createBitmap(ancho.toInt(), alto.toInt(), Bitmap.Config.ARGB_8888)
    val lienzo = Canvas(bitmap)
    val radio = alto / 2f

    val pincel = Paint(Paint.ANTI_ALIAS_FLAG).apply { color = colorRelleno }
    pincel.alpha = ALFA_PISTA
    lienzo.drawRoundRect(RectF(0f, 0f, ancho, alto), radio, radio, pincel)

    val parte = min(1f, max(0f, pct))
    if (parte > 0f) {
      pincel.alpha = 255
      // Nunca más angosto que un círculo: con 2% quedaría una astilla.
      val hasta = max(alto, ancho * parte)
      lienzo.drawRoundRect(RectF(0f, 0f, hasta, alto), radio, radio, pincel)
    }
    return bitmap
  }

  /** Una línea de la lista: el nombre, la medida y el color de la medida. */
  data class Fila(val nombre: String, val valor: String, val color: Int)

  private fun sp(c: Context, sp: Float) =
    TypedValue.applyDimension(TypedValue.COMPLEX_UNIT_SP, sp, c.resources.displayMetrics)

  /** Un renglón: un rótulo opcional («faltan») y las filas separadas por « · ». */
  data class Linea(val rotulo: String?, val filas: List<Fila>)

  private class Pinceles(c: Context, tam: Float, colorTenue: Int, colorSombra: Int) {
    val sombra = px(c, 3f)
    val hueco = px(c, 5f)
    val nombre = Paint(Paint.ANTI_ALIAS_FLAG).apply {
      typeface = c.resources.getFont(R.font.ateneo_versalitas)
      textSize = sp(c, tam * 10f / 12f)
      letterSpacing = 0.08f
      color = colorTenue
      setShadowLayer(sombra, 0f, px(c, 1f), colorSombra)
    }
    val valor = Paint(Paint.ANTI_ALIAS_FLAG).apply {
      typeface = c.resources.getFont(R.font.ateneo_serif)
      textSize = sp(c, tam)
      setShadowLayer(sombra, 0f, px(c, 1f), colorSombra)
    }

    fun ancho(l: Linea): Float {
      var x = l.rotulo?.let { nombre.measureText(it) + 2 * hueco } ?: 0f
      for ((i, f) in l.filas.withIndex()) {
        if (i > 0) x += valor.measureText(SEP)
        x += nombre.measureText(f.nombre) + (if (f.nombre.isEmpty() || f.valor.isEmpty()) 0f else hueco) +
          valor.measureText(f.valor)
      }
      return x
    }
  }

  private const val SEP = " · "

  /** El renglón entero, sin cortar nada: el ancho lo resuelve [renglones] achicando la letra. */
  private fun renglon(p: Pinceles, l: Linea, colorTenue: Int): Bitmap {
    val m = p.valor.fontMetrics
    val bitmap = Bitmap.createBitmap(
      max(1, (p.ancho(l) + 2 * p.sombra).toInt()),
      max(1, (m.descent - m.ascent + 2 * p.sombra).toInt()),
      Bitmap.Config.ARGB_8888,
    )
    val lienzo = Canvas(bitmap)
    val base = p.sombra - m.ascent
    var x = p.sombra
    l.rotulo?.let {
      lienzo.drawText(it, x, base, p.nombre)
      x += p.nombre.measureText(it) + 2 * p.hueco
    }
    for ((i, f) in l.filas.withIndex()) {
      if (i > 0) {
        p.valor.color = colorTenue
        lienzo.drawText(SEP, x, base, p.valor)
        x += p.valor.measureText(SEP)
      }
      lienzo.drawText(f.nombre, x, base, p.nombre)
      x += p.nombre.measureText(f.nombre) + (if (f.nombre.isEmpty() || f.valor.isEmpty()) 0f else p.hueco)
      p.valor.color = f.color
      lienzo.drawText(f.valor, x, base, p.valor)
      x += p.valor.measureText(f.valor)
    }
    return bitmap
  }

  /**
   * Los renglones uno debajo del otro, alineados a la izquierda, con todo lo
   * que traen: si no entran en el ancho, se achica la letra de todos por
   * igual, que es mejor que esconder una actividad detrás de un «+N». El aire
   * de la sombra de cada uno se monta sobre el del siguiente.
   */
  fun renglones(
    c: Context,
    lineas: List<Linea>,
    anchoMaxDp: Float,
    colorTenue: Int,
    colorSombra: Int,
    tam: Float,
  ): Bitmap {
    if (lineas.isEmpty()) return Bitmap.createBitmap(1, 1, Bitmap.Config.ARGB_8888)
    var t = tam
    // Dos pasadas: el hueco y la sombra no se achican con la letra.
    repeat(2) {
      val p = Pinceles(c, t, colorTenue, colorSombra)
      val ancho = lineas.maxOf { p.ancho(it) } + 2 * p.sombra
      val limite = px(c, anchoMaxDp)
      if (ancho > limite) t = (t * limite / ancho * 0.98f).coerceAtLeast(TAM_MIN)
    }
    val p = Pinceles(c, t, colorTenue, colorSombra)
    val partes = lineas.map { renglon(p, it, colorTenue) }
    val solape = px(c, 4f).toInt()
    val alto = partes.sumOf { it.height } - solape * (partes.size - 1)
    val bitmap = Bitmap.createBitmap(max(1, partes.maxOf { it.width }), max(1, alto), Bitmap.Config.ARGB_8888)
    val lienzo = Canvas(bitmap)
    var y = 0f
    for (parte in partes) {
      lienzo.drawBitmap(parte, 0f, y, null)
      y += parte.height - solape
    }
    return bitmap
  }

  /** Más chico que esto ya no se lee en la pantalla de bloqueo. */
  private const val TAM_MIN = 7f
}
