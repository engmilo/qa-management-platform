import type { TranslateFn } from '@/lib/i18n';
import { BrandMark } from './BrandMark';

const FOOTER_LINKS = [
  { href: '#product', key: 'landing.nav.product' },
  { href: '#features', key: 'landing.nav.features' },
  { href: '#workflow', key: 'landing.nav.workflow' },
] as const;

export function LandingFooter({ t }: { t: TranslateFn }) {
  return (
    <footer className="qmp-footer">
      <div className="qmp-container qmp-footer-inner">
        <div className="qmp-footer-brand">
          <a href="#top" className="qmp-brand">
            <span className="qmp-brand-mark">
              <BrandMark size={32} />
            </span>
            <span className="qmp-brand-text">
              <span className="qmp-brand-name">QMP</span>
            </span>
          </a>
          <p className="qmp-footer-tagline">{t('landing.footer.tagline')}</p>
        </div>

        <nav className="qmp-footer-links" aria-label={t('landing.nav.menuLabel')}>
          {FOOTER_LINKS.map((link) => (
            <a key={link.href} href={link.href}>
              {t(link.key)}
            </a>
          ))}
        </nav>

        <p className="qmp-footer-rights">{t('landing.footer.rights')}</p>
      </div>
    </footer>
  );
}
