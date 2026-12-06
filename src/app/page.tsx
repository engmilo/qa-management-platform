'use client';

const iconStyle: React.CSSProperties = {
  color: 'white',
  opacity: 0.95,
};

// Clean SVG Icons
const TestCaseIcon = (
  <svg width="48" height="48" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" style={iconStyle}>
    <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
    <polyline points="14 2 14 8 20 8" />
    <line x1="16" y1="13" x2="8" y2="13" />
    <line x1="16" y1="17" x2="8" y2="17" />
    <polyline points="10 9 9 9 8 9" />
  </svg>
);

const TestRunIcon = (
  <svg width="48" height="48" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" style={iconStyle}>
    <polygon points="5 3 19 12 5 21 5 3" />
    <line x1="19" y1="12" x2="19" y2="12" />
  </svg>
);

const ReportIcon = (
  <svg width="48" height="48" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" style={iconStyle}>
    <line x1="18" y1="20" x2="18" y2="10" />
    <line x1="12" y1="20" x2="12" y2="4" />
    <line x1="6" y1="20" x2="6" y2="14" />
  </svg>
);

const CollaborationIcon = (
  <svg width="48" height="48" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" style={iconStyle}>
    <path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2" />
    <circle cx="9" cy="7" r="4" />
    <path d="M23 21v-2a4 4 0 0 0-3-3.87" />
    <path d="M16 3.13a4 4 0 0 1 0 7.75" />
  </svg>
);

const styles = {
  main: {
    fontFamily: '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Oxygen, Ubuntu, Cantarell, sans-serif',
    minHeight: '100vh',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
    color: 'white',
  } as React.CSSProperties,
  container: {
    textAlign: 'center' as const,
    padding: '2rem',
  } as React.CSSProperties,
  logo: {
    fontSize: '3rem',
    fontWeight: 700 as const,
    marginBottom: '0.5rem',
    background: 'linear-gradient(135deg, #fff 0%, #e0e7ff 100%)',
    WebkitBackgroundClip: 'text',
    WebkitTextFillColor: 'transparent',
    backgroundClip: 'text',
  } as React.CSSProperties,
  tagline: {
    fontSize: '1.25rem',
    opacity: 0.9,
    marginBottom: '3rem',
    maxWidth: '500px',
    marginLeft: 'auto',
    marginRight: 'auto',
  } as React.CSSProperties,
  btn: {
    display: 'inline-block',
    padding: '1rem 2.5rem',
    background: 'white',
    color: '#667eea',
    borderRadius: '10px',
    textDecoration: 'none',
    fontWeight: 600 as const,
    fontSize: '1.1rem',
    transition: 'transform 0.2s, box-shadow 0.2s',
    border: 'none',
    cursor: 'pointer' as const,
  } as React.CSSProperties,
  features: {
    marginTop: '4rem',
    display: 'flex',
    gap: '2rem',
    justifyContent: 'center' as const,
    flexWrap: 'wrap' as const,
  } as React.CSSProperties,
  feature: {
    textAlign: 'center' as const,
    maxWidth: '200px',
  } as React.CSSProperties,
  featureIcon: {
    marginBottom: '0.75rem',
    display: 'flex',
    justifyContent: 'center' as const,
  } as React.CSSProperties,
  featureTitle: {
    fontWeight: 600 as const,
    marginBottom: '0.25rem',
    fontSize: '1.1rem',
  } as React.CSSProperties,
  featureDesc: {
    fontSize: '0.9rem',
    opacity: 0.8,
  } as React.CSSProperties,
};

export default function Home() {
  return (
    <main style={styles.main}>
      <div style={styles.container}>
        <h1 style={styles.logo}>QA Management Platform</h1>
        <p style={styles.tagline}>
          Streamline your quality assurance workflow with test case management,
          execution tracking, and comprehensive reporting.
        </p>
        <a
          href="https://qa-management-platform.vercel.app"
          style={styles.btn}
          target="_blank"
          rel="noopener noreferrer"
        >
          Launch Application
        </a>
        <div style={styles.features}>
          <div style={styles.feature}>
            <div style={styles.featureIcon}>{TestCaseIcon}</div>
            <div style={styles.featureTitle}>Test Cases</div>
            <div style={styles.featureDesc}>Organize and manage test cases</div>
          </div>
          <div style={styles.feature}>
            <div style={styles.featureIcon}>{TestRunIcon}</div>
            <div style={styles.featureTitle}>Test Runs</div>
            <div style={styles.featureDesc}>Execute and track test runs</div>
          </div>
          <div style={styles.feature}>
            <div style={styles.featureIcon}>{ReportIcon}</div>
            <div style={styles.featureTitle}>Reports</div>
            <div style={styles.featureDesc}>Comprehensive analytics</div>
          </div>
          <div style={styles.feature}>
            <div style={styles.featureIcon}>{CollaborationIcon}</div>
            <div style={styles.featureTitle}>Collaboration</div>
            <div style={styles.featureDesc}>Team workflows & assignments</div>
          </div>
        </div>
      </div>
      <style jsx global>{`
        * {
          margin: 0;
          padding: 0;
          box-sizing: border-box;
        }
        html, body, #__next {
          height: 100%;
        }
      `}</style>
    </main>
  );
}