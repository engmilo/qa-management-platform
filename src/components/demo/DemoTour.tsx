'use client';

import { useEffect, useRef, useState, type CSSProperties } from 'react';
import { usePathname, useRouter } from 'next/navigation';
import { ChevronLeft, ChevronRight, Pause, Play, X } from 'lucide-react';

type Locale = 'en' | 'fi';
type Localized = Record<Locale, string>;
type TourAction = 'add' | 'edit' | 'delete' | 'link' | 'run' | 'log';

interface TourStep {
  route: string;
  selector: string;
  title: Localized;
  body: Localized;
  action?: TourAction;
  item?: {
    id: string;
    title: Localized;
    detail?: Localized;
    status?: Localized;
  };
}

const STEPS: TourStep[] = [
  {
    route: '/dashboard',
    selector: 'a[href="/dashboard"]',
    title: { en: 'Start from the dashboard', fi: 'Aloita koontinäkymästä' },
    body: {
      en: 'The dashboard summarises project health, recent activity, and quality signals.',
      fi: 'Koontinäkymä tiivistää projektin tilan, viimeisimmät tapahtumat ja laatusignaalit.',
    },
  },
  {
    route: '/projects',
    selector: 'a[href="/projects"]',
    title: { en: 'Open projects', fi: 'Avaa projektit' },
    body: {
      en: 'Work is organised by project, so requirements, cases, runs, and defects stay connected.',
      fi: 'Työ järjestetään projekteittain, joten vaatimukset, tapaukset, ajot ja viat pysyvät yhteydessä.',
    },
  },
  {
    route: '/milestones',
    selector: 'a[href="/milestones"]',
    title: { en: 'Check milestones', fi: 'Tarkista virstanpylväät' },
    body: {
      en: 'Milestones show release targets and progress toward planned delivery dates.',
      fi: 'Virstanpylväät näyttävät julkaisutavoitteet ja etenemisen suunniteltuihin päivämääriin.',
    },
  },
  {
    route: '/requirements',
    selector: 'a[href="/requirements"]',
    title: { en: 'View requirements', fi: 'Katso vaatimukset' },
    body: {
      en: 'Requirements are the starting point for traceability and coverage.',
      fi: 'Vaatimukset ovat jäljitettävyyden ja kattavuuden lähtökohta.',
    },
  },
  {
    route: '/requirements',
    selector: 'main h1, h1',
    action: 'add',
    title: { en: 'Add a requirement', fi: 'Lisää vaatimus' },
    body: {
      en: 'In a real workspace, this creates a requirement that test cases can link to.',
      fi: 'Oikeassa työtilassa tämä luo vaatimuksen, johon testitapaukset voidaan linkittää.',
    },
    item: {
      id: 'REQ-DEMO-001',
      title: {
        en: 'Password reset link expires after 30 minutes',
        fi: 'Salasanan palautuslinkki vanhenee 30 minuutissa',
      },
      detail: { en: 'Priority: High', fi: 'Prioriteetti: Korkea' },
      status: { en: 'Created in simulation', fi: 'Luotu simulaatiossa' },
    },
  },
  {
    route: '/test-plans',
    selector: 'a[href="/test-plans"]',
    title: { en: 'Plan the testing', fi: 'Suunnittele testaus' },
    body: {
      en: 'Test plans define scope, objectives, entry criteria, and exit criteria.',
      fi: 'Testisuunnitelmat määrittävät laajuuden, tavoitteet sekä aloitus- ja lopetuskriteerit.',
    },
  },
  {
    route: '/test-suites',
    selector: 'a[href="/test-suites"]',
    title: { en: 'Group cases into suites', fi: 'Ryhmittele tapaukset paketteihin' },
    body: {
      en: 'Suites collect related test cases for regression, smoke, or feature testing.',
      fi: 'Paketit kokoavat liittyvät testitapaukset regressio-, savu- tai ominaisuustestaukseen.',
    },
  },
  {
    route: '/test-cases',
    selector: 'a[href="/test-cases"]',
    title: { en: 'Design test cases', fi: 'Suunnittele testitapaukset' },
    body: {
      en: 'Test cases contain steps, expected results, priority, and requirement links.',
      fi: 'Testitapaukset sisältävät askeleet, odotetut tulokset, prioriteetin ja vaatimuslinkit.',
    },
  },
  {
    route: '/test-cases',
    selector: 'main h1, h1',
    action: 'edit',
    title: { en: 'Edit and link a test case', fi: 'Muokkaa ja linkitä testitapaus' },
    body: {
      en: 'The case is linked to REQ-DEMO-001, so coverage can be measured automatically.',
      fi: 'Tapaus linkitetään vaatimukseen REQ-DEMO-001, joten kattavuus voidaan mitata automaattisesti.',
    },
    item: {
      id: 'TC-DEMO-001',
      title: {
        en: 'Expired password reset link is rejected',
        fi: 'Vanhentunut salasanan palautuslinkki hylätään',
      },
      detail: { en: 'Linked requirement: REQ-DEMO-001', fi: 'Linkitetty vaatimus: REQ-DEMO-001' },
      status: { en: 'Edited in simulation', fi: 'Muokattu simulaatiossa' },
    },
  },
  {
    route: '/test-runs',
    selector: 'a[href="/test-runs"]',
    action: 'run',
    title: { en: 'Execute a test run', fi: 'Suorita testiajo' },
    body: {
      en: 'During execution, each case can be marked passed, failed, blocked, or skipped.',
      fi: 'Suorituksen aikana jokainen tapaus voidaan merkitä hyväksytyksi, hylätyksi, estetyksi tai ohitetuksi.',
    },
    item: {
      id: 'RUN-DEMO-001',
      title: { en: 'Password reset regression run', fi: 'Salasanan palautuksen regressioajo' },
      detail: { en: 'TC-DEMO-001 result recorded', fi: 'TC-DEMO-001-tulos kirjattu' },
      status: { en: 'Failed in simulation', fi: 'Hylätty simulaatiossa' },
    },
  },
  {
    route: '/defects',
    selector: 'a[href="/defects"]',
    action: 'log',
    title: { en: 'Log a defect', fi: 'Kirjaa vika' },
    body: {
      en: 'A failed result can become a defect with severity, status, and assignment.',
      fi: 'Hylätystä tuloksesta voidaan tehdä vika, jolla on vakavuus, tila ja vastuuhenkilö.',
    },
    item: {
      id: 'DEF-DEMO-001',
      title: {
        en: 'Expired reset link still opens the reset form',
        fi: 'Vanhentunut palautuslinkki avaa silti palautuslomakkeen',
      },
      detail: { en: 'Severity: Major', fi: 'Vakavuus: Merkittävä' },
      status: { en: 'Logged in simulation', fi: 'Kirjattu simulaatiossa' },
    },
  },
  {
    route: '/traceability',
    selector: 'a[href="/traceability"]',
    title: { en: 'Check traceability', fi: 'Tarkista jäljitettävyys' },
    body: {
      en: 'Traceability shows which requirements are covered, uncovered, passing, or failing.',
      fi: 'Jäljitettävyys näyttää, mitkä vaatimukset on katettu, kattamatta, hyväksytty tai hylätty.',
    },
  },
  {
    route: '/reports',
    selector: 'a[href="/reports"]',
    title: { en: 'Review reports', fi: 'Tarkista raportit' },
    body: {
      en: 'Reports turn execution and defect data into release-readiness signals.',
      fi: 'Raportit muuttavat suoritus- ja vikatiedot julkaisuvalmiuden signaaleiksi.',
    },
  },
  {
    route: '/requirements',
    selector: 'main h1, h1',
    action: 'delete',
    title: { en: 'Delete the simulated item', fi: 'Poista simuloitu kohde' },
    body: {
      en: 'The tour cleans up after itself. In this simulated version, nothing was saved to the shared demo.',
      fi: 'Kierros siivoaa jälkensä. Tässä simuloidussa versiossa jaettuun demoon ei tallennettu mitään.',
    },
    item: {
      id: 'REQ-DEMO-001',
      title: {
        en: 'Password reset link expires after 30 minutes',
        fi: 'Salasanan palautuslinkki vanhenee 30 minuutissa',
      },
      status: { en: 'Deleted in simulation', fi: 'Poistettu simulaatiossa' },
    },
  },
  {
    route: '/settings',
    selector: 'a[href="/settings"]',
    title: { en: 'Finish in settings', fi: 'Viimeistele asetuksissa' },
    body: {
      en: 'Settings cover profile, language, security, API keys, and workspace preferences.',
      fi: 'Asetukset kattavat profiilin, kielen, tietoturvan, API-avaimet ja työtilan asetukset.',
    },
  },
];

