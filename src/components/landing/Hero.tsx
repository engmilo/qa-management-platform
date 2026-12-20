import type { CSSProperties } from 'react';
import { ArrowDown, ArrowRight, Check, GitBranch, Sparkles } from 'lucide-react';
import type { TranslateFn } from '@/lib/i18n';

export function Hero({ t }: { t: TranslateFn }) {
  return (
    <section className="qmp-hero" aria-labelledby="qmp-hero-title">
      <div className="qmp-hero-decor" aria-hidden="true">
        <span className="qmp-orbit qmp-orbit-1" />
        <span className="qmp-orbit qmp-orbit-2" />
        <span className="qmp-hero-beam" />
        <span className="qmp-hero-streak qmp-hero-streak-1" />
        <span className="qmp-hero-streak qmp-hero-streak-2" />
      </div>

      <div className="qmp-container qmp-hero-inner">
        <p className="qmp-hero-badge">
          <span className="qmp-hero-badge-tag">
            <i className="qmp-pulse-dot" aria-hidden="true" />
            {t('landing.hero.badgeTag')}
          </span>
          <span className="qmp-hero-badge-text">{t('landing.hero.badge')}</span>
        </p>

        <h1 id="qmp-hero-title" className="qmp-hero-title">
          <span className="qmp-h1-line">
            <span className="qmp-h1-anim qmp-h1-a">{t('landing.hero.title')}</span>
          </span>
          <span className="qmp-h1-line">
            <span className="qmp-h1-anim qmp-h1-b qmp-grad-text">{t('landing.hero.titleAccent')}</span>
          </span>
        </h1>

        <p className="qmp-hero-sub">
          <strong>{t('landing.hero.subtitleLead')}</strong>
          <span>{t('landing.hero.subtitleRest')}</span>
        </p>

        <div className="qmp-hero-ctas">
          <span className="qmp-cta-wrap">
            <span className="qmp-cta-halo" aria-hidden="true" />
            <a href="/auth/signup" className="qmp-btn qmp-btn-primary qmp-btn-lg qmp-hero-cta-primary">
              {t('landing.hero.ctaPrimary')}
              <ArrowRight aria-hidden="true" className="qmp-btn-icon" />
            </a>
          </span>
          <a href="#features" className="qmp-btn qmp-btn-ghost qmp-btn-lg">
            {t('landing.hero.ctaSecondary')}
            <ArrowDown aria-hidden="true" className="qmp-btn-icon qmp-btn-icon-down" />
          </a>
        </div>

        <ul className="qmp-hero-points">
          <li>
            <Check aria-hidden="true" />
            {t('landing.hero.point1')}
          </li>
          <li>
            <Check aria-hidden="true" />
            {t('landing.hero.point2')}
          </li>
          <li>
            <Check aria-hidden="true" />
            {t('landing.hero.point3')}
          </li>
        </ul>
      </div>

      {/* Floating product signals — decorative, hidden on smaller viewports. */}
      <div className="qmp-floats" aria-hidden="true">
        <div className="qmp-float qmp-float-a">
          <span className="qmp-ring" style={{ '--p': 67 } as CSSProperties}>
            <span>67%</span>
          </span>
          <span className="qmp-float-text">
            <span className="qmp-float-label">{t('landing.hero.chipCoverageLabel')}</span>
            <span className="qmp-float-value">{t('landing.hero.chipCoverageValue')}</span>
          </span>
        </div>

        <div className="qmp-float qmp-float-b">
          <span className="qmp-float-icon qmp-float-icon-violet">
            <Sparkles aria-hidden="true" />
          </span>
          <span className="qmp-float-text">
            <span className="qmp-float-label">{t('landing.hero.chipAiLabel')}</span>
            <span className="qmp-float-value">{t('landing.hero.chipAiValue')}</span>
          </span>
        </div>

        <div className="qmp-float qmp-float-c">
          <span className="qmp-float-icon qmp-float-icon-cyan">
            <GitBranch aria-hidden="true" />
          </span>
          <span className="qmp-float-text">
            <span className="qmp-float-label">{t('landing.hero.chipTraceLabel')}</span>
            <span className="qmp-float-value qmp-float-mono">{t('landing.hero.chipTraceValue')}</span>
          </span>
        </div>
      </div>
    </section>
  );
}
