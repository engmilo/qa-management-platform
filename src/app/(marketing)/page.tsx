import type { Metadata } from 'next';
import { LandingPage } from '@/components/landing/LandingPage';
import './landing.css';

export const metadata: Metadata = {
  title: 'QMP — Simple QA Management for Small Teams',
  description:
    'A simple place for small QA teams to create projects, write test cases, run tests and track defects.',
};

export default function Home() {
  return <LandingPage />;
}
