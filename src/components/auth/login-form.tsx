"use client"

import { useActionState } from "react"
import { Loader2Icon, LogInIcon } from "lucide-react"

import { signIn } from "@/app/login/actions"
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert"
import { Button } from "@/components/ui/button"
import {
  Field,
  FieldGroup,
  FieldLabel,
} from "@/components/ui/field"
import { Input } from "@/components/ui/input"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"

const initialState = { error: undefined }

export function LoginForm({
  nextPath,
}: {
  nextPath?: string
}) {
  const [state, formAction, pending] = useActionState(signIn, initialState)

  return (
    <Card className="mx-auto w-full max-w-md">
      <CardHeader>
        <CardTitle>Masuk ke JagooClass</CardTitle>
        <CardDescription>
          Gunakan akun guru, admin, atau sekretaris yang sudah dibuat di Supabase.
        </CardDescription>
      </CardHeader>
      <CardContent>
        <form action={formAction} className="flex flex-col gap-4">
          <input type="hidden" name="next" value={nextPath ?? "/app"} />

          <FieldGroup>
            <Field>
              <FieldLabel htmlFor="email">Email</FieldLabel>
              <Input id="email" name="email" type="email" autoComplete="email" />
            </Field>
            <Field>
              <FieldLabel htmlFor="password">Password</FieldLabel>
              <Input
                id="password"
                name="password"
                type="password"
                autoComplete="current-password"
              />
            </Field>
          </FieldGroup>

          {state.error ? (
            <Alert variant="destructive">
              <AlertTitle>Login gagal</AlertTitle>
              <AlertDescription>{state.error}</AlertDescription>
            </Alert>
          ) : null}

          <Button disabled={pending}>
            {pending ? (
              <Loader2Icon data-icon="inline-start" className="animate-spin" />
            ) : (
              <LogInIcon data-icon="inline-start" />
            )}
            {pending ? "Masuk..." : "Masuk"}
          </Button>
        </form>
      </CardContent>
    </Card>
  )
}
