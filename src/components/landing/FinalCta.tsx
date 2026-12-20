import { ArrowRight } from 'lucide-react';
import type { TranslateFn } from '@/lib/i18n';
import { Reveal } from './Reveal';

export function FinalCta({ t }: { t: TranslateFn }) {
  return (
    <section className="qmp-section qmp-cta" aria-labelledby="qmp-cta-title">
      <div className="qmp-container">
        <Reveal className="qmp-cta-panel">
          <span className="qmp-cta-orb qmp-cta-orb-1" aria-hidden="true" />
          <span className="qmp-cta-orb qmp-cta-orb-2" aria-hidden="true" />
          <span className="qmp-cta-ring" aria-hidden="true" />

          <span className="qmp-eyebrow">
            <i className="qmp-eyebrow-dot" aria-hidden="true" />
            {t('landing.cta.eyebrow')}
          </span>
          <h2 id="qmp-cta-title" className="qmp-cta-title">
            {t('landing.cta.title')}
          </h2>
          <p className="qmp-cta-sub">{t('landing.cta.subtitle')}</p>

          <div className="qmp-cta-actions">
            <span className="qmp-cta-wrap">
              <span className="qmp-cta-halo" aria-hidden="true" />
              <a href="/auth/signup" className="qmp-btn qmp-btn-primary qmp-btn-lg">
                {t('landing.cta.primary')}
                <ArrowRight aria-hidden="true" className="qmp-btn-icon" />
              </a>
            </span>
            <a href="/login" className="qmp-btn qmp-btn-ghost qmp-btn-lg">
              {t('landing.cta.secondary')}
            </a>
          </div>
        </Reveal>
      </div>
    </section>
  );
}
