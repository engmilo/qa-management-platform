'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { ArrowRight, Menu, X } from 'lucide-react';
import { LanguageSelectorLanding } from '@/components/ui/language-selector';
import type { TranslateFn } from '@/lib/i18n';
import { BrandMark } from './BrandMark';

const SECTIONS = [
  { id: 'product', key: 'landing.nav.product' },
  { id: 'features', key: 'landing.nav.features' },
  { id: 'workflow', key: 'landing.nav.workflow' },
] as const;

export function LandingNav({ t }: { t: TranslateFn }) {
  const [scrolled, setScrolled] = useState(false);
  const [active, setActive] = useState<string>('');
  const [open, setOpen] = useState(false);
  const menuButtonRef = useRef<HTMLButtonElement | null>(null);
  const frame = useRef(0);

  const closeMenu = useCallback(() => setOpen(false), []);

  // Single rAF-throttled scroll listener drives both the glass state and the
  // active section link. State only updates when a value actually changes.
  useEffect(() => {
    const update = () => {
      frame.current = 0;
      setScrolled(window.scrollY > 12);

      const line = window.innerHeight * 0.4;
      let current = '';
      for (const section of SECTIONS) {
        const el = document.getElementById(section.id);
        if (!el) continue;
        const rect = el.getBoundingClientRect();
        if (rect.top <= line && rect.bottom > line) {
          current = section.id;
          break;
        }
      }
      setActive(current);
    };

    const onScroll = () => {
      if (frame.current) return;
      frame.current = window.requestAnimationFrame(update);
    };

    update();
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll);
    return () => {
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', onScroll);
      if (frame.current) window.cancelAnimationFrame(frame.current);
    };
  }, []);

  // Close the mobile menu on Escape and return focus to its trigger.
  useEffect(() => {
    if (!open) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setOpen(false);
        menuButtonRef.current?.focus();
      }
    };
    document.addEventListener('keydown', onKeyDown);
    return () => document.removeEventListener('keydown', onKeyDown);
  }, [open]);

  // Close the mobile menu when the viewport grows into the desktop layout.
  useEffect(() => {
    if (!open) return;
    const query = window.matchMedia('(min-width: 960px)');
    const onChange = () => {
      if (query.matches) setOpen(false);
    };
    query.addEventListener('change', onChange);
    return () => query.removeEventListener('change', onChange);
  }, [open]);

  return (
    <header className={`qmp-nav${scrolled ? ' is-scrolled' : ''}${open ? ' is-open' : ''}`}>
      <div className="qmp-container qmp-nav-inner">
        <a href="#top" className="qmp-brand" onClick={closeMenu}>
          <span className="qmp-brand-mark">
            <BrandMark size={38} />
          </span>
          <span className="qmp-brand-text">
            <span className="qmp-brand-name">QMP</span>
            <span className="qmp-brand-sub">{t('landing.nav.brandTag')}</span>
          </span>
        </a>

        <nav className="qmp-nav-links" aria-label={t('landing.nav.menuLabel')}>
          {SECTIONS.map((section) => (
            <a
              key={section.id}
              href={`#${section.id}`}
              className={`qmp-nav-link${active === section.id ? ' is-active' : ''}`}
              aria-current={active === section.id ? 'location' : undefined}
            >
              {t(section.key)}
            </a>
          ))}
        </nav>

        <div className="qmp-nav-actions">
          <LanguageSelectorLanding />
          <a href="/login" className="qmp-btn qmp-btn-ghost qmp-btn-sm qmp-nav-signin">
            {t('common.signIn')}
          </a>
          <a href="/auth/signup" className="qmp-btn qmp-btn-primary qmp-btn-sm qmp-nav-signup">
            {t('common.signUp')}
            <ArrowRight aria-hidden="true" className="qmp-btn-icon" />
          </a>
          <button
            ref={menuButtonRef}
            type="button"
            className="qmp-menu-btn"
            aria-expanded={open}
            aria-controls="qmp-mobile-menu"
            aria-label={open ? t('landing.nav.closeMenu') : t('landing.nav.openMenu')}
            onClick={() => setOpen((value) => !value)}
          >
            {open ? <X aria-hidden="true" /> : <Menu aria-hidden="true" />}
          </button>
        </div>
      </div>

      {open && (
        <>
          <div className="qmp-menu-backdrop" aria-hidden="true" onClick={closeMenu} />
          <div id="qmp-mobile-menu" className="qmp-mobile-menu">
            <nav className="qmp-mobile-links" aria-label={t('landing.nav.menuLabel')}>
              {SECTIONS.map((section) => (
                <a
                  key={section.id}
                  href={`#${section.id}`}
                  className={`qmp-mobile-link${active === section.id ? ' is-active' : ''}`}
                  onClick={closeMenu}
                >
                  {t(section.key)}
                  <ArrowRight aria-hidden="true" />
                </a>
              ))}
            </nav>
            <div className="qmp-mobile-cta">
              <a href="/login" className="qmp-btn qmp-btn-ghost" onClick={closeMenu}>
                {t('common.signIn')}
              </a>
              <a href="/auth/signup" className="qmp-btn qmp-btn-primary" onClick={closeMenu}>
                {t('common.signUp')}
                <ArrowRight aria-hidden="true" className="qmp-btn-icon" />
              </a>
            </div>
          </div>
        </>
      )}
    </header>
  );
}
