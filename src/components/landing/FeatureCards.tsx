'use client';

import { useEffect, useRef, type CSSProperties, type PointerEvent } from 'react';
import { ArrowRight, BarChart3, ListChecks, PlayCircle, Users, type LucideIcon } from 'lucide-react';
import type { TranslateFn } from '@/lib/i18n';
import { Reveal } from './Reveal';
import type { ShowcaseTab } from './Showcase';

type CardTheme = {
  '--a1': string;
  '--a2': string;
  '--glow': string;
  '--spot': string;
};

type CardConfig = {
  id: ShowcaseTab;
  icon: LucideIcon;
  theme: CardTheme;
};

const CARD_THEMES: CardTheme[] = [
  // Test Cases — violet → indigo
  { '--a1': '#a78bfa', '--a2': '#6366f1', '--glow': 'rgba(139, 92, 246, 0.45)', '--spot': 'rgba(167, 139, 250, 0.16)' },
  // Test Runs — sky → blue
  { '--a1': '#38bdf8', '--a2': '#3b82f6', '--glow': 'rgba(56, 189, 248, 0.4)', '--spot': 'rgba(56, 189, 248, 0.14)' },
  // Reports — fuchsia → violet
  { '--a1': '#e879f9', '--a2': '#8b5cf6', '--glow': 'rgba(217, 70, 239, 0.38)', '--spot': 'rgba(232, 121, 249, 0.13)' },
  // Collaboration — cyan → indigo
  { '--a1': '#22d3ee', '--a2': '#6366f1', '--glow': 'rgba(34, 211, 238, 0.36)', '--spot': 'rgba(34, 211, 238, 0.13)' },
];

const CARDS: CardConfig[] = [
  { id: 'testCases', icon: ListChecks, theme: CARD_THEMES[0] },
  { id: 'testRuns', icon: PlayCircle, theme: CARD_THEMES[1] },
  { id: 'reports', icon: BarChart3, theme: CARD_THEMES[2] },
  { id: 'collaboration', icon: Users, theme: CARD_THEMES[3] },
];

type FeatureCardProps = {
  t: TranslateFn;
  index: number;
  config: CardConfig;
  onExplore: (tab: ShowcaseTab) => void;
};

function FeatureCard({ t, index, config, onExplore }: FeatureCardProps) {
  const raf = useRef(0);
  const Icon = config.icon;
  const { id } = config;
  const title = t(`landing.${id}`);
  const description = t(`landing.features.cards.${id}.desc`);

  useEffect(() => () => cancelAnimationFrame(raf.current), []);

  // Pointer-tracked spotlight. Writes CSS variables directly (no re-render)
  // and only responds to real mouse pointers.
  const handlePointerMove = (event: PointerEvent<HTMLElement>) => {
    if (event.pointerType !== 'mouse') return;
    const el = event.currentTarget;
    const { clientX, clientY } = event;
    cancelAnimationFrame(raf.current);
    raf.current = requestAnimationFrame(() => {
      const rect = el.getBoundingClientRect();
      el.style.setProperty('--mx', `${clientX - rect.left}px`);
      el.style.setProperty('--my', `${clientY - rect.top}px`);
    });
  };

  return (
    <Reveal
      as="article"
      className="qmp-card"
      delay={index * 90}
      style={{ ...(config.theme as CSSProperties) }}
    >
      <div className="qmp-card-inner" onPointerMove={handlePointerMove}>
        <span className="qmp-card-spot" aria-hidden="true" />
        <span className="qmp-card-shine" aria-hidden="true" />

        <div className="qmp-card-top">
          <span className="qmp-card-icon">
            <Icon aria-hidden="true" />
          </span>
          <span className="qmp-card-num" aria-hidden="true">
            0{index + 1}
          </span>
        </div>

        <h3 className="qmp-card-title">{title}</h3>
        <p className="qmp-card-desc">{description}</p>

        <ul className="qmp-card-tags">
          <li>{t(`landing.features.cards.${id}.tag1`)}</li>
          <li>{t(`landing.features.cards.${id}.tag2`)}</li>
          <li>{t(`landing.features.cards.${id}.tag3`)}</li>
        </ul>

        <button
          type="button"
          className="qmp-card-link"
          onClick={() => onExplore(id)}
          aria-label={`${t('landing.features.linkLabel')}: ${title}`}
        >
          <span>{t('landing.features.linkLabel')}</span>
          <ArrowRight aria-hidden="true" />
        </button>
      </div>
    </Reveal>
  );
}

type FeatureCardsProps = {
  t: TranslateFn;
  onExplore: (tab: ShowcaseTab) => void;
};

export function FeatureCards({ t, onExplore }: FeatureCardsProps) {
  return (
    <section id="features" className="qmp-section qmp-features" aria-labelledby="qmp-features-title">
      <div className="qmp-container">
        <Reveal className="qmp-section-head">
          <span className="qmp-eyebrow">
            <i className="qmp-eyebrow-dot" aria-hidden="true" />
            {t('landing.features.eyebrow')}
          </span>
          <h2 id="qmp-features-title" className="qmp-section-title">
            {t('landing.features.title')}
          </h2>
          <p className="qmp-section-sub">{t('landing.features.subtitle')}</p>
        </Reveal>

        <div className="qmp-features-grid">
          {CARDS.map((config, index) => (
            <FeatureCard key={config.id} t={t} index={index} config={config} onExplore={onExplore} />
          ))}
        </div>
      </div>
    </section>
  );
}
