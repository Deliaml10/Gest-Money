package expo.modules.lectortickets

import android.net.Uri
import com.google.mlkit.vision.common.InputImage
import com.google.mlkit.vision.text.TextRecognition
import com.google.mlkit.vision.text.latin.TextRecognizerOptions
import expo.modules.kotlin.Promise
import expo.modules.kotlin.modules.Module
import expo.modules.kotlin.modules.ModuleDefinition
import java.io.File

// Lee el texto de la foto de un ticket dentro del propio móvil (Google ML Kit, sin internet).
// Devuelve cada línea de texto con su posición, para poder rehacer las filas del ticket
// (nombre del producto a la izquierda, precio a la derecha).
class LectorTicketsModule : Module() {
  override fun definition() = ModuleDefinition {
    Name("LectorTickets")

    AsyncFunction("leer") { uri: String, promise: Promise ->
      try {
        val context = appContext.reactContext ?: throw IllegalStateException("La app no está lista")
        val parsed = if (uri.startsWith("/")) Uri.fromFile(File(uri)) else Uri.parse(uri)
        // fromFilePath corrige también la rotación de la foto (EXIF)
        val imagen = InputImage.fromFilePath(context, parsed)
        val lector = TextRecognition.getClient(TextRecognizerOptions.DEFAULT_OPTIONS)
        lector.process(imagen)
          .addOnSuccessListener { resultado ->
            val lineas = ArrayList<Map<String, Any?>>()
            for (bloque in resultado.textBlocks) {
              for (linea in bloque.lines) {
                val caja = linea.boundingBox ?: continue
                lineas.add(
                  mapOf(
                    "texto" to linea.text,
                    "x" to caja.left.toDouble(),
                    "y" to caja.top.toDouble(),
                    "ancho" to caja.width().toDouble(),
                    "alto" to caja.height().toDouble(),
                    "angulo" to linea.angle.toDouble()
                  )
                )
              }
            }
            lector.close()
            promise.resolve(
              mapOf(
                "lineas" to lineas,
                "anchoImagen" to imagen.width.toDouble(),
                "altoImagen" to imagen.height.toDouble()
              )
            )
          }
          .addOnFailureListener { error ->
            lector.close()
            promise.reject("ERR_LECTURA", error.message ?: "No se ha podido leer la foto", error)
          }
      } catch (error: Exception) {
        promise.reject("ERR_LECTURA", error.message ?: "No se ha podido abrir la foto", error)
      }
    }
  }
}
