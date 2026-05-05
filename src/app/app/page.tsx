import { redirect } from "next/navigation"

import { JagooclassApp } from "@/components/jagooclass/jagooclass-app"
import { isSupabasePublicConfigured } from "@/lib/supabase/config"
import { createClient } from "@/lib/supabase/server"

export const dynamic = "force-dynamic"

export default async function AppPage() {
  if (!isSupabasePublicConfigured()) {
    redirect("/login?setup=missing")
  }

  const supabase = await createClient()
  const { data } = await supabase.auth.getClaims()

  if (!data?.claims) {
    redirect("/login?next=/app")
  }

  const { data: profile } = await supabase
    .from("app_users")
    .select("full_name, email, role")
    .eq("auth_user_id", data.claims.sub)
    .maybeSingle()

  return (
    <JagooclassApp
      currentUser={{
        fullName:
          profile?.full_name ??
          (typeof data.claims.email === "string" ? data.claims.email : "User"),
        email:
          profile?.email ??
          (typeof data.claims.email === "string" ? data.claims.email : ""),
        role: profile?.role ?? "teacher",
      }}
    />
  )
}
