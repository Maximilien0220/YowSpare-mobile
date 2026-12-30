package com.yowyob.spare.loopback

import expo.modules.kotlin.Promise
import expo.modules.kotlin.exception.CodedException
import expo.modules.kotlin.modules.Module
import expo.modules.kotlin.modules.ModuleDefinition
import java.io.IOException
import java.net.InetAddress
import java.net.ServerSocket
import java.net.Socket
import kotlin.concurrent.thread

/**
 * Reçoit le retour de Yowyob One ID sur l'adresse locale du téléphone (RFC 8252, section 7.3).
 * Le serveur n'écoute que sur 127.0.0.1, le temps d'une connexion, et ne répond qu'à un seul chemin.
 */
class LoopbackModule : Module() {
  private var server: ServerSocket? = null

  override fun definition() = ModuleDefinition {
    Name("Loopback")

    AsyncFunction("waitForCallback") { port: Int, path: String, returnUrl: String, timeoutMs: Int, promise: Promise ->
      close()
      val socket = try {
        ServerSocket(port, 4, InetAddress.getByName("127.0.0.1"))
      } catch (error: IOException) {
        promise.reject(CodedException("ERR_LOOPBACK_PORT", "Port $port indisponible", error))
        return@AsyncFunction
      }
      server = socket
      thread(name = "yowspare-loopback") { listen(socket, path, returnUrl, timeoutMs, promise) }
    }

    Function("stop") { close() }

    OnDestroy { close() }
  }

  private fun listen(socket: ServerSocket, path: String, returnUrl: String, timeoutMs: Int, promise: Promise) {
    val deadline = System.currentTimeMillis() + timeoutMs
    try {
      while (true) {
        val remaining = deadline - System.currentTimeMillis()
        if (remaining <= 0) throw IOException("timeout")
        socket.soTimeout = remaining.toInt()
        val target = socket.accept().use { answer(it, path, returnUrl) }
        if (target != null) {
          promise.resolve(target)
          return
        }
      }
    } catch (error: IOException) {
      promise.reject(CodedException("ERR_LOOPBACK_CLOSED", "Aucun retour de connexion", error))
    } finally {
      close(socket)
    }
  }

  /** Renvoie le chemin demandé avec ses paramètres si c'est le retour attendu, sinon null. */
  private fun answer(client: Socket, path: String, returnUrl: String): String? {
    return try {
      client.soTimeout = READ_TIMEOUT_MS
      val requestLine = client.getInputStream().bufferedReader(Charsets.US_ASCII).readLine() ?: return null
      val (method, target) = requestLine.split(" ").let { it.getOrNull(0) to it.getOrNull(1) }
      val expected = method == "GET" && target != null && target.substringBefore('?') == path
      val body = if (expected) returnPage(returnUrl) else ""
      val status = if (expected) "200 OK" else "404 Not Found"
      val bytes = body.toByteArray(Charsets.UTF_8)
      val head = "HTTP/1.1 $status\r\n" +
        "Content-Type: text/html; charset=utf-8\r\n" +
        "Content-Length: ${bytes.size}\r\n" +
        "Cache-Control: no-store\r\n" +
        "Referrer-Policy: no-referrer\r\n" +
        "Connection: close\r\n\r\n"
      client.getOutputStream().apply {
        write(head.toByteArray(Charsets.US_ASCII))
        write(bytes)
        flush()
      }
      if (expected) target else null
    } catch (error: IOException) {
      // Une connexion ouverte d'avance par le navigateur puis abandonnée ne doit pas arrêter l'attente.
      null
    }
  }

  private fun returnPage(returnUrl: String) = """
    <!doctype html><html lang="fr"><head><meta charset="utf-8">
    <meta name="viewport" content="width=device-width,initial-scale=1"><title>YowSpare</title>
    <style>body{font:17px Roboto,sans-serif;color:#12264d;margin:0;display:grid;place-content:center;
    min-height:100vh;text-align:center;padding:0 24px}a{display:block;margin-top:20px;padding:15px 24px;
    background:#12264d;color:#fff;text-decoration:none;border-radius:4px}</style></head>
    <body>Connexion acceptée.<a href="$returnUrl">Revenir à YowSpare</a>
    <script>location.replace("$returnUrl")</script></body></html>
  """.trimIndent()

  private fun close(target: ServerSocket? = server) {
    try {
      target?.close()
    } catch (_: IOException) {
      // Déjà fermé.
    }
    if (target === server) server = null
  }

  private companion object {
    const val READ_TIMEOUT_MS = 5_000
  }
}
