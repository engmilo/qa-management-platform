export function isDemoUser(user: { email?: string | null } | null | undefined): boolean {
  const demoEmail = process.env.DEMO_USER_EMAIL?.trim().toLowerCase();
  if (!demoEmail || !user?.email) return false;
  return user.email.trim().toLowerCase() === demoEmail;
}

export const DEMO_BLOCKED_MESSAGE = 'This action is disabled for the demo account.';

export function isDemoEmail(email?: string | null): boolean {
  return email?.trim().toLowerCase() === 'demo@anonmilo.org';
}
