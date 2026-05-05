"use client"

import { createBrowserClient } from "@supabase/ssr"

import { getSupabasePublicConfig } from "@/lib/supabase/config"

export function createClient() {
  const config = getSupabasePublicConfig()

  if (!config) {
    throw new Error("Supabase public env is not configured")
  }

  return createBrowserClient(config.url, config.key)
}
