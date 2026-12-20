'use client';

import { Bug, ClipboardList, FileText, PlayCircle, Sparkles, TrendingUp, type LucideIcon } from 'lucide-react';
import type { TranslateFn } from '@/lib/i18n';
import { Reveal } from './Reveal';

const STEPS: { icon: LucideIcon; titleKey: string; descKey: string }[] = [
  { icon: FileText, titleKey: 'landing.workflow.step1Title', descKey: 'landing.workflow.step1Desc' },
  { icon: ClipboardList, titleKey: 'landing.workflow.step2Title', descKey: 'landing.workflow.step2Desc' },
  { icon: PlayCircle, titleKey: 'landing.workflow.step3Title', descKey: 'landing.workflow.step3Desc' },
  { icon: Bug, titleKey: 'landing.workflow.step4Title', descKey: 'landing.workflow.step4Desc' },
  { icon: TrendingUp, titleKey: 'landing.workflow.step5Title', descKey: 'landing.workflow.step5Desc' },
];

export function Workflow({ t }: { t: TranslateFn }) {
  return (
    <section id="workflow" className="qmp-section qmp-workflow" aria-labelledby="qmp-workflow-title">
      <div className="qmp-container">
        <Reveal className="qmp-workflow-panel">
          <span className="qmp-workflow-glow" aria-hidden="true" />

          <div className="qmp-section-head qmp-workflow-head">
            <span className="qmp-eyebrow">
              <i className="qmp-eyebrow-dot" aria-hidden="true" />
              {t('landing.workflow.eyebrow')}
            </span>
            <h2 id="qmp-workflow-title" className="qmp-section-title">
              {t('landing.workflow.title')}
            </h2>
            <p className="qmp-section-sub">{t('landing.workflow.subtitle')}</p>
          </div>

          <ol className="qmp-steps">
            {STEPS.map((step, index) => {
              const Icon = step.icon;
              return (
                <Reveal as="li" key={step.titleKey} className="qmp-step" delay={index * 80}>
                  <div className="qmp-step-top">
                    <span className="qmp-step-node">
                      <Icon aria-hidden="true" />
                    </span>
                    <span className="qmp-step-num" aria-hidden="true">
                      0{index + 1}
                    </span>
                  </div>
                  <h3 className="qmp-step-title">{t(step.titleKey)}</h3>
                  <p className="qmp-step-desc">{t(step.descKey)}</p>
                </Reveal>
              );
            })}
          </ol>

          <Reveal className="qmp-ai-strip" delay={120}>
            <span className="qmp-ai-icon" aria-hidden="true">
              <Sparkles />
            </span>
            <p className="qmp-ai-text">
              <strong>{t('landing.workflow.aiLabel')}</strong>
              <span>{t('landing.workflow.aiText')}</span>
            </p>
          </Reveal>
        </Reveal>
      </div>
    </section>
  );
}
