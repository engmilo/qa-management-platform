// Supabase Client Initialization
// Supports both browser and server contexts for Next.js

import { createBrowserClient } from '@supabase/ssr';
import { createClient } from '@supabase/supabase-js';
import type { Database } from '@/types/supabase';
import { createSupabaseBrowserClient as createValidatedBrowserClient, createSupabaseServerClient as createValidatedServerClient } from './env-validation';

type SupabaseBrowserClient = ReturnType<typeof createBrowserClient<Database>>;

// Browser client (client components) - automatically manages cookies for SSR and middleware
// Uses lazy initialization to avoid build-time errors
let _supabase: SupabaseBrowserClient | null = null;
export const getSupabaseBrowserClient = (): SupabaseBrowserClient | null => {
  if (!_supabase) {
    _supabase = createValidatedBrowserClient();
  }
  return _supabase;
};

// Legacy export for backward compatibility - will be lazily initialized
export const supabase = new Proxy<SupabaseBrowserClient>({} as SupabaseBrowserClient, {
  get(_target, prop) {
    const client = getSupabaseBrowserClient();
    if (!client) return undefined;
    return client[prop as keyof SupabaseBrowserClient];
  }
}) as SupabaseBrowserClient;

// Server client (server components / route handlers)
export const createServerSupabaseClient = () => {
  return createValidatedServerClient();
};
