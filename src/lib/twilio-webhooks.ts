import twilio from "twilio"
import type { NextRequest } from "next/server"

import { getOptionalEnv } from "@/lib/env"

export function formDataToRecord(formData: FormData) {
  const values: Record<string, string> = {}

  for (const [key, value] of formData.entries()) {
    values[key] = typeof value === "string" ? value : value.name
  }

  return values
}

export function buildTwilioWebhookUrl(request: NextRequest, pathname: string) {
  const publicUrl = getOptionalEnv("APP_PUBLIC_URL")

  if (publicUrl) {
    return `${publicUrl.replace(/\/$/, "")}${pathname}`
  }

  return request.url
}

export function validateTwilioSignature(
  request: NextRequest,
  params: Record<string, string>,
  pathname: string
) {
  const authToken = getOptionalEnv("TWILIO_AUTH_TOKEN")
  const skipValidation = getOptionalEnv("SKIP_TWILIO_SIGNATURE_VALIDATION") === "true"

  if (skipValidation) {
    return true
  }

  if (!authToken) {
    return false
  }

  const signature = request.headers.get("x-twilio-signature")

  if (!signature) {
    return false
  }

  const validationUrl = buildTwilioWebhookUrl(request, pathname)

  return twilio.validateRequest(authToken, signature, validationUrl, params)
}
