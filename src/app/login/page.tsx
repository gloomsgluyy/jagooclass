import { redirect } from "next/navigation"

import { LoginForm } from "@/components/auth/login-form"
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert"
import { Badge } from "@/components/ui/badge"
import { isSupabasePublicConfigured } from "@/lib/supabase/config"
import { createClient } from "@/lib/supabase/server"

export const dynamic = "force-dynamic"

export default async function LoginPage({
  searchParams,
}: {
  searchParams?: Promise<{ next?: string; setup?: string }>
}) {
  const params = await searchParams
  const isConfigured = isSupabasePublicConfigured()

  if (isConfigured) {
    const supabase = await createClient()
    const { data } = await supabase.auth.getClaims()

    if (data?.claims) {
      redirect(params?.next ?? "/app")
    }
  }

  return (
    <main className="grid min-h-svh bg-background px-4 py-8 md:grid-cols-[0.95fr_1.05fr] md:px-8">
      <section className="flex flex-col justify-between rounded-2xl bg-primary p-6 text-primary-foreground md:p-8">
        <div className="flex items-center gap-3">
          <div className="flex size-10 items-center justify-center rounded-xl bg-primary-foreground text-sm font-semibold text-primary">
            JC
          </div>
          <div>
            <p className="font-medium">JagooClass</p>
            <p className="text-sm text-primary-foreground/75">
              AI Agent Sekretaris Digital Kelas
            </p>
          </div>
        </div>

        <div className="my-16 max-w-xl">
          <Badge variant="secondary">Production Auth</Badge>
          <h1 className="mt-4 text-3xl font-semibold tracking-tight md:text-5xl">
            Satu pintu masuk untuk guru, sekretaris, dan admin kelas.
          </h1>
          <p className="mt-4 text-sm leading-6 text-primary-foreground/75 md:text-base">
            Session Supabase menjaga dashboard, webhook, dan audit agent tetap
            terhubung ke user yang jelas.
          </p>
        </div>

        <div className="grid gap-3 text-sm text-primary-foreground/80 sm:grid-cols-3">
          <div className="rounded-xl bg-primary-foreground/10 p-3">
            Role-based access
          </div>
          <div className="rounded-xl bg-primary-foreground/10 p-3">
            Audit trail
          </div>
          <div className="rounded-xl bg-primary-foreground/10 p-3">
            Secure session
          </div>
        </div>
      </section>

      <section className="flex items-center justify-center p-4 md:p-8">
        <div className="w-full max-w-md">
          {!isConfigured ? (
            <Alert className="mb-4">
              <AlertTitle>Supabase belum lengkap</AlertTitle>
              <AlertDescription>
                Isi `NEXT_PUBLIC_SUPABASE_URL` dan publishable/anon key di
                `.env.local`, lalu restart dev server.
              </AlertDescription>
            </Alert>
          ) : null}
          {isConfigured ? <LoginForm nextPath={params?.next} /> : null}
        </div>
      </section>
    </main>
  )
}
