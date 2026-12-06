import type { CSSProperties, ReactNode } from 'react';

const iconStyle: CSSProperties = {
  color: 'white',
  opacity: 0.95,
};

const TestCaseIcon: ReactNode = (
  <svg width="48" height="48" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" style={iconStyle}>
    <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
    <polyline points="14 2 14 8 20 8" />
    <line x1="16" y1="13" x2="8" y2="13" />
    <line x1="16" y1="17" x2="8" y2="17" />
    <polyline points="10 9 9 9 8 9" />
  </svg>
);

const TestRunIcon: ReactNode = (
  <svg width="48" height="48" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" style={iconStyle}>
    <polygon points="5 3 19 12 5 21 5 3" />
    <line x1="19" y1="12" x2="19" y2="12" />
  </svg>
);

const ReportIcon: ReactNode = (
  <svg width="48" height="48" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" style={iconStyle}>
    <line x1="18" y1="20" x2="18" y2="10" />
    <line x1="12" y1="20" x2="12" y2="4" />
    <line x1="6" y1="20" x2="6" y2="14" />
  </svg>
);

const CollaborationIcon: ReactNode = (
  <svg width="48" height="48" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" style={iconStyle}>
    <path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2" />
    <circle cx="9" cy="7" r="4" />
    <path d="M23 21v-2a4 4 0 0 0-3-3.87" />
    <path d="M16 3.13a4 4 0 0 1 0 7.75" />
  </svg>
);

export default function Home() {
  const styles: { [key: string]: CSSProperties } = {
    container: {
      minHeight: '100vh',
      background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
      color: 'white',
      display: 'flex',
      flexDirection: 'column',
      fontFamily: '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Oxygen, Ubuntu, Cantarell, sans-serif',
    },
    header: {
      display: 'flex', justifyContent: 'space-between', alignItems: 'center',
      maxWidth: '1100px', width: '100%', margin: '0 auto', padding: '1.5rem 2rem',
    },
    headerLeft: { display: 'flex', alignItems: 'center', gap: '0.75rem' },
    headerLogoCircle: {
      width: '36px', height: '36px', borderRadius: '50%',
      backgroundColor: 'white', color: '#667eea',
      display: 'flex', alignItems: 'center', justifyContent: 'center',
      fontSize: '1.2rem', fontWeight: 700 as const,
    },
    headerName: { fontSize: '1.1rem', fontWeight: 700 as const },
    headerButtons: { display: 'flex', gap: '0.75rem' },
    headerBtnOutline: {
      padding: '0.6rem 1.4rem', borderRadius: '8px',
      border: '1px solid rgba(255,255,255,0.6)',
      color: 'white', textDecoration: 'none', fontWeight: 400 as const,
    },
    headerBtnWhite: {
      padding: '0.6rem 1.4rem', borderRadius: '8px',
      backgroundColor: 'white', color: '#667eea',
      textDecoration: 'none', fontWeight: 400 as const,
    },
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
    { icon: TestCaseIcon, title: 'Test Cases', desc: 'Organize and manage test cases' },
    { icon: TestRunIcon, title: 'Test Runs', desc: 'Execute and track test runs' },
    { icon: ReportIcon, title: 'Reports', desc: 'Comprehensive analytics' },
    { icon: CollaborationIcon, title: 'Collaboration', desc: 'Team workflows & assignments' },
  ];

  return (
    <div style={styles.container}>
      <style>{`.modern-card { transition: transform 0.2s ease, box-shadow 0.2s ease; } .modern-card:hover { transform: translateY(-6px); box-shadow: 0 28px 50px rgba(0,0,0,0.25); background: rgba(255,255,255,0.18); }`}</style>
      <header style={styles.header}>
        <div style={styles.headerLeft}>
          <div style={styles.headerLogoCircle}>Q</div>
          <span style={styles.headerName}>QA Management Platform</span>
        </div>
        <div style={styles.headerButtons}>
          <a href="/login" style={styles.headerBtnOutline}>Log In</a>
          <a href="/auth/signup" style={styles.headerBtnWhite}>Sign Up</a>
        </div>
      </header>

      <div style={styles.hero}>
        <div style={styles.logo}>Q</div>
        <h1 style={styles.title}>QA Management Platform</h1>
        <p style={styles.tagline}>Streamline your quality assurance workflow with test case management, execution tracking, and comprehensive reporting.</p>
      </div>

      <div style={styles.features}>
        {cards.map((c) => (
          <div key={c.title} className="modern-card" style={styles.card}>
            <div style={styles.featureIcon}>{c.icon}</div>
            <div style={styles.featureTitle}>{c.title}</div>
            <div style={styles.featureDesc}>{c.desc}</div>
          </div>
        ))}
      </div>
    </div>
  );
}