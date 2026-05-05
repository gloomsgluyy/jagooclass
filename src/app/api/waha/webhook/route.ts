import { createHmac, timingSafeEqual } from "node:crypto"

import { NextResponse, type NextRequest } from "next/server"

import { runClassAgent } from "@/lib/agent-tools"
import { getOptionalEnv } from "@/lib/env"
import { createSupabaseAdminClient, getDefaultClassId } from "@/lib/supabase-admin"
import { parseAllowedWahaChatIds, sendWahaText } from "@/lib/waha"

type WahaWebhookPayload = {
  event?: string
  session?: string
  payload?: {
    id?: string | { _serialized?: string; id?: string }
    from?: string
    to?: string
    body?: string
    fromMe?: boolean
    participant?: string
    author?: string
  }
}

type WahaMessageId = string | { _serialized?: string; id?: string } | undefined

function validateWahaHmac(request: NextRequest, rawBody: string) {
  const hmacKey = getOptionalEnv("WAHA_WEBHOOK_HMAC_KEY")

  if (!hmacKey) {
    return true
  }

  const signature = request.headers.get("x-webhook-hmac")

  if (!signature) {
    return false
  }

  const expected = createHmac("sha512", hmacKey).update(rawBody).digest("hex")
  const actual = signature.replace(/^sha512=/, "")
  const expectedBuffer = Buffer.from(expected, "hex")
  const actualBuffer = Buffer.from(actual, "hex")

  if (expectedBuffer.length !== actualBuffer.length) {
    return false
  }

  return timingSafeEqual(expectedBuffer, actualBuffer)
}

function getProviderMessageId(id: WahaMessageId) {
  if (typeof id === "string") {
    return id
  }

  if (id && typeof id === "object") {
    return id._serialized ?? id.id ?? null
  }

  return null
}

function getChatId(payload: NonNullable<WahaWebhookPayload["payload"]>) {
  if (payload.from?.endsWith("@g.us")) {
    return payload.from
  }

  if (payload.to?.endsWith("@g.us")) {
    return payload.to
  }

  return payload.from ?? payload.to ?? ""
}

function shouldIgnoreEvent(webhook: WahaWebhookPayload) {
  if (!webhook.payload) {
    return true
  }

  if (webhook.payload.fromMe) {
    return true
  }

  return webhook.event !== "message" && webhook.event !== "message.any"
}

export async function POST(request: NextRequest) {
  const rawBody = await request.text()

  if (!validateWahaHmac(request, rawBody)) {
    return NextResponse.json(
      { ok: false, error: "Invalid WAHA webhook signature" },
      { status: 403 }
    )
  }

  let webhook: WahaWebhookPayload

  try {
    webhook = JSON.parse(rawBody) as WahaWebhookPayload
  } catch {
    return NextResponse.json(
      { ok: false, error: "Invalid WAHA payload" },
      { status: 400 }
    )
  }

  if (shouldIgnoreEvent(webhook)) {
    return NextResponse.json({ ok: true, ignored: true })
  }

  const payload = webhook.payload
  const inboundBody = payload?.body?.trim() ?? ""
  const chatId = payload ? getChatId(payload) : ""

  if (!payload || !inboundBody || !chatId) {
    return NextResponse.json({
      ok: true,
      ignored: true,
      reason: "missing_payload_body_or_chat",
    })
  }

  const allowedChatIds = parseAllowedWahaChatIds()

  if (allowedChatIds.size > 0 && !allowedChatIds.has(chatId)) {
    return NextResponse.json({
      ok: true,
      ignored: true,
      reason: "chat_not_allowed",
      chatId,
    })
  }

  const supabase = createSupabaseAdminClient()
  const classId = await getDefaultClassId()

  const { data: message, error: messageError } = await supabase
    .from("messages")
    .insert({
      provider: "waha",
      provider_message_id: getProviderMessageId(payload.id),
      direction: "inbound",
      from_number: payload.participant ?? payload.author ?? payload.from,
      to_number: chatId,
      body: inboundBody,
      class_id: classId,
      raw_payload: webhook,
    })
    .select("id")
    .single()

  if (messageError) {
    console.error(messageError)
    return NextResponse.json(
      { ok: false, error: "Database failed to store inbound message" },
      { status: 500 }
    )
  }

  try {
    const result = await runClassAgent({
      body: inboundBody,
      messageId: message.id,
      classId,
    })

    await supabase.from("agent_actions").insert({
      message_id: message.id,
      class_id: classId,
      intent: result.intent,
      confidence: result.confidence,
      status: result.status,
      tool_name: result.toolName,
      input: { body: inboundBody, chatId, provider: "waha" },
      output: result.output,
    })

    const delivery = await sendWahaText({
      chatId,
      text: result.reply,
      session: webhook.session,
    })

    await supabase.from("messages").insert({
      provider: "waha",
      provider_message_id: delivery.providerMessageId,
      direction: "outbound",
      from_number: "JagooClass",
      to_number: chatId,
      body: result.reply,
      class_id: classId,
      raw_payload: {
        responseTo: getProviderMessageId(payload.id),
        delivery,
      },
    })

    return NextResponse.json({
      ok: delivery.status !== "failed",
      action: result.intent,
      delivery,
    })
  } catch (error) {
    const messageText =
      error instanceof Error ? error.message : "Unknown agent error"

    await supabase.from("agent_actions").insert({
      message_id: message.id,
      class_id: classId,
      intent: "agent.error",
      confidence: 0,
      status: "failed",
      input: { body: inboundBody, chatId, provider: "waha" },
      output: {},
      error: messageText,
    })

    console.error(error)

    return NextResponse.json(
      { ok: false, error: "Agent failed to process WAHA message" },
      { status: 500 }
    )
  }
}
