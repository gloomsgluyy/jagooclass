import { NextResponse, type NextRequest } from "next/server"

import { runClassAgent } from "@/lib/agent-tools"
import { createSupabaseAdminClient, getDefaultClassId } from "@/lib/supabase-admin"
import {
  formDataToRecord,
  validateTwilioSignature,
} from "@/lib/twilio-webhooks"

function xmlEscape(value: string) {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&apos;")
}

function twiml(message: string) {
  return new NextResponse(
    `<?xml version="1.0" encoding="UTF-8"?><Response><Message>${xmlEscape(
      message
    )}</Message></Response>`,
    {
      headers: {
        "Content-Type": "text/xml; charset=utf-8",
      },
    }
  )
}

export async function POST(request: NextRequest) {
  const formData = await request.formData()
  const params = formDataToRecord(formData)

  if (!validateTwilioSignature(request, params, "/api/twilio/whatsapp")) {
    return new NextResponse("Invalid Twilio signature", { status: 403 })
  }

  const supabase = createSupabaseAdminClient()
  const classId = await getDefaultClassId()
  const inboundBody = params.Body || ""

  const { data: message, error: messageError } = await supabase
    .from("messages")
    .insert({
      provider: "twilio",
      provider_message_id: params.MessageSid,
      direction: "inbound",
      from_number: params.From,
      to_number: params.To,
      body: inboundBody,
      class_id: classId,
      raw_payload: params,
    })
    .select("id")
    .single()

  if (messageError) {
    console.error(messageError)
    return twiml("Pesan diterima, tetapi database sedang bermasalah. Coba lagi nanti.")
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
      input: { body: inboundBody },
      output: result.output,
    })

    await supabase.from("messages").insert({
      provider: "twilio",
      direction: "outbound",
      from_number: params.To,
      to_number: params.From,
      body: result.reply,
      class_id: classId,
      raw_payload: { responseTo: params.MessageSid },
    })

    return twiml(result.reply)
  } catch (error) {
    const messageText =
      error instanceof Error ? error.message : "Unknown agent error"

    await supabase.from("agent_actions").insert({
      message_id: message.id,
      class_id: classId,
      intent: "agent.error",
      confidence: 0,
      status: "failed",
      input: { body: inboundBody },
      output: {},
      error: messageText,
    })

    console.error(error)
    return twiml("Agent JagooClass sedang bermasalah. Pesan sudah dicatat.")
  }
}