const ACTION_LABELS: Record<TourAction, Localized> = {
  add: { en: 'Simulated add', fi: 'Simuloitu lisäys' },
  edit: { en: 'Simulated edit', fi: 'Simuloitu muokkaus' },
  delete: { en: 'Simulated delete', fi: 'Simuloitu poisto' },
  link: { en: 'Simulated link', fi: 'Simuloitu linkitys' },
  run: { en: 'Simulated execution', fi: 'Simuloitu suoritus' },
  log: { en: 'Simulated defect', fi: 'Simuloitu vika' },
};

function detectLocale(): Locale {
  try {
    for (let i = 0; i < localStorage.length; i += 1) {
      const key = localStorage.key(i) || '';
      const value = (localStorage.getItem(key) || '').toLowerCase();
      if ((/locale|lang/.test(key.toLowerCase()) && value.includes('fi')) || value === 'fi') {
        return 'fi';
      }
    }
    if (document.documentElement.lang.toLowerCase().startsWith('fi')) return 'fi';
  } catch {
    return 'en';
  }
  return 'en';
}

const controlStyle: CSSProperties = {
  display: 'inline-flex',
  alignItems: 'center',
  gap: 6,
  border: '1px solid rgba(255,255,255,0.16)',
  background: 'rgba(255,255,255,0.07)',
  color: '#f5f6fc',
  borderRadius: 999,
  padding: '7px 11px',
  fontSize: 13,
  fontWeight: 650,
  cursor: 'pointer',
};

