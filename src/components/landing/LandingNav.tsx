import { LanguageSelectorLanding } from '@/components/ui/language-selector';
import { ThemeToggle } from '@/components/theme/ThemeToggle';
import type { TranslateFn } from '@/lib/i18n';
import { BrandMark } from './BrandMark';

const SECTIONS = [
  { id: 'features', key: 'landing.nav.features' },
  { id: 'how-it-works', key: 'landing.nav.howItWorks' },
] as const;

export function LandingNav({ t }: { t: TranslateFn }) {
  return (
    <header className="qmp-nav">
      <div className="qmp-container qmp-nav-inner">
        <a href="#top" className="qmp-brand">
          <span className="qmp-brand-mark">
            <BrandMark size={34} />
          </span>
          <span className="qmp-brand-text">
            <span className="qmp-brand-name">QMP</span>
            <span className="qmp-brand-sub">{t('landing.nav.brandTag')}</span>
          </span>
        </a>

        <nav className="qmp-nav-links" aria-label={t('landing.nav.menuLabel')}>
          {SECTIONS.map((section) => (
            <a key={section.id} href={`#${section.id}`} className="qmp-nav-link">
              {t(section.key)}
            </a>
          ))}
        </nav>

        <div className="qmp-nav-actions">
          <ThemeToggle />
          <LanguageSelectorLanding />
          <a href="/login" className="qmp-nav-signin">
            {t('common.signIn')}
          </a>
          <a href="/auth/signup" className="qmp-btn qmp-btn-primary qmp-btn-sm">
            {t('common.signUp')}
          </a>
        </div>
      </div>
    </header>
  );
}
