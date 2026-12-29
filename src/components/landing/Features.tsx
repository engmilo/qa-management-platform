import { BarChart3, Bug, ListChecks, PlayCircle, Sparkles, type LucideIcon } from 'lucide-react';
import type { TranslateFn } from '@/lib/i18n';

const FEATURES: { icon: LucideIcon; titleKey: string; descKey: string }[] = [
  { icon: ListChecks, titleKey: 'landing.features.testCasesTitle', descKey: 'landing.features.testCasesDesc' },
  { icon: PlayCircle, titleKey: 'landing.features.testRunsTitle', descKey: 'landing.features.testRunsDesc' },
  { icon: Bug, titleKey: 'landing.features.defectsTitle', descKey: 'landing.features.defectsDesc' },
  { icon: BarChart3, titleKey: 'landing.features.reportsTitle', descKey: 'landing.features.reportsDesc' },
  { icon: Sparkles, titleKey: 'landing.features.aiTitle', descKey: 'landing.features.aiDesc' },
];

export function Features({ t }: { t: TranslateFn }) {
  return (
    <section id="features" className="qmp-section qmp-features" aria-labelledby="qmp-features-title">
      <div className="qmp-container">
        <div className="qmp-section-head">
          <h2 id="qmp-features-title" className="qmp-section-title">
            {t('landing.features.title')}
          </h2>
          <p className="qmp-section-desc">{t('landing.features.subtitle')}</p>
          <p className="qmp-features-shortcuts text-xs text-[var(--app-muted)] mt-2">
            Keyboard: ⌘/Ctrl+K • / • Esc • Enter • Arrow • Tab • Shift+Enter
          </p>
        </div>

        <ul className="qmp-features-grid">
          {FEATURES.map(({ icon: Icon, titleKey, descKey }) => (
            <li key={titleKey} className="qmp-feature">
              <Icon aria-hidden="true" className="qmp-feature-icon" />
              <h3 className="qmp-feature-title">{t(titleKey)}</h3>
              <p className="qmp-feature-desc">{t(descKey)}</p>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}