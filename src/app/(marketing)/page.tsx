import type { Metadata } from 'next';
import { LandingPage } from '@/components/landing/LandingPage';
import './landing.css';

export const metadata: Metadata = {
  title: 'QMP - QA Management for Small Teams',
  description:
    'QA management platform: test cases, test runs, defect tracking, traceability from requirements to defects, and AI Coverage Copilot. Try the private sandbox demo instantly.',
  openGraph: {
    title: 'QMP - QA Management for Small Teams',
    description:
      'QA management platform: test cases, test runs, defect tracking, traceability from requirements to defects, and AI Coverage Copilot. Try the private sandbox demo instantly.',
    images: [
      {
        url: 'https://qa-management-platform.vercel.app/opengraph-image.png',
        width: 1200,
        height: 630,
      },
    ],
  },
  twitter: {
    card: 'summary_large_image',
    title: 'QMP - QA Management for Small Teams',
    description:
      'QA management platform: test cases, test runs, defect tracking, traceability from requirements to defects, and AI Coverage Copilot. Try the private sandbox demo instantly.',
    images: [
      'https://qa-management-platform.vercel.app/twitter-image.png',
    ],
  },
};

export default function Home() {
  return <LandingPage />;
}
