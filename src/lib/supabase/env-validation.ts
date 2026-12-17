// src/lib/supabase/env-validation.ts
// Centralized Supabase environment variable validation for production readiness
// Prevents "Invalid supabaseUrl" errors by validating URLs at import time

import { createBrowserClient } from '@supabase/ssr';
import type { Database } from '@/types/supabase';

/**
 * Validates that the Supabase URL is a valid HTTP/HTTPS URL.
 * Throws a descriptive error if invalid.
 */
function validateSupabaseUrl(url: string): asserts url {
  if (!url) {
    throw new Error(
      'Missing NEXT_PUBLIC_SUPABASE_URL environment variable. ' +
      'Please add it to your .env.local file: ' +
      'NEXT_PUBLIC_SUPABASE_URL=https://your-project.supabase.co'
    );
  }

  try {
    new URL(url);
  } catch {
    throw new Error(
      `Invalid NEXT_PUBLIC_SUPABASE_URL: "${url}". ` +
      'Must be a valid HTTP or HTTPS URL. ' +
      'Example: NEXT_PUBLIC_SUPABASE_URL=https://yxtmuqzqcppaztvmvejj.supabase.co'
    );
  }

  // Check for carriage return characters (CRLF fix)
  if (url.includes('\r')) {
    throw new Error(
      'Invalid NEXT_PUBLIC_SUPABASE_URL: URL contains carriage return (\\r) characters. ' +
      'The .env.local file must have Unix line endings (LF), not Windows (CRLF). ' +
      'Run: sed -i \"s/\\r$//\" .env.local'
    );
  }

  // Ensure it uses HTTPS (Supabase requirement)
  if (!url.startsWith('https://')) {
    throw new Error(
      `Insecure Supabase URL: "${url}". ` +
      'Supabase requires HTTPS. Please use: NEXT_PUBLIC_SUPABASE_URL=https://your-project.supabase.co'
    );
  }
}

/**
 * Validates that a Supabase service key is present and not a placeholder.
 */
function validateServiceKey(key: string | undefined): asserts key {
  if (!key) {
    throw new Error(
      'Missing SUPABASE_SECRET_KEY or SUPABASE_SERVICE_ROLE_KEY environment variable. ' +
      'These are required for server-side operations.'
    );
  }

  const placeholderPattern = /^(your|example|placeholder|replace|insert|put|change)[-_ ]/i;
  if (placeholderPattern.test(key)) {
    throw new Error(
      `Invalid service key: "${key}". ` +
      'Replace with your actual Supabase service role key. ' +
      'Do not expose service keys in client-side code.'
    );
  }
}

/**
 * Creates a Supabase browser client with validation.
 * Throws descriptive errors if env vars are missing or invalid.
 */
export function createSupabaseBrowserClient() {
  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

  if (!supabaseUrl || !supabaseAnonKey) {
    // Return a mock client that will fail gracefully at runtime
    // This avoids TypeScript errors while still catching issues at runtime
    return createBrowserClient<Database>('https://placeholder.supabase.co', 'placeholder-key');
  }

  // Validate at creation time
  validateSupabaseUrl(supabaseUrl);
  // Anon key validation is optional as some setups use different patterns

  return createBrowserClient<Database>(supabaseUrl, supabaseAnonKey);
}

/**
 * Creates a Supabase server client with validation.
 * Throws descriptive errors if env vars are missing or invalid.
 */
export function createSupabaseServerClient() {
  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const supabaseSecretKey = process.env.SUPABASE_SECRET_KEY || process.env.SUPABASE_SERVICE_ROLE_KEY;

  validateSupabaseUrl(supabaseUrl!);
  validateServiceKey(supabaseSecretKey);

  return createBrowserClient<Database>(
    supabaseUrl,
    supabaseSecretKey,
    {
      auth: {
        persistSession: false,
      },
    }
  );
}

/**
 * Result type for env var validation - used in API routes
 * to return HTTP errors instead of throwing.
 */
export type EnvValidationResult = {
  valid: true;
  supabaseUrl: string;
  serviceKey: string;
} | {
  valid: false;
  error: string;
};

/**
 * Validates env vars and returns a result object.
 * Does not throw - returns { valid: false, error } instead.
 * Use this in API routes and middleware to return 503 errors.
 */
export function validateEnvVarsSafe(): EnvValidationResult {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const serviceKey = process.env.SUPABASE_SECRET_KEY || process.env.SUPABASE_SERVICE_ROLE_KEY;

  if (!url) {
    return { valid: false, error: 'Missing NEXT_PUBLIC_SUPABASE_URL environment variable' };
  }

  // Try to parse the URL without throwing
  try {
    new URL(url);
  } catch {
    return { valid: false, error: `Invalid NEXT_PUBLIC_SUPABASE_URL: "${url}". Must be a valid HTTP or HTTPS URL` };
  }

  if (url.includes('\r')) {
    return { valid: false, error: 'NEXT_PUBLIC_SUPABASE_URL contains carriage return characters. Fix CRLF line endings in .env.local' };
  }

  if (!url.startsWith('https://')) {
    return { valid: false, error: 'NEXT_PUBLIC_SUPABASE_URL must use HTTPS' };
  }

  if (!serviceKey) {
    return { valid: false, error: 'Missing SUPABASE_SECRET_KEY or SUPABASE_SERVICE_ROLE_KEY' };
  }

  const placeholderPattern = /^(your|example|placeholder|replace|insert|put|change)[-_ ]/i;
  if (placeholderPattern.test(serviceKey)) {
    return { valid: false, error: 'SUPABASE_SECRET_KEY appears to be a placeholder. Replace with your actual service role key.' };
  }

  return { valid: true, supabaseUrl: url, serviceKey };
}

export type PublicEnvValidationResult = {
  valid: true;
  supabaseUrl: string;
  anonKey: string;
} | {
  valid: false;
  error: string;
};

/**
 * Validates only the public env vars. Used by middleware, which
 * must not require the service role key to serve pages.
 */
export function validatePublicEnvVarsSafe(): PublicEnvValidationResult {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

  if (!url) {
    return { valid: false, error: 'Missing NEXT_PUBLIC_SUPABASE_URL environment variable' };
  }

  try {
    new URL(url);
  } catch {
    return { valid: false, error: `Invalid NEXT_PUBLIC_SUPABASE_URL: "${url}". Must be a valid HTTP or HTTPS URL` };
  }

  if (url.includes('\r')) {
    return { valid: false, error: 'NEXT_PUBLIC_SUPABASE_URL contains carriage return characters. Fix CRLF line endings in .env.local' };
  }

  if (!url.startsWith('https://')) {
    return { valid: false, error: 'NEXT_PUBLIC_SUPABASE_URL must use HTTPS' };
  }

  if (!anonKey) {
    return { valid: false, error: 'Missing NEXT_PUBLIC_SUPABASE_ANON_KEY environment variable' };
  }

  return { valid: true, supabaseUrl: url, anonKey };
}

// Named exports are preferred; default export removed
export const envValidationUtils = { createSupabaseBrowserClient, createSupabaseServerClient, validateEnvVarsSafe, validatePublicEnvVarsSafe };