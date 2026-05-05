import twilio from "twilio"

import { getOptionalEnv } from "@/lib/env"
import { createSupabaseAdminClient } from "@/lib/supabase-admin"
import { sendWahaText, toWahaChatId } from "@/lib/waha"

type AgentResult = {
  intent: string
  confidence: number
  reply: string
  toolName?: string
  status: "queued" | "done" | "failed"
  output: Record<string, unknown>
}

type StudentRecord = {
  id: string
  full_name: string
  whatsapp_number?: string | null
}

type AttendanceUpdate = {
  student_id: string
  student_name: string
  class_id: string
  status: string
  source: string
  note: string
  confidence: number
  matched_by: string
}

const attendanceTerms = [
  ["sakit", "sick"],
  ["izin", "permit"],
  ["alfa", "absent"],
] as const

const commonNameTokens = new Set([
  "ahmad",
  "mohamad",
  "mohammad",
  "muhamad",
  "muhammad",
  "putra",
  "putri",
  "siti",
])

function normalizeName(value: string) {
  return value
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, " ")
    .replace(/\s+/g, " ")
    .trim()
}

function tokenizeName(value: string) {
  return normalizeName(value)
    .split(" ")
    .filter((token) => token.length > 2 && !commonNameTokens.has(token))
}

function hasToken(value: string, token: string) {
  return value.split(" ").includes(token)
}

function detectAttendanceMessage(body: string) {
  const normalized = normalizeName(body)
  return attendanceTerms.some(([term]) => normalized.includes(term))
}

function statusLabel(status: string) {
  if (status === "sick") return "sakit"
  if (status === "permit") return "izin"
  if (status === "absent") return "alfa"
  return "hadir"
}

function buildTokenCounts(students: StudentRecord[]) {
  const counts = new Map<string, number>()

  for (const student of students) {
    const uniqueTokens = new Set(tokenizeName(student.full_name))

    for (const token of uniqueTokens) {
      counts.set(token, (counts.get(token) ?? 0) + 1)
    }
  }

  return counts
}

function findStudentNameMatch({
  normalizedBody,
  student,
  tokenCounts,
}: {
  normalizedBody: string
  student: StudentRecord
  tokenCounts: Map<string, number>
}) {
  const normalizedName = normalizeName(student.full_name)
  const exactIndex = normalizedBody.indexOf(normalizedName)

  if (exactIndex >= 0) {
    return {
      index: exactIndex,
      length: normalizedName.length,
      confidence: 0.96,
      matchedBy: "full_name",
    }
  }

  const tokens = tokenizeName(student.full_name)

  for (let index = 0; index < tokens.length - 1; index += 1) {
    const phrase = `${tokens[index]} ${tokens[index + 1]}`
    const phraseIndex = normalizedBody.indexOf(phrase)

    if (phraseIndex >= 0) {
      return {
        index: phraseIndex,
        length: phrase.length,
        confidence: 0.88,
        matchedBy: "two_name_tokens",
      }
    }
  }

  const uniqueMatches = tokens
    .filter((token) => tokenCounts.get(token) === 1 && hasToken(normalizedBody, token))
    .map((token) => ({
      token,
      index: normalizedBody.indexOf(token),
    }))
    .filter((match) => match.index >= 0)
    .sort((a, b) => a.index - b.index)

  if (uniqueMatches.length >= 2) {
    return {
      index: uniqueMatches[0].index,
      length: uniqueMatches[uniqueMatches.length - 1].index - uniqueMatches[0].index + uniqueMatches[uniqueMatches.length - 1].token.length,
      confidence: 0.84,
      matchedBy: "unique_name_tokens",
    }
  }

  if (uniqueMatches.length === 1) {
    return {
      index: uniqueMatches[0].index,
      length: uniqueMatches[0].token.length,
      confidence: 0.74,
      matchedBy: "unique_name_token",
    }
  }

  return null
}

function findAttendanceStatusNear({
  normalizedBody,
  index,
  length,
}: {
  normalizedBody: string
  index: number
  length: number
}) {
  const after = normalizedBody.slice(index + length, index + length + 36)
  const before = normalizedBody.slice(Math.max(0, index - 18), index)

  return (
    attendanceTerms.find(([keyword]) => hasToken(after, keyword)) ??
    attendanceTerms.find(([keyword]) => hasToken(before, keyword))
  )
}

function getTwilioRestClient() {
  const accountSid = getOptionalEnv("TWILIO_ACCOUNT_SID")
  const authToken = getOptionalEnv("TWILIO_AUTH_TOKEN")

  if (!accountSid || !authToken || !accountSid.startsWith("AC")) {
    return null
  }

  return twilio(accountSid, authToken)
}

