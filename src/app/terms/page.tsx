import type { Metadata } from 'next';
import Link from 'next/link';

export const metadata: Metadata = {
  title: 'Terms of Service - QMP',
  description: 'Terms for using QMP, QA Management Platform.',
};

const sections = [
  ['The service', 'QMP (QA Management Platform) is provided by Zamir Oy, Finland. By creating an account or using QMP, you agree to these terms. If you use QMP for an organization, you confirm you are authorized to act for that organization.'],
  ['Accounts', 'You are responsible for your account credentials, for activity under your account, and for roles your organization administrators assign. Notify us at support@anonmilo.org if you suspect unauthorized access.'],
  ['Your content', 'Your organization owns the content it adds to QMP. You grant us the limited right to store, process, and display that content only as needed to operate and secure the service.'],
  ['Acceptable use', 'Do not misuse QMP: no unauthorized access to other organizations or accounts, no bypassing security or rate limits, no unlawful content, no malware, and no use that disrupts the service for others. We may suspend accounts that violate these rules.'],
  ['AI features', 'AI output may be inaccurate or incomplete. Review generated test cases and other AI output before relying on it. You remain responsible for decisions made using AI output.'],
  ['Availability', 'We work to keep QMP available and secure, but no uptime level is guaranteed unless a separate written agreement says otherwise. We may perform maintenance and updates.'],
  ['Fees', 'If your organization is on a paid plan, fees and billing terms are those shown at purchase or in a separate agreement. Taxes may apply.'],
  ['Termination and export', 'You may stop using QMP at any time. Organization administrators should export needed data before requesting account or organization deletion. We may suspend access for material breach of these terms.'],
  ['Liability', 'To the maximum extent permitted by law, QMP is provided as is, and Zamir Oy is not liable for indirect or consequential damages, lost profits, or lost data arising from use of the service. Nothing in these terms limits liability that cannot be limited by law.'],
  ['Governing law and changes', 'These terms are governed by the laws of Finland. We may update these terms when the service changes. The current version and date are always shown on this page.'],
];

export default function TermsPage() {
  return (
    <main className="min-h-screen bg-[#0b0b12] px-6 py-16 text-zinc-200">
      <div className="mx-auto max-w-3xl">
        <h1 className="text-3xl font-semibold text-white">Terms of Service</h1>
        <p className="mt-2 text-sm text-zinc-400">Last updated 26 December 2026</p>
        {sections.map(([title, body]) => (
          <section key={title} className="mt-8">
            <h2 className="text-lg font-semibold text-white">{title}</h2>
            <p className="mt-2 leading-7 text-zinc-300">{body}</p>
          </section>
        ))}
        <p className="mt-12 flex gap-4 text-sm">
          <Link href="/" className="underline">Back to home</Link>
          <Link href="/privacy" className="underline">Privacy Policy</Link>
        </p>
      </div>
    </main>
  );
}
