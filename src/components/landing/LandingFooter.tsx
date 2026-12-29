import type { TranslateFn } from '@/lib/i18n';
import { BrandMark } from './BrandMark';

export function LandingFooter({ t }: { t: TranslateFn }) {
  return (
    <footer className="qmp-footer">
      <div className="qmp-container qmp-footer-inner">
        <a href="#top" className="qmp-footer-brand">
          <BrandMark size={26} />
          <span>QMP</span>
        </a>

        <nav className="qmp-footer-links" aria-label={t('landing.nav.menuLabel')}>
          <a href="#top">{t('landing.nav.home')}</a>
          <a href="#features">{t('landing.nav.features')}</a>
          <a href="#how-it-works">{t('landing.nav.howItWorks')}</a>
          <a href="/login">{t('common.signIn')}</a>
        </nav>

        <p className="qmp-footer-rights">{t('landing.footer.rights')}</p>
      </div>
    <div className="flex flex-wrap justify-center gap-4 py-3 text-sm"><span className="opacity-80">{t('landing.footer.stack')}</span><a href="/privacy" className="underline opacity-80 hover:opacity-100">{t('landing.footer.privacy')}</a><a href="/terms" className="underline opacity-80 hover:opacity-100">{t('landing.footer.terms')}</a></div>
</footer>
  );
}
