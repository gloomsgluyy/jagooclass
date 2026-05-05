import { NextResponse, type NextRequest } from "next/server"

import { getRequiredEnv } from "@/lib/env"
import { createSupabaseAdminClient, getDefaultClassId } from "@/lib/supabase-admin"

type CreateUserBody = {
  email?: string
  password?: string
  fullName?: string
  role?: "admin" | "teacher" | "secretary" | "student"
  phone?: string
}

export async function POST(request: NextRequest) {
  const setupToken = request.headers.get("x-admin-setup-token")

  if (setupToken !== getRequiredEnv("ADMIN_SETUP_TOKEN")) {
    return NextResponse.json({ ok: false, error: "Unauthorized" }, { status: 401 })
  }

  const body = (await request.json()) as CreateUserBody

  if (!body.email || !body.password || !body.fullName || !body.role) {
    return NextResponse.json(
      {
        ok: false,
        error: "email, password, fullName, and role are required",
      },
      { status: 400 }
    )
  }

  const supabase = createSupabaseAdminClient()
  const classId = await getDefaultClassId()

  const { data: authData, error: authError } =
    await supabase.auth.admin.createUser({
      email: body.email,
      password: body.password,
      email_confirm: true,
      user_metadata: {
        full_name: body.fullName,
        role: body.role,
      },
    })

  if (authError) {
    return NextResponse.json(
      { ok: false, error: authError.message },
      { status: 500 }
    )
  }

  const { error: profileError } = await supabase.from("app_users").upsert(
    {
      auth_user_id: authData.user.id,
      class_id: classId,
      email: body.email,
      full_name: body.fullName,
      role: body.role,
      phone: body.phone ?? null,
    },
    { onConflict: "email" }
  )

  if (profileError) {
    return NextResponse.json(
      { ok: false, error: profileError.message },
      { status: 500 }
    )
  }

  return NextResponse.json({
    ok: true,
    user: {
      id: authData.user.id,
      email: authData.user.email,
      role: body.role,
    },
  })
}
