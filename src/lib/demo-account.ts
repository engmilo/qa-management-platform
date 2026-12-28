export function isSandboxEmail(email?: string | null): boolean {
  return /^sandbox\+[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}@anonmilo\.org$/i.test(
    email?.trim() ?? ''
  );
}

export function isDemoEmail(email?: string | null): boolean {
  return email?.trim().toLowerCase() === 'demo@anonmilo.org' || isSandboxEmail(email);
}

export function isDemoUser(
  user:
    | { email?: string | null; user_metadata?: Record<string, unknown> | null }
    | null
    | undefined
): boolean {
  if (user?.user_metadata?.sandbox === true) return true;
  const demoEmail = process.env.DEMO_USER_EMAIL?.trim().toLowerCase();
  if (!user?.email) return false;
  return user.email.trim().toLowerCase() === demoEmail || isDemoEmail(user.email);
}

export function isSandboxUser(
  user:
    | { email?: string | null; user_metadata?: Record<string, unknown> | null }
    | null
    | undefined
): boolean {
  return user?.user_metadata?.sandbox === true || isSandboxEmail(user?.email);
}

export const DEMO_BLOCKED_MESSAGE = 'This action is disabled for the demo account.';
