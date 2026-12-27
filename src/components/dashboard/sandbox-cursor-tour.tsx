'use client';

import { useEffect, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import { MousePointer2, X } from 'lucide-react';
import { useTranslation } from '@/lib/i18n';

export const SANDBOX_TOUR_EVENT = 'qmp:start-sandbox-tour';

class TourCancelled extends Error {}

type Rect = { x: number; y: number; w: number; h: number };

export function SandboxCursorTour() {
  const router = useRouter();
  const { tx } = useTranslation();
  const [active, setActive] = useState(false);
  const [caption, setCaption] = useState('');
  const [section, setSection] = useState('');
  const [pos, setPos] = useState({ x: -100, y: -100 });
  const [highlight, setHighlight] = useState<Rect | null>(null);
  const [ripple, setRipple] = useState(0);
  const [finished, setFinished] = useState(false);
  const cancelledRef = useRef(false);
  const runningRef = useRef(false);
  const posRef = useRef({ x: -100, y: -100 });

  useEffect(() => {
    const handler = (event: Event) => {
      const detail = (event as CustomEvent<{ x?: number; y?: number }>).detail;
      void start(detail?.x ?? window.innerWidth / 2, detail?.y ?? window.innerHeight / 2);
    };
    window.addEventListener(SANDBOX_TOUR_EVENT, handler);
    return () => window.removeEventListener(SANDBOX_TOUR_EVENT, handler);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  function stop() {
    document.querySelector('main')?.style.removeProperty('padding-bottom');
    cancelledRef.current = true;
    runningRef.current = false;
    setActive(false);
    setHighlight(null);
  }

  async function sleep(ms: number) {
    const end = Date.now() + ms * 1.55; // tour pacing: deliberately unhurried
    while (Date.now() < end) {
      if (cancelledRef.current) throw new TourCancelled();
      await new Promise((resolve) => setTimeout(resolve, Math.min(60, end - Date.now())));
    }
  }

  async function waitFor<T>(fn: () => T | null | undefined | false, timeout = 14000): Promise<T> {
    const end = Date.now() + timeout;
    while (Date.now() < end) {
      if (cancelledRef.current) throw new TourCancelled();
      const value = fn();
      if (value) return value;
      await new Promise((resolve) => setTimeout(resolve, 140));
    }
    throw new Error('Tour element not found');
  }

  function isVisible(el: Element | null): el is HTMLElement {
    if (!el) return false;
    const rect = (el as HTMLElement).getBoundingClientRect();
    return rect.width > 0 && rect.height > 0;
  }

  async function moveTo(el: HTMLElement) {
    const main = document.querySelector('main');
    if (main) main.style.paddingBottom = '9.5rem';
    let rect = el.getBoundingClientRect();
    const inView = rect.top >= 70 && rect.bottom <= window.innerHeight - 90;
    if (!inView) {
      el.scrollIntoView({ block: 'center', behavior: 'smooth' });
      await sleep(420);
      rect = el.getBoundingClientRect();
    }
    const target = { x: rect.left + rect.width / 2, y: rect.top + rect.height / 2 };
    const distance = Math.hypot(target.x - posRef.current.x, target.y - posRef.current.y);
    setHighlight({ x: rect.left - 4, y: rect.top - 4, w: rect.width + 8, h: rect.height + 8 });
    posRef.current = target;
    setPos(target);
    await sleep(distance > 420 ? 720 : distance > 140 ? 540 : 340);
  }

  async function clickEl(el: HTMLElement, pauseAfter = 520) {
    await moveTo(el);
    setRipple((value) => value + 1);
    await sleep(200);
    el.click();
    await sleep(pauseAfter);
    setHighlight(null);
  }

  function setNativeValue(el: HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement, value: string) {
    const proto = el instanceof HTMLTextAreaElement
      ? HTMLTextAreaElement.prototype
      : el instanceof HTMLSelectElement
        ? HTMLSelectElement.prototype
        : HTMLInputElement.prototype;
    const setter = Object.getOwnPropertyDescriptor(proto, 'value')?.set;
    if (setter) setter.call(el, value);
    else el.value = value;
    el.dispatchEvent(new Event('input', { bubbles: true }));
    el.dispatchEvent(new Event('change', { bubbles: true }));
  }

  async function typeInto(el: HTMLInputElement | HTMLTextAreaElement, text: string, speed = 24) {
    await clickEl(el, 180);
    el.focus();
    let value = '';
    for (const char of text) {
      value += char;
      setNativeValue(el, value);
      await sleep(char === ' ' ? speed / 2 : speed);
    }
    await sleep(220);
  }

  function formEl(): HTMLFormElement | null {
    return document.querySelector<HTMLFormElement>('main form');
  }

  async function waitForm(): Promise<HTMLFormElement> {
    return waitFor(() => formEl());
  }

  function textInputs(form: HTMLFormElement): HTMLInputElement[] {
    return Array.from(form.querySelectorAll<HTMLInputElement>('input'))
      .filter((el) => !['checkbox', 'radio', 'date', 'hidden', 'file'].includes(el.type) && isVisible(el));
  }

  function textAreas(form: HTMLFormElement): HTMLTextAreaElement[] {
    return Array.from(form.querySelectorAll<HTMLTextAreaElement>('textarea')).filter(isVisible);
  }

  async function chooseFormOption(index: number, optionText: string) {
    const button = await waitFor(() => {
      const form = formEl();
      if (!form) return null;
      const buttons = Array.from(form.querySelectorAll<HTMLButtonElement>('button[type="button"]'))
        .filter((btn) => btn.querySelector('span.truncate') && isVisible(btn));
      return buttons[index] ?? null;
    });
    await clickEl(button, 420);
    const item = await waitFor(() => {
      const items = Array.from(document.querySelectorAll<HTMLElement>('ul.qmp-menu li'));
      return items.find((li) => li.textContent?.trim() === optionText && isVisible(li)) ?? null;
    }, 18000);
    await clickEl(item, 560);
  }

  async function navTo(href: string) {
    const link = Array.from(document.querySelectorAll<HTMLAnchorElement>(`aside .qmp-nav-item[href="${href}"]`))
      .find(isVisible);
    if (link) await clickEl(link, 650);
    else {
      router.push(href);
      await sleep(650);
    }
    await waitFor(() => window.location.pathname === href);
    await sleep(550);
  }

  async function clickMainLink(href: string) {
    const link = await waitFor(() => {
      const links = Array.from(document.querySelectorAll<HTMLAnchorElement>(`main a[href="${href}"]`));
      return links.find(isVisible) ?? null;
    });
    await clickEl(link, 650);
    await waitFor(() => window.location.pathname === href);
    await sleep(550);
  }

  async function chooseNativeOption(optionText: string | string[]) {
    const needles = Array.isArray(optionText) ? optionText : [optionText];
    const found = await waitFor(() => {
      const selects = Array.from(document.querySelectorAll<HTMLSelectElement>('main select')).filter(isVisible);
      for (const select of selects) {
        const option = Array.from(select.options).find((item) =>
          needles.some((needle) => item.textContent?.includes(needle)));
        if (option) return { select, value: option.value };
      }
      return null;
    }, 18000);
    await moveTo(found.select);
    setRipple((value) => value + 1);
    await sleep(260);
    setNativeValue(found.select, found.value);
    await sleep(650);
    setHighlight(null);
  }

  async function typeMainSearch(text: string) {
    const input = await waitFor(() => {
      const inputs = Array.from(document.querySelectorAll<HTMLInputElement>('main input'))
        .filter((el) => ['text', 'search', ''].includes(el.type) && isVisible(el));
      return inputs[0] ?? null;
    }, 18000);
    await typeInto(input, text, 30);
    await sleep(650);
  }

  async function submitForm(expectedPath: string, prefix = false) {
    const form = await waitForm();
    const button = await waitFor(() =>
      form.querySelector<HTMLButtonElement>('button[type="submit"]')
      ?? form.querySelector<HTMLButtonElement>('button.qmp-btn-primary'));
    await clickEl(button, 700);
    await waitFor(() => prefix
      ? window.location.pathname.startsWith(expectedPath) && window.location.pathname !== `${expectedPath}new`
      : window.location.pathname === expectedPath, 20000);
    await sleep(750);
  }

  async function clickCheckboxByText(texts: string[]) {
    const label = await waitFor(() => {
      const form = formEl();
      if (!form) return null;
      const labels = Array.from(form.querySelectorAll<HTMLLabelElement>('label'));
      return labels.find((item) =>
        item.querySelector('input[type="checkbox"]')
        && texts.some((text) => item.textContent?.includes(text))
        && isVisible(item)) ?? null;
    }, 18000);
    await clickEl(label, 520);
  }

  function say(text: string, sectionLabel: string) {
    setCaption(tx(text));
    setSection(sectionLabel);
  }

  async function start(startX: number, startY: number) {
    if (runningRef.current) return;
    runningRef.current = true;
    cancelledRef.current = false;
    setFinished(false);
    setActive(true);
    posRef.current = { x: startX, y: startY };
    setPos({ x: startX, y: startY });

    const stamp = String(Date.now()).slice(-6);
    const organizationName = `Sandbox Demo Organization ${stamp}`;
    const projectKey = `DEMO${stamp}`;
    const projectName = `Demo Checkout ${stamp}`;
    const reqKey = `REQ-${stamp}`;
    const reqTitle = 'Saved-card checkout completes within 3 seconds';
    const planName = `Checkout Plan ${stamp}`;
    const caseKey = `TC-${stamp}`;
    const caseTitle = 'Checkout with saved card completes';
    const runName = `Checkout Run ${stamp}`;

    try {
      say('This is your private sandbox. Watch the cursor work through a full QA workflow.', '');
      await sleep(700);

      say('First, create an organization. It isolates projects, test runs, defects, and team members.', `1/9 · ${tx('Organization')}`);
      await navTo('/projects');
      await clickMainLink('/organizations/new');
      let form = await waitForm();
      await typeInto(textInputs(form)[0], organizationName, 24);
      await sleep(650);
      await submitForm('/dashboard');

      say('Now create a project inside that organization.', `2/9 · ${tx('Project')}`);
      await navTo('/projects');
      await clickMainLink('/projects/new');
      await waitForm();
      await chooseFormOption(0, organizationName);
      form = await waitForm();
      await typeInto(textInputs(form)[0], projectKey, 34);
      await typeInto(textInputs(form)[1], projectName, 26);

      say('Cancel discards the form without saving.', `2/9 · ${tx('Project')}`);
      const cancel = await waitFor(() => {
        const link = formEl()?.querySelector<HTMLAnchorElement>('a[href="/projects"]');
        return isVisible(link ?? null) ? link : null;
      });
      await clickEl(cancel, 650);
      await waitFor(() => window.location.pathname === '/projects');
      await sleep(600);

      say('Now create it for real and save.', `2/9 · ${tx('Project')}`);
      await clickMainLink('/projects/new');
      await waitForm();
      await chooseFormOption(0, organizationName);
      form = await waitForm();
      await typeInto(textInputs(form)[0], projectKey, 34);
      await typeInto(textInputs(form)[1], projectName, 26);
      await typeInto(textAreas(form)[0], 'Demo project created by the guided sandbox tour.', 11);
      await submitForm('/projects');

      say('Next, a requirement for this project.', `3/9 · ${tx('Requirement')}`);
      await navTo('/requirements');
      await clickMainLink('/requirements/new');
      await waitForm();
      await chooseFormOption(0, projectName);
      form = await waitForm();
      await typeInto(textInputs(form)[0], reqKey, 34);
      await typeInto(textInputs(form)[1], reqTitle, 20);
      await typeInto(textAreas(form)[0], 'Returning customers paying with a saved card should see confirmation within 3 seconds.', 10);
      await submitForm('/requirements');

      say('A test plan groups the testing effort.', `4/9 · ${tx('Test Plan')}`);
      await navTo('/test-plans');
      await clickMainLink('/test-plans/new');
      await waitForm();
      await chooseFormOption(0, projectName);
      form = await waitForm();
      await typeInto(textInputs(form)[0], planName, 26);
      await typeInto(textAreas(form)[0], 'Covers saved-card checkout for the demo release.', 11);
      await submitForm('/test-plans');

      say('Now a test case, linked to the plan and the requirement.', `5/9 · ${tx('Test Case')}`);
      await navTo('/test-cases');
      await clickMainLink('/test-cases/new');
      await waitForm();
      await chooseFormOption(0, projectName);
      await chooseFormOption(1, planName);
      form = await waitForm();
      await typeInto(textInputs(form)[0], caseKey, 34);
      await typeInto(textInputs(form)[1], caseTitle, 22);
      await typeInto(textAreas(form)[0], 'Verifies saved-card checkout meets the 3 second requirement.', 11);
      if (textAreas(form).length < 4) {
        const addStep = await waitFor(() => {
          const buttons = Array.from(formEl()?.querySelectorAll<HTMLButtonElement>('button[type="button"]') ?? []);
          return buttons.find((btn) =>
            (btn.textContent?.includes('Add Step') || btn.textContent?.includes('Lisää askel'))
            && isVisible(btn)) ?? null;
        });
        await clickEl(addStep, 520);
        await waitFor(() => {
          const current = formEl();
          return current && textAreas(current).length >= 4 ? current : null;
        });
        form = await waitForm();
      }
      await typeInto(textAreas(form)[2], 'Add an item to the cart and confirm payment with the saved card', 12);
      await typeInto(textAreas(form)[3], 'Confirmation appears within 3 seconds', 14);
      await clickCheckboxByText([reqTitle, reqKey]);
      await submitForm('/test-cases');

      say('Create a test run from the plan and pick the case.', `6/9 · ${tx('Test Run')}`);
      await navTo('/test-runs');
      await clickMainLink('/test-runs/new');
      await waitForm();
      await chooseFormOption(0, projectName);
      form = await waitForm();
      await typeInto(textInputs(form)[0], runName, 26);
      await chooseFormOption(1, planName);
      await clickCheckboxByText([caseTitle, caseKey]);
      form = await waitForm();
      if (textInputs(form)[2]) await typeInto(textInputs(form)[2], 'Chrome, Windows', 24);
      await submitForm('/test-runs/', true);

      say('The run is ready to execute. When a case fails, file a defect.', `7/9 · ${tx('Defect')}`);
      await navTo('/defects');
      await clickMainLink('/defects/new');
      form = await waitForm();
      const projectSelect = await waitFor(() => {
        const select = formEl()?.querySelector<HTMLSelectElement>('select');
        if (!select) return null;
        const option = Array.from(select.options).find((item) => item.textContent?.includes(projectName));
        return option ? { select, value: option.value } : null;
      }, 18000);
      await moveTo(projectSelect.select);
      setRipple((value) => value + 1);
      await sleep(260);
      setNativeValue(projectSelect.select, projectSelect.value);
      await sleep(620);
      setHighlight(null);
      form = await waitForm();
      await typeInto(textInputs(form)[1], 'Saved-card checkout spinner exceeds 3 seconds', 18);
      await typeInto(textAreas(form)[0], 'Confirmation took 6.2 seconds with a saved card, over the 3 second requirement.', 10);
      const severity = Array.from(form.querySelectorAll<HTMLSelectElement>('select'))
        .find((select) => Array.from(select.options).some((option) => option.value === 'major'));
      if (severity) {
        await moveTo(severity);
        setRipple((value) => value + 1);
        await sleep(240);
        setNativeValue(severity, 'major');
        await sleep(520);
        setHighlight(null);
      }
      await submitForm('/defects');

      say('Traceability links the requirement to its test case and defect.', `8/9 · ${tx('Traceability')}`);
      await navTo('/traceability');
      await typeMainSearch(reqKey);
      await sleep(900);

      say('Insights: Reports summarize coverage, test runs, and defects for the project.', `9/9 · ${tx('Insights')}`);
      await navTo('/reports');
      await chooseNativeOption(projectName);
      await sleep(1000);

      say('AI Assistant can generate test cases and summaries from a requirement.', `9/9 · ${tx('Insights')}`);
      await navTo('/ai-assistant');
      await chooseNativeOption(projectName);
      await chooseNativeOption([reqTitle, reqKey]);
      await sleep(900);

      say('Audit Log records who created or changed each item.', `9/9 · ${tx('Insights')}`);
      await navTo('/audit-log');
      await typeMainSearch(projectName);
      await sleep(1000);

      await navTo('/dashboard');
      say('Done. The organization and everything after it were created for real in your sandbox. Explore it, edit it, or reset the sandbox from the header.', '');
      setFinished(true);
    } catch (error) {
      if (!(error instanceof TourCancelled)) {
        setCaption(tx('Demo tour could not continue. You can explore the sandbox on your own.'));
        setSection('');
        setFinished(true);
      }
    } finally {
      runningRef.current = false;
      setHighlight(null);
    }
  }

  if (!active) return null;

  return (
    <>
      <div className="fixed inset-0 z-[9990]" aria-hidden />
      {highlight && (
        <div
          className="pointer-events-none fixed z-[9995] rounded-xl border-2 border-[#667eea] shadow-[0_0_0_4px_rgba(102,126,234,0.22)] transition-all duration-300"
          style={{ left: highlight.x, top: highlight.y, width: highlight.w, height: highlight.h }}
          aria-hidden
        />
      )}
      <div
        className="pointer-events-none fixed z-[9999] transition-all duration-700 ease-out"
        style={{ left: pos.x, top: pos.y }}
        aria-hidden
      >
        {ripple > 0 && (
          <span
            key={ripple}
            className="absolute -left-4 -top-4 h-9 w-9 animate-ping rounded-full border-2 border-[#667eea]/70"
          />
        )}
        <MousePointer2 style={{ marginLeft: -3, marginTop: -2 }} className="h-7 w-7 fill-white text-slate-900 drop-shadow-[0_2px_5px_rgba(0,0,0,0.45)]" />
      </div>
      <div className="fixed bottom-4 left-1/2 z-[9998] w-[min(34rem,calc(100vw-2rem))] -translate-x-1/2">
        <div className="flex items-center gap-3 rounded-2xl border border-white/15 bg-[#0a0d1c]/95 px-4 py-3 shadow-2xl backdrop-blur-xl">
          <div className="min-w-0 flex-1">
            {section && (
              <p className="text-[0.6875rem] font-semibold uppercase tracking-wider text-[#a5b4fc]">{section}</p>
            )}
            <p className="text-[0.875rem] leading-5 text-[#f5f6fc]" role="status">{caption}</p>
          </div>
          <button
            type="button"
            onClick={stop}
            className="inline-flex shrink-0 items-center gap-1.5 rounded-xl border border-white/20 px-3 py-2 text-[0.8125rem] font-medium text-white transition-colors hover:bg-white/10"
          >
            <X className="h-4 w-4" />
            {finished ? tx('Close') : tx('Stop demo')}
          </button>
        </div>
      </div>
    </>
  );
}
