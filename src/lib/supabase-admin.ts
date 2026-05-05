import { createClient } from "@supabase/supabase-js"

import { getRequiredEnv } from "@/lib/env"

export function createSupabaseAdminClient() {
  return createClient(
    getRequiredEnv("NEXT_PUBLIC_SUPABASE_URL"),
    getRequiredEnv("SUPABASE_SERVICE_ROLE_KEY"),
    {
      auth: {
        autoRefreshToken: false,
        persistSession: false,
      },
    }
  )
}

export async function getDefaultClassId() {
  const supabase = createSupabaseAdminClient()
  const { data, error } = await supabase
    .from("classes")
    .select("id")
    .eq("name", "XI SIJA 2")
    .single()

  if (error) {
    throw error
  }

  return data.id as string
}
