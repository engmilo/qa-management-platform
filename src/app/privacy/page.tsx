import type { Metadata } from 'next';
import Link from 'next/link';

export const metadata: Metadata = {
  title: 'Privacy Policy - QMP',
  description: 'How QMP collects, uses, and protects personal data.',
};

const sections = [
  ['Who we are', 'QMP (QA Management Platform) is operated by Zamir Oy, Finland. For privacy questions or requests, contact support@anonmilo.org.'],
  ['Data we collect', 'Account data: name, email address, password stored as a secure hash by our authentication provider, and two-factor settings if you enable them. Organization content: projects, requirements, test plans, test suites, test cases, test runs, defects, milestones, releases, and comments you add. Security data: IP address, browser information, sign-in events, audit log entries, and API key metadata. API keys are stored hashed.'],
  ['Why we use it', 'To provide the service under our contract with you, to secure accounts and prevent abuse, to send transactional email such as confirmation and password reset messages, and to comply with legal obligations.'],
  ['AI features', 'When you use AI generation or the AI assistant, the content you submit for that feature is sent to our AI provider to produce the output. Do not submit personal data or confidential material to AI features unless your organization has approved it.'],
  ['Service providers', 'We use subprocessors to operate QMP: Supabase for database and authentication, Vercel for hosting, Resend for transactional email, Sentry for error monitoring, Upstash for rate limiting, and Anthropic for AI features. Some providers may process data outside the EEA using appropriate transfer safeguards.'],
  ['Cookies', 'QMP uses essential cookies only: authentication session cookies and a language preference cookie. We do not use advertising cookies.'],
  ['Retention', 'Organization content is kept while your organization account is active. Deleted content is removed from active systems and overwritten in backups on the normal backup cycle. Security and audit logs are kept for a limited period needed for security and accountability.'],
  ['Your rights', 'Under the GDPR you may request access, correction, deletion, export, or restriction of your personal data, and object to processing based on legitimate interests. Email support@anonmilo.org and we will respond within one month. You may also complain to the Finnish Data Protection Ombudsman.'],
  ['Security', 'We protect data with per-organization access controls, role-based permissions, encrypted connections, hashed passwords and API keys, rate limiting, and audit logging.'],
  ['Changes', 'We may update this policy when the service changes. The current version and date are always shown on this page.'],
];

export default function PrivacyPage() {
  return (
    <main className="min-h-screen bg-[#0b0b12] px-6 py-16 text-zinc-200">
      <div className="mx-auto max-w-3xl">
        <h1 className="text-3xl font-semibold text-white">Privacy Policy</h1>
        <p className="mt-2 text-sm text-zinc-400">Last updated 26 December 2026</p>
        {sections.map(([title, body]) => (
          <section key={title} className="mt-8">
            <h2 className="text-lg font-semibold text-white">{title}</h2>
            <p className="mt-2 leading-7 text-zinc-300">{body}</p>
          </section>
        ))}
        <p className="mt-12 flex gap-4 text-sm">
          <Link href="/" className="underline">Back to home</Link>
          <Link href="/terms" className="underline">Terms of Service</Link>
        </p>
      </div>
    </main>
  );
}
