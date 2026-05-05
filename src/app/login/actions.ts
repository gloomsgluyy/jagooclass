"use server"

import { redirect } from "next/navigation"

import { createClient } from "@/lib/supabase/server"

type AuthState = {
  error?: string
}

export async function signIn(
  _prevState: AuthState,
  formData: FormData
): Promise<AuthState> {
  const email = String(formData.get("email") ?? "").trim()
  const password = String(formData.get("password") ?? "").trim()
  const nextPath = String(formData.get("next") ?? "/app")

  if (!email || !password) {
    return { error: "Email dan password wajib diisi." }
  }

  const supabase = await createClient()
  const { error } = await supabase.auth.signInWithPassword({
    email,
    password,
  })

  if (error) {
    return { error: error.message }
  }

  redirect(nextPath.startsWith("/") ? nextPath : "/app")
}

export async function signOut() {
  const supabase = await createClient()
  await supabase.auth.signOut()
  redirect("/login")
}
