import type { Metadata } from 'next';
import { LandingPage } from '@/components/landing/LandingPage';
import './landing.css';

export const metadata: Metadata = {
  title: 'QMP — Quality Assurance. Reimagined.',
  description:
    'Plan smarter. Test faster. Deliver with confidence. QMP brings requirements, test cases, runs, defects, traceability and reports into one modern QA workspace.',
};

export default function Home() {
  return (
    <>
      {/* Content must stay readable even if JavaScript is unavailable. */}
      <noscript>
        <style>{`.qmp-reveal{opacity:1 !important;transform:none !important}`}</style>
      </noscript>
      <LandingPage />
    </>
  );
}