function getWhatsAppProviderPreference() {
  return getOptionalEnv("WHATSAPP_PROVIDER")?.toLowerCase() ?? "waha"
}

function hasRealTwilioOutboundConfig() {
  const from = getOptionalEnv("TWILIO_WHATSAPP_FROM")
  const client = getTwilioRestClient()

  return Boolean(from && client)
}

async function sendWhatsAppNotification({
  to,
  body,
}: {
  to: string
  body: string
}) {
  const from = getOptionalEnv("TWILIO_WHATSAPP_FROM")
  const client = getTwilioRestClient()
  const preference = getWhatsAppProviderPreference()

  const tryTwilio = async () => {
    if (!from || !client || !hasRealTwilioOutboundConfig()) {
      return {
        status: "queued",
        providerMessageId: null,
        error: "Twilio outbound env is not configured",
      }
    }

    try {
      const message = await client.messages.create({
        from,
        to,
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

  const tryWaha = async () =>
    sendWahaText({
      chatId: toWahaChatId(to),
      text: body,
    })

  const providers = preference === "twilio" ? [tryTwilio, tryWaha] : [tryWaha, tryTwilio]
  let lastResult:
    | Awaited<ReturnType<typeof tryTwilio>>
    | Awaited<ReturnType<typeof tryWaha>>
    | null = null

  for (const provider of providers) {
    lastResult = await provider()

    if (lastResult.status === "sent") {
      return lastResult
    }
  }

  return (
    lastResult ?? {
      status: "queued",
      providerMessageId: null,
      error: "No WhatsApp provider configured",
    }
  )
}

export async function runClassAgent({
  body,
  messageId,
  classId,
}: {
  body: string
  messageId?: string
  classId: string
}): Promise<AgentResult> {
  if (detectAttendanceMessage(body)) {
    return updateAttendanceFromText({ body, messageId, classId })
  }

  if (/tugas|reminder|ingatkan/i.test(body)) {
    return sendAutonomousTaskReminder({ body, classId })
  }

  if (/siapa|pantau|prioritas|risiko/i.test(body)) {
    return {
      intent: "risk.summary",
      confidence: 0.86,
      status: "done",
      toolName: "get_risk_students",
      reply:
        "Saya sedang memantau kombinasi presensi dan tugas. Buka dashboard JagooClass untuk melihat siswa prioritas dan alasan rekomendasinya.",
      output: { dashboardTab: "AI Agent" },
    }
  }

  return {
    intent: "general.question",
    confidence: 0.72,
    status: "done",
    reply:
      "Pesan diterima. Saat ini agent production menangani presensi, reminder tugas, dan analisis siswa prioritas.",
    output: {},
  }
}

async function updateAttendanceFromText({
  body,
  classId,
}: {
  body: string
  messageId?: string
  classId: string
}): Promise<AgentResult> {
  const supabase = createSupabaseAdminClient()
  const { data: students, error } = await supabase
    .from("students")
    .select("id, full_name")
    .eq("class_id", classId)
    .eq("active", true)

  if (error) {
    throw error
  }

  const normalizedBody = normalizeName(body)
  const studentRecords = (students ?? []) as StudentRecord[]
  const tokenCounts = buildTokenCounts(studentRecords)
  const updates: AttendanceUpdate[] = []

  for (const student of studentRecords) {
    const match = findStudentNameMatch({
      normalizedBody,
      student,
      tokenCounts,
    })

    if (!match) {
      continue
    }

    const term = findAttendanceStatusNear({
      normalizedBody,
      index: match.index,
      length: match.length,
    })

    if (term) {
      updates.push({
        student_id: student.id,
        student_name: student.full_name,
        class_id: classId,
        status: term[1],
        source: "agent-whatsapp",
        note: `Parsed from WhatsApp: ${body}`,
        confidence: match.confidence,
        matched_by: match.matchedBy,
      })
    }
  }

  if (updates.length === 0) {
    return {
      intent: "attendance.update",
      confidence: 0.48,
      status: "done",
      toolName: "attendance_clarification",
      reply:
        "Saya mendeteksi presensi, tetapi nama belum cukup cocok dengan database. Kirim ulang dengan format: Nama Siswa sakit/izin/alfa.",
      output: { unresolved: true, updates: [] },
    }
  }

  const { error: upsertError } = await supabase.from("attendance").upsert(
    updates.map((update) => ({
      student_id: update.student_id,
      class_id: update.class_id,
      status: update.status,
      source: update.source,
      note: update.note,
      attendance_date: new Date().toISOString().slice(0, 10),
    })),
    {
      onConflict: "student_id,attendance_date",
    }
  )

  if (upsertError) {
    throw upsertError
  }

  const updateText = updates
    .map((update) => `${update.student_name} ${statusLabel(update.status)}`)
    .join(", ")

  return {
    intent: "attendance.update",
    confidence: Math.min(
      0.97,
      updates.reduce((total, update) => total + update.confidence, 0) /
        updates.length
    ),
    status: "done",
    toolName: "update_attendance",
    reply: `Presensi otomatis diperbarui untuk ${updates.length} siswa: ${updateText}.`,
    output: { updates },
  }
}

async function sendAutonomousTaskReminder({
  body,
  classId,
}: {
  body: string
  classId: string
}): Promise<AgentResult> {
  const supabase = createSupabaseAdminClient()

  const { data: task, error: taskError } = await supabase
    .from("tasks")
    .select("id, title, subject, due_at")
    .eq("class_id", classId)
    .eq("status", "active")
    .order("due_at", { ascending: true })
    .limit(1)
    .maybeSingle()

  if (taskError) {
    throw taskError
  }

  if (!task) {
    return {
      intent: "task.reminder",
      confidence: 0.66,
      status: "done",
      toolName: "task_reminder_no_active_task",
      reply:
        "Saya menangkap intent reminder tugas, tetapi belum ada tugas aktif di database. Tidak ada pesan yang dikirim.",
      output: { reminderSent: false, reason: "no_active_task", sourceMessage: body },
    }
  }

  const { data: submissions, error: submissionError } = await supabase
    .from("task_submissions")
    .select("student_id, status")
    .eq("task_id", task.id)
    .neq("status", "submitted")

  if (submissionError) {
    throw submissionError
  }

  const targetIds = (submissions ?? []).map((submission) => submission.student_id)

  if (targetIds.length === 0) {
    return {
      intent: "task.reminder",
      confidence: 0.9,
      status: "done",
      toolName: "task_reminder_no_missing_students",
      reply: `Tugas ${task.title} sudah aman. Tidak ada siswa yang perlu diingatkan.`,
      output: { task, targetCount: 0 },
    }
  }

  const { data: students, error: studentsError } = await supabase
    .from("students")
    .select("id, full_name, whatsapp_number")
    .eq("class_id", classId)
    .eq("active", true)
    .in("id", targetIds)
    .not("whatsapp_number", "is", null)

  if (studentsError) {
    throw studentsError
  }

  const recipients = ((students ?? []) as StudentRecord[]).filter(
    (student) => student.whatsapp_number
  )

  if (recipients.length === 0) {
    return {
      intent: "task.reminder",
      confidence: 0.82,
      status: "done",
      toolName: "task_reminder_no_whatsapp_targets",
      reply:
        "Saya menemukan siswa yang belum mengumpulkan, tetapi nomor WhatsApp mereka belum terisi di database.",
      output: { task, targetCount: targetIds.length, sentCount: 0 },
    }
  }

  const reminderBody = `Reminder JagooClass: tugas ${task.title} (${task.subject}) belum tercatat terkumpul. Deadline: ${new Date(
    task.due_at
  ).toLocaleString("id-ID", { dateStyle: "medium", timeStyle: "short" })}.`

  const deliveries = []

  for (const student of recipients) {
    const delivery = await sendWhatsAppNotification({
      to: student.whatsapp_number as string,
      body: reminderBody,
    })

    deliveries.push({
      student_id: student.id,
      student_name: student.full_name,
      to: student.whatsapp_number,
      ...delivery,
    })

    await supabase.from("notification_logs").insert({
      class_id: classId,
      channel: "whatsapp",
      recipient: student.whatsapp_number,
      body: reminderBody,
      status: delivery.status,
      provider_message_id: delivery.providerMessageId,
    })
  }

  const sentCount = deliveries.filter((delivery) => delivery.status === "sent").length
  const queuedCount = deliveries.filter((delivery) => delivery.status === "queued").length
  const failedCount = deliveries.filter((delivery) => delivery.status === "failed").length

  return {
    intent: "task.reminder",
    confidence: 0.9,
    status: failedCount > 0 && sentCount === 0 && queuedCount === 0 ? "failed" : "done",
    toolName: "send_task_reminder",
    reply: `Reminder tugas berjalan otomatis untuk ${recipients.length} siswa. Terkirim ${sentCount}, antre ${queuedCount}, gagal ${failedCount}.`,
    output: {
      task,
      sourceMessage: body,
      deliveries,
      sentCount,
      queuedCount,
      failedCount,
    },
  }
}
