import { readFileSync } from "node:fs"
import { createClient } from "@supabase/supabase-js"

import { loadEnvFile } from "./load-env.mjs"

loadEnvFile()

const {
  NEXT_PUBLIC_SUPABASE_URL,
  SUPABASE_SERVICE_ROLE_KEY,
  STUDENTS_CSV,
  STUDENTS_CLASS_NAME = "XI SIJA 2",
} = process.env

if (!NEXT_PUBLIC_SUPABASE_URL || !SUPABASE_SERVICE_ROLE_KEY) {
  throw new Error("Missing NEXT_PUBLIC_SUPABASE_URL or SUPABASE_SERVICE_ROLE_KEY")
}

if (!STUDENTS_CSV) {
  throw new Error("Missing STUDENTS_CSV path")
}

const supabase = createClient(
  NEXT_PUBLIC_SUPABASE_URL,
  SUPABASE_SERVICE_ROLE_KEY,
  {
    auth: {
      autoRefreshToken: false,
      persistSession: false,
    },
  }
)

function parseCsvLine(line) {
  const values = []
  let current = ""
  let inQuotes = false

  for (let index = 0; index < line.length; index += 1) {
    const char = line[index]
    const next = line[index + 1]

    if (char === "\"" && next === "\"") {
      current += "\""
      index += 1
    } else if (char === "\"") {
      inQuotes = !inQuotes
    } else if (char === "," && !inQuotes) {
      values.push(current.trim())
      current = ""
    } else {
      current += char
    }
  }

  values.push(current.trim())
  return values
}

function parseCsv(content) {
  const lines = content
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter(Boolean)

  const headers = parseCsvLine(lines[0]).map((header) => header.trim())

  return lines.slice(1).map((line) => {
    const values = parseCsvLine(line)
    return Object.fromEntries(headers.map((header, index) => [header, values[index] ?? ""]))
  })
}

async function main() {
  const { data: classRow, error: classError } = await supabase
    .from("classes")
    .select("id")
    .eq("name", STUDENTS_CLASS_NAME)
    .single()

  if (classError) {
    throw classError
  }

  const rows = parseCsv(readFileSync(STUDENTS_CSV, "utf8"))
  const students = rows.map((row) => ({
    class_id: classRow.id,
    full_name: row.full_name,
    nis: row.nis || null,
    nisn: row.nisn || null,
    whatsapp_number: row.whatsapp_number || null,
    guardian_number: row.guardian_number || null,
    active: true,
  }))

  const { error } = await supabase.from("students").upsert(students, {
    onConflict: "nis",
  })

  if (error) {
    throw error
  }

  console.log(JSON.stringify({ ok: true, imported: students.length }, null, 2))
}

main().catch((error) => {
  console.error(error)
  process.exit(1)
})
