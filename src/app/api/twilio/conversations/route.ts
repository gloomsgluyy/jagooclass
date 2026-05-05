import { NextResponse, type NextRequest } from "next/server"
import twilio from "twilio"

import { runClassAgent } from "@/lib/agent-tools"
import { getOptionalEnv } from "@/lib/env"
import { createSupabaseAdminClient, getDefaultClassId } from "@/lib/supabase-admin"
import {
  formDataToRecord,
  validateTwilioSignature,
} from "@/lib/twilio-webhooks"

const AGENT_AUTHOR = "JagooClass"

function getTwilioRestClient() {
  const accountSid = getOptionalEnv("TWILIO_ACCOUNT_SID")
  const authToken = getOptionalEnv("TWILIO_AUTH_TOKEN")

  if (!accountSid || !authToken) {
    return null
  }

  return twilio(accountSid, authToken)
}

async function sendConversationReply({
  conversationSid,
  body,
}: {
  conversationSid: string
  body: string
}) {
  const client = getTwilioRestClient()

  if (!client) {
    return {
      status: "queued",
      providerMessageId: null,
      error: "Twilio REST env is not configured",
    }
  }

  try {
    const message = await client.conversations.v1
      .conversations(conversationSid)
      .messages.create({
        author: AGENT_AUTHOR,
        body,
      })

    return {
      status: "sent",
      providerMessageId: message.sid,
      error: null,
    }
  } catch (error) {
    return {
      status: "failed",
      providerMessageId: null,
      error: error instanceof Error ? error.message : "Unknown Twilio error",
    }
  }
}

function shouldIgnoreConversationEvent(params: Record<string, string>) {
  const eventType = params.EventType
  const author = params.Author?.toLowerCase()

  if (eventType && eventType !== "onMessageAdded" && eventType !== "onMessageAdd") {
    return true
  }

  return author === AGENT_AUTHOR.toLowerCase()
}

export async function POST(request: NextRequest) {
  const formData = await request.formData()
  const params = formDataToRecord(formData)

  if (!validateTwilioSignature(request, params, "/api/twilio/conversations")) {
    return NextResponse.json(
      { ok: false, error: "Invalid Twilio signature" },
      { status: 403 }
    )
  }

  if (shouldIgnoreConversationEvent(params)) {
    return NextResponse.json({ ok: true, ignored: true })
  }

  const conversationSid = params.ConversationSid
  const inboundBody = params.Body || ""

  if (!conversationSid || !inboundBody.trim()) {
    return NextResponse.json({
      ok: true,
      ignored: true,
      reason: "missing_conversation_or_body",
    })
  }

  const supabase = createSupabaseAdminClient()
  const classId = await getDefaultClassId()

  const { data: message, error: messageError } = await supabase
    .from("messages")
    .insert({
      provider: "twilio-conversations",
      provider_message_id: params.MessageSid,
      direction: "inbound",
      from_number: params.Author || params.ParticipantSid,
      to_number: conversationSid,
      body: inboundBody,
      class_id: classId,
      raw_payload: params,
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
      input: { body: inboundBody, conversationSid },
      output: result.output,
    })

    const delivery = await sendConversationReply({
      conversationSid,
      body: result.reply,
    })

    await supabase.from("messages").insert({
      provider: "twilio-conversations",
      provider_message_id: delivery.providerMessageId,
      direction: "outbound",
      from_number: AGENT_AUTHOR,
      to_number: conversationSid,
      body: result.reply,
      class_id: classId,
      raw_payload: {
        responseTo: params.MessageSid,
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
      input: { body: inboundBody, conversationSid },
      output: {},
      error: messageText,
    })

    console.error(error)

    return NextResponse.json(
      { ok: false, error: "Agent failed to process conversation message" },
      { status: 500 }
    )
  }
}