export function DemoTour() {
  const router = useRouter();
  const pathname = usePathname();
  const [active, setActive] = useState(false);
  const [index, setIndex] = useState(0);
  const [paused, setPaused] = useState(false);
  const [locale, setLocale] = useState<Locale>('en');
  const [cursor, setCursor] = useState<{ x: number; y: number } | null>(null);
  const highlightedRef = useRef<HTMLElement | null>(null);
  const previousStyleRef = useRef<{ outline: string; outlineOffset: string; boxShadow: string } | null>(null);

  const step = STEPS[index];
  const isLast = index === STEPS.length - 1;

  function clearHighlight() {
    if (highlightedRef.current && previousStyleRef.current) {
      highlightedRef.current.style.outline = previousStyleRef.current.outline;
      highlightedRef.current.style.outlineOffset = previousStyleRef.current.outlineOffset;
      highlightedRef.current.style.boxShadow = previousStyleRef.current.boxShadow;
    }
    highlightedRef.current = null;
    previousStyleRef.current = null;
  }

  function exitTour() {
    try {
      sessionStorage.removeItem('qmp_demo_tour');
      const url = new URL(window.location.href);
      url.searchParams.delete('tour');
      window.history.replaceState(null, '', url.toString());
    } catch {
      // Ignore storage/history failures; closing the overlay is enough.
    }
    clearHighlight();
    setCursor(null);
    setActive(false);
    setPaused(false);
    setIndex(0);
  }

  useEffect(() => {
    let shouldStart = false;
    try {
      shouldStart =
        sessionStorage.getItem('qmp_demo_tour') === '1' ||
        new URLSearchParams(window.location.search).get('tour') === '1';
    } catch {
      shouldStart = false;
    }
    if (shouldStart && pathname !== '/' && !pathname.startsWith('/auth')) {
      setLocale(detectLocale());
      setActive(true);
    }
  }, [pathname]);

  useEffect(() => {
    if (active && pathname !== step.route) {
      router.push(step.route);
    }
  }, [active, pathname, router, step.route]);

  useEffect(() => {
    if (!active) return;
    let tries = 0;
    const timer = window.setInterval(() => {
      tries += 1;
      const element =
        document.querySelector<HTMLElement>(step.selector) ||
        document.querySelector<HTMLElement>('main h1') ||
        document.querySelector<HTMLElement>('h1');
      if (!element) {
        if (tries > 24) window.clearInterval(timer);
        return;
      }
      window.clearInterval(timer);
      clearHighlight();
      highlightedRef.current = element;
      previousStyleRef.current = {
        outline: element.style.outline,
        outlineOffset: element.style.outlineOffset,
        boxShadow: element.style.boxShadow,
      };
      element.style.outline = '2px solid #8b9cff';
      element.style.outlineOffset = '3px';
      element.style.boxShadow = '0 0 0 6px rgba(124,140,255,0.20)';
      element.scrollIntoView({ behavior: 'smooth', block: 'center', inline: 'nearest' });
      window.setTimeout(() => {
        const rect = element.getBoundingClientRect();
        setCursor({ x: rect.left + rect.width / 2, y: rect.top + rect.height / 2 });
      }, 380);
    }, 220);
    return () => {
      window.clearInterval(timer);
      clearHighlight();
    };
  }, [active, index, pathname, step.selector]);

  useEffect(() => {
    if (!active || paused) return;
    const duration = step.action ? 4300 : 3200;
    const timer = window.setTimeout(() => {
      if (isLast) exitTour();
      else setIndex((current) => Math.min(current + 1, STEPS.length - 1));
    }, duration);
    return () => window.clearTimeout(timer);
  }, [active, paused, index, isLast, step.action]);

  if (!active) return null;

  return (
    <>
      {cursor ? (
        <div
          aria-hidden="true"
          style={{
            position: 'fixed',
            left: cursor.x,
            top: cursor.y,
            width: 18,
            height: 18,
            borderRadius: '50%',
            background: '#8b9cff',
            border: '2px solid white',
            boxShadow: '0 0 0 8px rgba(124,140,255,0.25), 0 10px 28px rgba(0,0,0,0.35)',
            transform: 'translate(-50%, -50%)',
            transition: 'left 650ms ease, top 650ms ease',
            pointerEvents: 'none',
            zIndex: 9998,
          }}
        />
      ) : null}
      <section
        role="dialog"
        aria-live="polite"
        aria-label={locale === 'fi' ? 'Automaattinen demokierros' : 'Automated demo tour'}
        style={{
          position: 'fixed',
          right: 18,
          bottom: 18,
          width: 'min(430px, calc(100vw - 36px))',
          zIndex: 9999,
          background: 'rgba(10,13,28,0.96)',
          color: '#f5f6fc',
          border: '1px solid rgba(255,255,255,0.14)',
          borderRadius: 20,
          boxShadow: '0 24px 70px rgba(0,0,0,0.45)',
          backdropFilter: 'blur(18px)',
          padding: 18,
        }}
      >
        <div style={{ display: 'flex', justifyContent: 'space-between', gap: 12, alignItems: 'flex-start' }}>
          <div>
            <p style={{ margin: 0, fontSize: 12, fontWeight: 800, letterSpacing: '0.08em', textTransform: 'uppercase', color: '#aab6ff' }}>
              {locale === 'fi' ? `Vaihe ${index + 1}/${STEPS.length}` : `Step ${index + 1} of ${STEPS.length}`}
            </p>
            <h2 style={{ margin: '6px 0 0', fontSize: 21, lineHeight: 1.2 }}>{step.title[locale]}</h2>
          </div>
          <button type="button" onClick={exitTour} aria-label={locale === 'fi' ? 'Sulje kierros' : 'Exit tour'} style={{ ...controlStyle, padding: 8 }}>
            <X size={16} aria-hidden="true" />
          </button>
        </div>

        <div style={{ height: 6, borderRadius: 999, background: 'rgba(255,255,255,0.12)', overflow: 'hidden', marginTop: 14 }}>
          <div style={{ height: '100%', width: `${((index + 1) / STEPS.length) * 100}%`, background: '#8b9cff', transition: 'width 350ms ease' }} />
        </div>

        <p style={{ margin: '14px 0 0', color: 'rgba(245,246,252,0.82)', lineHeight: 1.55, fontSize: 14.5 }}>
          {step.body[locale]}
        </p>

        {step.item ? (
          <div style={{ marginTop: 14, border: '1px solid rgba(255,255,255,0.13)', background: 'rgba(255,255,255,0.06)', borderRadius: 14, padding: 13 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', gap: 10, alignItems: 'center' }}>
              <strong style={{ fontSize: 13, color: '#c7ceff' }}>{step.item.id}</strong>
              {step.action ? (
                <span style={{ fontSize: 11, fontWeight: 800, letterSpacing: '0.05em', textTransform: 'uppercase', color: '#0a0d1c', background: '#c7ceff', borderRadius: 999, padding: '4px 8px' }}>
                  {ACTION_LABELS[step.action][locale]}
                </span>
              ) : null}
            </div>
            <p style={{ margin: '8px 0 0', fontWeight: 700, lineHeight: 1.4, textDecoration: step.action === 'delete' ? 'line-through' : 'none' }}>
              {step.item.title[locale]}
            </p>
            {step.item.detail ? <p style={{ margin: '6px 0 0', color: 'rgba(245,246,252,0.72)', fontSize: 13 }}>{step.item.detail[locale]}</p> : null}
            {step.item.status ? <p style={{ margin: '8px 0 0', color: '#a7f3c7', fontSize: 13, fontWeight: 700 }}>{step.item.status[locale]}</p> : null}
          </div>
        ) : null}

        <p style={{ margin: '12px 0 0', fontSize: 12.5, color: 'rgba(245,246,252,0.62)' }}>
          {locale === 'fi'
            ? 'Simuloitu kierros: jaettuun demoon ei tallenneta mitään.'
            : 'Simulated tour: nothing is saved to the shared demo.'}
        </p>

        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, marginTop: 16 }}>
          <button
            type="button"
            onClick={() => setIndex((current) => Math.max(0, current - 1))}
            disabled={index === 0}
            style={{ ...controlStyle, opacity: index === 0 ? 0.45 : 1 }}
          >
            <ChevronLeft size={15} aria-hidden="true" />
            {locale === 'fi' ? 'Takaisin' : 'Back'}
          </button>
          <button type="button" onClick={() => setPaused((current) => !current)} style={controlStyle}>
            {paused ? <Play size={15} aria-hidden="true" /> : <Pause size={15} aria-hidden="true" />}
            {paused ? (locale === 'fi' ? 'Jatka' : 'Resume') : locale === 'fi' ? 'Keskeytä' : 'Pause'}
          </button>
          <button
            type="button"
            onClick={() => (isLast ? exitTour() : setIndex((current) => Math.min(current + 1, STEPS.length - 1)))}
            style={{ ...controlStyle, marginLeft: 'auto', background: '#8b9cff', color: '#0a0d1c', borderColor: 'transparent' }}
          >
            {isLast ? (locale === 'fi' ? 'Valmis' : 'Finish') : locale === 'fi' ? 'Seuraava' : 'Next'}
            <ChevronRight size={15} aria-hidden="true" />
          </button>
        </div>
      </section>
    </>
  );
}
