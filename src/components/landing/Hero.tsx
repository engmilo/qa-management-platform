import { ArrowDown, ArrowRight } from 'lucide-react';
import type { TranslateFn } from '@/lib/i18n';
import { DemoLoginButton } from '@/components/auth/DemoLoginButton';

const PROBLEM_STATEMENT = 'Most QA teams juggle test cases in spreadsheets, lose traceability, and struggle with manual workflows.';

const PREVIEW_ROWS = [
  { id: 'TC-001', titleKey: 'landing.hero.preview.tc1', status: 'passed', statusKey: 'landing.hero.preview.passed' },
  { id: 'TC-003', titleKey: 'landing.hero.preview.tc3', status: 'failed', statusKey: 'landing.hero.preview.failed' },
  { id: 'TC-004', titleKey: 'landing.hero.preview.tc4', status: 'blocked', statusKey: 'landing.hero.preview.blocked' },
  { id: 'TC-005', titleKey: 'landing.hero.preview.tc5', status: 'passed', statusKey: 'landing.hero.preview.passed' },
  { id: 'TC-006', titleKey: 'landing.hero.preview.tc6', status: 'notrun', statusKey: 'landing.hero.preview.notRun' },
] as const;

export function Hero({ t }: { t: TranslateFn }) {
  return (
    <section className="qmp-hero" aria-labelledby="qmp-hero-title">
      <div className="qmp-container qmp-hero-inner">
        <p className="qmp-hero-eyebrow">{t('landing.nav.brandTag')}</p>
        <h1 id="qmp-hero-title" className="qmp-hero-title">
          {t('landing.hero.title')}{' '}
          <span className="qmp-hero-title-accent">{t('landing.hero.titleAccent')}</span>
        </h1>
        <p className="qmp-hero-desc">
          {PROBLEM_STATEMENT} {t('landing.hero.description')} {t('landing.hero.preview.caseCount', { n: 24 })}, {t('landing.hero.preview.progress', { done: 19, total: 24 })}
        </p>
        <p className="qmp-hero-theme-notice text-xs text-[var(--app-muted)] mt-2">
          {typeof window !== 'undefined' && localStorage.getItem('qa_theme') === 'light'
            ? t('landing.nav.lightMode')
            : t('landing.nav.darkMode')}
        </p>

        <div className="qmp-hero-actions">
          <DemoLoginButton
            label={t('landing.hero.ctaDemo')}
            className="qmp-btn qmp-btn-primary qmp-btn-lg"
          />
          <a href="/auth/signup" className="qmp-link-arrow">
            {t('landing.hero.ctaPrimary')}
            <ArrowRight aria-hidden="true" />
          </a>
          <a href="#features" className="qmp-link-arrow qmp-hero-section-link">
            {t('landing.nav.features')}
            <ArrowDown aria-hidden="true" />
          </a>
          <a href="#how-it-works" className="qmp-link-arrow qmp-hero-section-link">
            {t('landing.hero.ctaSecondary')}
            <ArrowDown aria-hidden="true" />
          </a>
        </div>
      </div>

      <div className="qmp-container">
        {/* Static look at a test run — decorative, the copy above carries the meaning. */}
        <div className="qmp-preview" aria-hidden="true">
          <div className="qmp-preview-head">
            <div className="qmp-preview-title-row">
              <span className="qmp-preview-project">{t('landing.hero.preview.project')}</span>
              <span className="qmp-preview-slash">/</span>
              <span className="qmp-preview-run">{t('landing.hero.preview.runTitle')}</span>
            </div>
            <span className="qmp-preview-count">
              {t('landing.hero.preview.caseCount', { n: 24 })}
            </span>
          </div>

          <div className="qmp-preview-progress">
            <div className="qmp-preview-track">
              <span className="qmp-preview-fill" />
            </div>
            <span className="qmp-preview-progress-label">
              {t('landing.hero.preview.progress', { done: 19, total: 24 })}
            </span>
          </div>

          <ul className="qmp-preview-rows">
            {PREVIEW_ROWS.map((row) => (
              <li key={row.id} className="qmp-preview-row">
                <span className="qmp-preview-id">{row.id}</span>
                <span className="qmp-preview-name">{t(row.titleKey)}</span>
                <span className={`qmp-pill qmp-pill-${row.status}`}>{t(row.statusKey)}</span>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </section>
  );
}
