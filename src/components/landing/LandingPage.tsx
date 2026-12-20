'use client';

import { useTranslation } from '@/lib/i18n';
import { Features } from './Features';
import { Hero } from './Hero';
import { HowItWorks } from './HowItWorks';
import { LandingFooter } from './LandingFooter';
import { LandingNav } from './LandingNav';

/**
 * Public landing page for QMP.
 * Three plain sections: what QMP is (hero + a static app preview), what you
 * can do with it, and how to get started. All copy lives in `landing.*`.
 */
export function LandingPage() {
  const { t } = useTranslation();

  return (
    <div id="top" className="qmp">
      <a href="#main-content" className="qmp-skip">
        {t('landing.nav.skip')}
      </a>

      <LandingNav t={t} />

      <main id="main-content" tabIndex={-1} className="qmp-main">
        <Hero t={t} />
        <Features t={t} />
        <HowItWorks t={t} />
      </main>

      <LandingFooter t={t} />
    </div>
  );
}
