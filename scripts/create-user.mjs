import { createClient } from "@supabase/supabase-js"

import { loadEnvFile } from "./load-env.mjs"

loadEnvFile()

const {
  NEXT_PUBLIC_SUPABASE_URL,
  SUPABASE_SERVICE_ROLE_KEY,
  USER_EMAIL,
  USER_PASSWORD,
  USER_FULL_NAME,
  USER_ROLE,
  USER_PHONE,
  USER_CLASS_NAME = "XI SIJA 2",
} = process.env

if (!NEXT_PUBLIC_SUPABASE_URL || !SUPABASE_SERVICE_ROLE_KEY) {
  throw new Error("Missing NEXT_PUBLIC_SUPABASE_URL or SUPABASE_SERVICE_ROLE_KEY")
}

if (!USER_EMAIL || !USER_PASSWORD || !USER_FULL_NAME || !USER_ROLE) {
  throw new Error(
    "Missing USER_EMAIL, USER_PASSWORD, USER_FULL_NAME, or USER_ROLE"
  )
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

async function main() {
  const { data: classRow, error: classError } = await supabase
    .from("classes")
    .select("id")
    .eq("name", USER_CLASS_NAME)
    .single()

  if (classError) {
    throw classError
  }

  const { data: authData, error: authError } =
    await supabase.auth.admin.createUser({
      email: USER_EMAIL,
      password: USER_PASSWORD,
      email_confirm: true,
      user_metadata: {
        full_name: USER_FULL_NAME,
        role: USER_ROLE,
      },
    })

  if (authError) {
    throw authError
  }

  const { error: profileError } = await supabase.from("app_users").upsert(
    {
      auth_user_id: authData.user.id,
      class_id: classRow.id,
      email: USER_EMAIL,
      full_name: USER_FULL_NAME,
      role: USER_ROLE,
      phone: USER_PHONE ?? null,
    },
    { onConflict: "email" }
  )

  if (profileError) {
    throw profileError
  }

  console.log(
    JSON.stringify(
      {
        ok: true,
        user: {
          id: authData.user.id,
          email: authData.user.email,
          full_name: USER_FULL_NAME,
          role: USER_ROLE,
        },
      },
      null,
      2
    )
  )
}

main().catch((error) => {
  console.error(error)
  process.exit(1)
})
