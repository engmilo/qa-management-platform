'use client';

import { useCallback, useEffect, useState } from 'react';
import { useTranslation } from '@/lib/i18n';
import { AmbientBackground } from './AmbientBackground';
import { FeatureCards } from './FeatureCards';
import { FinalCta } from './FinalCta';
import { Hero } from './Hero';
import { LandingFooter } from './LandingFooter';
import { LandingNav } from './LandingNav';
import { Showcase, SHOWCASE_TABS, type ShowcaseTab } from './Showcase';
import { Workflow } from './Workflow';

const TOUR_STEP_MS = 6500;

export function LandingPage() {
  const { t } = useTranslation();
  const [activeTab, setActiveTab] = useState<ShowcaseTab>('testCases');
  const [playing, setPlaying] = useState(true);

  // Auto-advance the product tour only for users who have not asked for reduced
  // motion and on wider viewports. On phones the frame sizes to the active tab,
  // so the tour stays off unless the visitor starts it. Manual play always works.
  useEffect(() => {
    const listeners: { query: MediaQueryList; onChange: () => void }[] = [];
    try {
      for (const text of ['(prefers-reduced-motion: reduce)', '(max-width: 640px)']) {
        const query = window.matchMedia(text);
        const onChange = () => {
          if (query.matches) setPlaying(false);
        };
        if (query.matches) setPlaying(false);
        query.addEventListener('change', onChange);
        listeners.push({ query, onChange });
      }
    } catch {
      // matchMedia unavailable — keep the default (playing).
    }
    return () => {
      for (const { query, onChange } of listeners) query.removeEventListener('change', onChange);
    };
  }, []);

  const advance = useCallback(() => {
    setActiveTab((current) => {
      const index = SHOWCASE_TABS.indexOf(current);
      return SHOWCASE_TABS[(index + 1) % SHOWCASE_TABS.length];
    });
  }, []);

  const selectTab = useCallback((tab: ShowcaseTab) => {
    setActiveTab(tab);
    // A manual choice takes over from the automatic tour.
    setPlaying(false);
  }, []);

  const togglePlay = useCallback(() => setPlaying((value) => !value), []);

  // Feature card "See it in action": switch the showcase to the matching
  // capability, stop the tour and bring the product preview into view.
  const explore = useCallback(
    (tab: ShowcaseTab) => {
      setActiveTab(tab);
      setPlaying(false);

      const target = document.getElementById('product');
      if (!target) return;

      let behavior: ScrollBehavior = 'smooth';
      try {
        if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) behavior = 'auto';
      } catch {
        behavior = 'auto';
      }

      target.scrollIntoView({ behavior, block: 'start' });

      const tabButton = document.getElementById(`qmp-tab-${tab}`);
      if (tabButton) tabButton.focus({ preventScroll: true });
    },
    [],
  );

  return (
    <div id="top" className="qmp">
      <a href="#main-content" className="qmp-skip">
        {t('landing.nav.skip')}
      </a>

      <AmbientBackground />
      <LandingNav t={t} />

      <main id="main-content" tabIndex={-1} className="qmp-main">
        <Hero t={t} />
        <Showcase
          t={t}
          active={activeTab}
          playing={playing}
          onSelect={selectTab}
          onAdvance={advance}
          onTogglePlay={togglePlay}
          intervalMs={TOUR_STEP_MS}
        />
        <FeatureCards t={t} onExplore={explore} />
        <Workflow t={t} />
        <FinalCta t={t} />
      </main>

      <LandingFooter t={t} />
    </div>
  );
}
