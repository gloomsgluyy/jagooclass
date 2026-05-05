import { getOptionalEnv } from "@/lib/env"

export type WahaSendResult = {
  provider: "waha"
  status: "sent" | "queued" | "failed"
  providerMessageId: string | null
  error: string | null
}

function getWahaApiUrl() {
  const apiUrl = getOptionalEnv("WAHA_API_URL")

  return apiUrl?.replace(/\/$/, "")
}

export function toWahaChatId(recipient: string) {
  const trimmed = recipient.trim()

  if (trimmed.endsWith("@c.us") || trimmed.endsWith("@g.us")) {
    return trimmed
  }

  const digits = trimmed.replace(/^whatsapp:/, "").replace(/\D/g, "")

  if (!digits) {
    return trimmed
  }

  return `${digits}@c.us`
}

function getProviderMessageId(payload: unknown) {
  if (!payload || typeof payload !== "object") {
    return null
  }

  const value = payload as {
    id?: string | { _serialized?: string; id?: string }
    key?: { id?: string }
  }

  if (typeof value.id === "string") {
    return value.id
  }

  if (value.id && typeof value.id === "object") {
    return value.id._serialized ?? value.id.id ?? null
  }

  return value.key?.id ?? null
}

export async function sendWahaText({
  chatId,
  text,
  session,
}: {
  chatId: string
  text: string
  session?: string
}): Promise<WahaSendResult> {
  const apiUrl = getWahaApiUrl()
  const apiKey = getOptionalEnv("WAHA_API_KEY")
  const sessionName = session ?? getOptionalEnv("WAHA_SESSION") ?? "default"

  if (!apiUrl || !apiKey) {
    return {
      provider: "waha",
      status: "queued",
      providerMessageId: null,
      error: "WAHA_API_URL or WAHA_API_KEY is not configured",
    }
  }

  try {
    const response = await fetch(`${apiUrl}/api/sendText`, {
      method: "POST",
      headers: {
        Accept: "application/json",
        "Content-Type": "application/json",
        "X-Api-Key": apiKey,
      },
      body: JSON.stringify({
        chatId: toWahaChatId(chatId),
        text,
        session: sessionName,
      }),
    })

    const payload = (await response.json().catch(() => null)) as unknown

    if (!response.ok) {
      return {
        provider: "waha",
        status: "failed",
        providerMessageId: null,
        error:
          payload && typeof payload === "object"
            ? JSON.stringify(payload)
            : `WAHA returned HTTP ${response.status}`,
      }
    }

    return {
      provider: "waha",
      status: "sent",
      providerMessageId: getProviderMessageId(payload),
      error: null,
    }
  } catch (error) {
    return {
      provider: "waha",
      status: "failed",
      providerMessageId: null,
      error: error instanceof Error ? error.message : "Unknown WAHA error",
    }
  }
}

export function parseAllowedWahaChatIds() {
  return new Set(
    (getOptionalEnv("WAHA_ALLOWED_CHAT_IDS") ?? "")
      .split(",")
      .map((chatId) => chatId.trim())
      .filter(Boolean)
  )
}
