// Integraciones de TutorBot: webhook de n8n y deep links de Telegram.

export function normalizarBotUsername(valor) {
  return String(valor ?? "")
    .trim()
    .replace(/^https?:\/\/(www\.)?t\.me\//i, "")
    .replace(/^@+/, "")
    .split(/[/?]/)[0]
    .trim();
}

export function botUsernameValido(valor) {
  return /^[A-Za-z0-9_]{5,32}$/.test(normalizarBotUsername(valor));
}

export function telegramUrl(username) {
  const bot = normalizarBotUsername(username);
  return botUsernameValido(bot) ? `https://t.me/${bot}` : "https://t.me/";
}

/** Payload de Telegram: entre 1 y 64 caracteres ASCII alfanuméricos, "_" o "-". */
export function telegramDeepLink(username, tutoriaId) {
  const id = String(tutoriaId ?? "").trim();
  if (!/^[A-Za-z0-9_-]{1,64}$/.test(id)) {
    throw new TypeError("El ID de tutoría no es válido para un enlace de Telegram.");
  }
  return `${telegramUrl(username)}?start=${id}`;
}

export function webhookUrlValida(valor) {
  try {
    const url = new URL(valor);
    return url.protocol === "https:" || url.protocol === "http:";
  } catch {
    return false;
  }
}

/**
 * Envía un evento JSON a n8n y siempre devuelve un objeto serializable.
 * El navegador exige que n8n permita CORS. No agregues secretos al payload.
 */
export async function enviarWebhook(url, payload, timeoutMs = 12000) {
  if (!webhookUrlValida(url)) {
    return { ok: false, status: 0, body: "Ingresa una URL HTTP o HTTPS válida." };
  }

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), timeoutMs);

  try {
    const response = await fetch(url, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
      signal: controller.signal,
    });
    const body = (await response.text()).slice(0, 2000);
    return { ok: response.ok, status: response.status, body };
  } catch (error) {
    const motivo = error instanceof DOMException && error.name === "AbortError"
      ? "La conexión superó el tiempo de espera."
      : "Sin respuesta. Revisa la URL, HTTPS y la configuración CORS de n8n.";
    return { ok: false, status: 0, body: motivo };
  } finally {
    clearTimeout(timeout);
  }
}
