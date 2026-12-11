'use client';

import type { CSSProperties } from 'react';
import { useEffect, useState } from 'react';
import { FileText, Play, BarChart3, Users } from 'lucide-react';
import { LanguageSelectorLanding } from '@/components/ui/language-selector';
import { useTranslation } from '@/lib/i18n';

const iconStyle: CSSProperties = {
  color: 'white',
  opacity: 0.95,
};

function TestCaseIcon() {
  return <FileText size={48} strokeWidth={1.5} style={iconStyle} />;
}
function TestRunIcon() {
  return <Play size={48} strokeWidth={1.5} style={iconStyle} />;
}
function ReportIcon() {
  return <BarChart3 size={48} strokeWidth={1.5} style={iconStyle} />;
}
function CollaborationIcon() {
  return <Users size={48} strokeWidth={1.5} style={iconStyle} />;
}

export default function Home() {
  const { t } = useTranslation();
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  const styles: { [key: string]: CSSProperties } = {
    container: {
      minHeight: '100vh',
      background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
      color: 'white',
      display: 'flex',
      flexDirection: 'column',
      fontFamily: 'var(--font-text)',
    },
    header: {
      display: 'flex', justifyContent: 'flex-end', alignItems: 'center',
      maxWidth: '1100px', width: '100%', margin: '0 auto', padding: '1rem',
    flexWrap: 'nowrap',},
    headerButtons: { display: 'flex', gap: '8px',
    alignItems: 'center',
    flexWrap: 'nowrap',
    width: '100%',
    maxWidth: '360px',
    justifyContent: 'flex-end',},
    headerBtnOutline: {
      padding: '0 10px', borderRadius: '8px',
      border: '1px solid rgba(255,255,255,0.6)',
      color: 'white', textDecoration: 'none', fontWeight: 400 as const,
    height: '40px',
    minHeight: '40px',
    display: 'inline-flex',
    alignItems: 'center',
    justifyContent: 'center',
    whiteSpace: 'nowrap',
    fontSize: '14px',
    lineHeight: '1',
    boxSizing: 'border-box',
    flex: '1 1 0',
    minWidth: '0',},
    headerBtnWhite: {
      padding: '0 10px', borderRadius: '8px',
      backgroundColor: 'white', color: '#667eea',
      textDecoration: 'none', fontWeight: 400 as const,
    height: '40px',
    minHeight: '40px',
    display: 'inline-flex',
    alignItems: 'center',
    justifyContent: 'center',
    whiteSpace: 'nowrap',
    fontSize: '14px',
    lineHeight: '1',
    boxSizing: 'border-box',
    flex: '1 1 0',
    minWidth: '0',},
    hero: { textAlign: 'center', padding: '2rem 2rem 1rem', maxWidth: '900px', margin: '0 auto' },
    logo: {
      width: '80px', height: '80px', borderRadius: '50%',
      backgroundColor: 'white', color: '#667eea',
      display: 'flex', alignItems: 'center', justifyContent: 'center',
      fontSize: 'clamp(2rem, 8vw, 3rem)', fontWeight: 700 as const, margin: '0 auto 1.5rem',
    },
    title: { fontSize: 'clamp(1.8rem, 6vw, 2.5rem)', fontWeight: 700 as const, marginBottom: '1rem' },
    tagline: { fontSize: '1.25rem', maxWidth: '500px', margin: '0 auto', opacity: 0.9, lineHeight: 1.6 },
    features: {
      display: 'flex', flexWrap: 'wrap' as const, gap: '1.5rem',
      justifyContent: 'center', marginTop: '2.5rem',
      maxWidth: '1100px', marginLeft: 'auto', marginRight: 'auto', padding: '0 2rem 4rem',
    },
    card: {
      background: 'rgba(255,255,255,0.12)',
      border: '1px solid rgba(255,255,255,0.25)',
      backdropFilter: 'blur(10px)',
      padding: '2rem 1.5rem',
      borderRadius: '20px', width: '230px', textAlign: 'center' as const,
      boxShadow: '0 20px 40px rgba(0,0,0,0.15)',
    },
    featureIcon: { marginBottom: '0.75rem', display: 'flex', justifyContent: 'center' as const },
    featureTitle: { fontWeight: 600 as const, marginBottom: '0.25rem', fontSize: '1.1rem', color: 'white' },
    featureDesc: { fontSize: '0.9rem', opacity: 0.8, color: 'white', lineHeight: 1.5 },
  };

  const cards = [
    { icon: <TestCaseIcon />, title: 'landing.testCases', desc: 'landing.testCasesDesc' },
    { icon: <TestRunIcon />, title: 'landing.testRuns', desc: 'landing.testRunsDesc' },
    { icon: <ReportIcon />, title: 'landing.reports', desc: 'landing.reportsDesc' },
    { icon: <CollaborationIcon />, title: 'landing.collaboration', desc: 'landing.collaborationDesc' },
  ];

  if (!mounted) {
    return (
      <div style={styles.container}>
        <style>{`.modern-card { transition: transform 0.2s ease, box-shadow 0.2s ease; } .modern-card:hover { transform: translateY(-6px); box-shadow: 0 28px 50px rgba(0,0,0,0.25); background: rgba(255,255,255,0.18); }`}</style>
        <header style={styles.header}>
          <div style={styles.headerButtons}>
            <LanguageSelectorLanding />
            <a href="/login" style={styles.headerBtnOutline}>{t('common.signIn')}</a>
            <a href="/auth/signup" style={styles.headerBtnWhite}>{t('common.signUp')}</a>
          </div>
        </header>

        <div style={styles.hero}>
          <div style={styles.logo}>Q</div>
          <h1 style={styles.title}>QA Management Platform</h1>
          <p style={styles.tagline}>{t('landing.tagline')}</p>
        </div>

        <div style={styles.features}>
          {cards.map((c) => (
            <div key={c.title} className="modern-card" style={styles.card}>
              <div style={styles.featureIcon}>{c.icon}</div>
              <div style={styles.featureTitle}>{t(c.title)}</div>
              <div style={styles.featureDesc}>{t(c.desc)}</div>
            </div>
          ))}
        </div>
      </div>
    );
  }

  return (
    <div style={styles.container}>
      <style>{`.modern-card { transition: transform 0.2s ease, box-shadow 0.2s ease; } .modern-card:hover { transform: translateY(-6px); box-shadow: 0 28px 50px rgba(0,0,0,0.25); background: rgba(255,255,255,0.18); }`}</style>
      <header style={styles.header}>
        <div style={styles.headerButtons}>
          <LanguageSelectorLanding />
          <a href="/login" style={styles.headerBtnOutline}>{t('common.signIn')}</a>
          <a href="/auth/signup" style={styles.headerBtnWhite}>{t('common.signUp')}</a>
        </div>
      </header>

      <div style={styles.hero}>
        <div style={styles.logo}>Q</div>
        <h1 style={styles.title}>{t('landing.title')}</h1>
        <p style={styles.tagline}>{t('landing.tagline')}</p>
      </div>

      <div style={styles.features}>
        {cards.map((c) => (
          <div key={c.title} className="modern-card" style={styles.card}>
            <div style={styles.featureIcon}>{c.icon}</div>
            <div style={styles.featureTitle}>{t(c.title)}</div>
            <div style={styles.featureDesc}>{t(c.desc)}</div>
          </div>
        ))}
      </div>
    </div>
  );
}