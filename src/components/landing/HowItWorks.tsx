import { ArrowRight } from 'lucide-react';
import type { TranslateFn } from '@/lib/i18n';

const STEPS = [
  { titleKey: 'landing.howItWorks.step1Title', descKey: 'landing.howItWorks.step1Desc' },
  { titleKey: 'landing.howItWorks.step2Title', descKey: 'landing.howItWorks.step2Desc' },
  { titleKey: 'landing.howItWorks.step3Title', descKey: 'landing.howItWorks.step3Desc' },
  { titleKey: 'landing.howItWorks.step4Title', descKey: 'landing.howItWorks.step4Desc' },
];

export function HowItWorks({ t }: { t: TranslateFn }) {
  return (
    <section id="how-it-works" className="qmp-section qmp-how" aria-labelledby="qmp-how-title">
      <div className="qmp-container">
        <div className="qmp-section-head">
          <h2 id="qmp-how-title" className="qmp-section-title">
            {t('landing.howItWorks.title')}
          </h2>
        </div>

        <ol className="qmp-steps">
          {STEPS.map((step, index) => (
            <li key={step.titleKey} className="qmp-step">
              <span className="qmp-step-num" aria-hidden="true">
                0{index + 1}
              </span>
              <h3 className="qmp-step-title">{t(step.titleKey)}</h3>
              <p className="qmp-step-desc">{t(step.descKey)}</p>
            </li>
          ))}
        </ol>
        <div className="qmp-how-cta">
          <a href="/auth/signup" className="qmp-btn qmp-btn-primary qmp-btn-lg">
            {t('landing.howItWorks.ctaPrimary')}
            <ArrowRight aria-hidden="true" />
          </a>
          <p className="qmp-how-signin">
            {t('landing.howItWorks.ctaPrompt')}{' '}
            <a href="/login" className="qmp-link">
              {t('landing.howItWorks.ctaSignIn')}
            </a>
          </p>
        </div>
      </div>
    </section>
  );
}
