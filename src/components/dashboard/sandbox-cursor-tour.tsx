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
  const [chapterMode, setChapterMode] = useState(false);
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
    delete document.body.dataset.qmpSandboxTour;
    document.querySelector('main')?.style.removeProperty('padding-bottom');
    cancelledRef.current = true;
    runningRef.current = false;
    setActive(false);
    setChapterMode(false);
    setHighlight(null);
  }

  function jumpToChapter(href: string, label: string, text: string) {
    cancelledRef.current = true;
    runningRef.current = false;
    delete document.body.dataset.qmpSandboxTour;
    document.querySelector('main')?.style.removeProperty('padding-bottom');
    setHighlight(null);
    posRef.current = { x: -100, y: -100 };
    setPos({ x: -100, y: -100 });
    setChapterMode(true);
    setFinished(true);
    setActive(true);
    setSection(tx(label));
    setCaption(tx(text));
    router.push(href);
  }

  async function sleep(ms: number) {
    const end = Date.now() + ms * 1.9; // tour pacing: deliberately unhurried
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
    if (main) main.style.paddingBottom = '12.5rem';
    let rect = el.getBoundingClientRect();
    const inView = rect.top >= 76 && rect.bottom <= window.innerHeight - 120;
    if (!inView) {
      const before = { x: rect.left, y: rect.top };
      el.scrollIntoView({ block: 'center', behavior: 'auto' });
      await sleep(650);
      rect = el.getBoundingClientRect();
      const shifted = {
        x: posRef.current.x + (rect.left - before.x),
        y: posRef.current.y + (rect.top - before.y),
      };
      posRef.current = shifted;
      setPos(shifted);
    }
    const target = { x: rect.left + rect.width / 2, y: rect.top + rect.height / 2 };
    const distance = Math.hypot(target.x - posRef.current.x, target.y - posRef.current.y);
    setHighlight(null);
    posRef.current = target;
    setPos(target);
    await sleep(distance > 420 ? 720 : distance > 140 ? 540 : 340);
    rect = el.getBoundingClientRect();
    setHighlight({ x: rect.left - 4, y: rect.top - 4, w: rect.width + 8, h: rect.height + 8 });
  }

  async function clickEl(el: HTMLElement, pauseAfter = 520, keepHighlight = false) {
    await moveTo(el);
    setRipple((value) => value + 1);
    await sleep(200);
    el.click();
    await sleep(pauseAfter);
    if (!keepHighlight) setHighlight(null);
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
    await clickEl(el, 180, true);
    el.focus();
    let value = '';
    for (const char of text) {
      value += char;
      setNativeValue(el, value);
      await sleep(char === ' ' ? speed / 2 : speed);
    }
    await sleep(220);
    el.blur();
    setHighlight(null);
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
    const main = document.querySelector('main');
    if (main) {
      const rect = button.getBoundingClientRect();
      const desiredTop = Math.max(556, window.innerHeight - 260);
      const beforeScroll = main.scrollTop;
      main.scrollTop += rect.top - desiredTop;
      const delta = main.scrollTop - beforeScroll;
      if (delta) {
        const shifted = { x: posRef.current.x, y: posRef.current.y - delta };
        posRef.current = shifted;
        setPos(shifted);
        setHighlight(null);
      }
      await sleep(650);
    }
    await clickEl(button, 1000);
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
      setHighlight(null);
      router.push(href);
      await sleep(650);
    }
    await waitFor(() => window.location.pathname === href);
    document.querySelector('main')?.style.setProperty('padding-bottom', '12.5rem');
    await sleep(550);
  }

  async function clickMainLink(href: string) {
    const link = await waitFor(() => {
      const links = Array.from(document.querySelectorAll<HTMLAnchorElement>(`main a[href="${href}"]`));
      return links.find(isVisible) ?? null;
    });
    await clickEl(link, 650);
    await waitFor(() => window.location.pathname === href);
    document.querySelector('main')?.style.setProperty('padding-bottom', '12.5rem');
    await sleep(550);
  }

  async function selectNativeOption(select: HTMLSelectElement, option: HTMLOptionElement) {
    const optionIndex = Array.from(select.options).indexOf(option);
    if (optionIndex < 0) return;
    await moveTo(select);
    setRipple((value) => value + 1);
    await sleep(300);
    const rect = select.getBoundingClientRect();
    const styles = getComputedStyle(select);
    const menuHeight = Math.min(select.options.length * 36 + 8, 260);
    const menuTop = rect.bottom + menuHeight > window.innerHeight - 16
      ? Math.max(76, rect.top - menuHeight - 4)
      : rect.bottom + 4;
    const menu = document.createElement('ul');
    menu.className = 'qmp-menu';
    menu.style.position = 'fixed';
    menu.style.left = `${Math.max(8, Math.min(rect.left, window.innerWidth - rect.width - 8))}px`;
    menu.style.top = `${menuTop}px`;
    menu.style.width = `${rect.width}px`;
    menu.style.maxHeight = '260px';
    menu.style.overflowY = 'auto';
    menu.style.zIndex = '9998';
    menu.style.background = styles.backgroundColor;
    menu.style.color = styles.color;
    menu.style.border = `1px solid ${styles.borderColor}`;
    menu.style.borderRadius = '8px';
    menu.style.boxShadow = '0 12px 32px rgba(0,0,0,0.35)';
    menu.style.padding = '4px';
    menu.style.margin = '0';
    menu.style.listStyle = 'none';
    Array.from(select.options).forEach((itemOption) => {
      const li = document.createElement('li');
      li.textContent = itemOption.textContent;
      li.style.padding = '8px 10px';
      li.style.borderRadius = '6px';
      li.style.fontSize = '13px';
      li.style.lineHeight = '18px';
      li.style.whiteSpace = 'normal';
      li.style.wordBreak = 'break-word';
      if (itemOption === option) li.style.background = 'rgba(102,126,234,0.18)';
      menu.appendChild(li);
    });
    document.body.appendChild(menu);
    await sleep(650);
    const item = menu.children[optionIndex] as HTMLElement;
    menu.scrollTop = Math.max(0, item.offsetTop - 72);
    await sleep(300);
    await clickEl(item, 450);
    setNativeValue(select, option.value);
    select.blur();
    menu.remove();
    setHighlight(null);
    await sleep(450);
  }

  async function chooseNativeOption(optionText: string | string[]) {
    const needles = Array.isArray(optionText) ? optionText : [optionText];
    const found = await waitFor(() => {
      const selects = Array.from(document.querySelectorAll<HTMLSelectElement>('main select')).filter(isVisible);
      for (const select of selects) {
        const option = Array.from(select.options).find((item) =>
          needles.some((needle) => item.textContent?.includes(needle)));
        if (option) return { select, option };
      }
      return null;
    }, 18000);
    await selectNativeOption(found.select, found.option);
  }

  async function typeMainSearch(text: string) {
    const input = await waitFor(() => {
      const inputs = Array.from(document.querySelectorAll<HTMLInputElement>('main input'))
        .filter((el) => ['text', 'search', ''].includes(el.type) && isVisible(el));
      return inputs[0] ?? null;
    }, 18000);
    await typeInto(input, text, 30);
    input.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true }));
    input.dispatchEvent(new KeyboardEvent('keyup', { key: 'Enter', bubbles: true }));
    await sleep(650);
  }

  async function submitForm(expectedPath: string, prefix = false) {
    const form = await waitForm();
    const button = await waitFor(() => {
      const candidates = Array.from(form.querySelectorAll<HTMLButtonElement>(
        'button[type="submit"], button.qmp-btn-primary, button:not([type])'
      ));
      return candidates.find((item) => isVisible(item) && !item.disabled) ?? null;
    });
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

  async function openCreatedAndCancel(listPath: string, texts: string[], sectionLabel: string) {
    say('Open the newly created item, check it, then Cancel back to the list.', sectionLabel);
    const link = await waitFor(() => {
      const links = Array.from(document.querySelectorAll<HTMLAnchorElement>(`main a[href^="${listPath}/"]`));
      return links.find((item) => {
        const href = item.getAttribute('href') ?? '';
        if (href.endsWith('/new') || href.endsWith('/trash')) return false;
        const rowText = item.closest('tr')?.textContent ?? '';
        const text = `${item.textContent ?? ''} ${rowText}`;
        return isVisible(item) && texts.some((needle) => text.includes(needle));
      }) ?? null;
    }, 18000);
    await clickEl(link, 700);
    await waitFor(() => window.location.pathname.startsWith(`${listPath}/`)
      && window.location.pathname !== `${listPath}/new`
      && window.location.pathname !== `${listPath}/trash`);
    document.querySelector('main')?.scrollTo({ top: 0, behavior: 'auto' });
    await sleep(1400);
    const cancel = await waitFor(() => {
      const links = Array.from(document.querySelectorAll<HTMLAnchorElement>(`main a[href="${listPath}"]`));
      return links.find((item) => {
        const text = item.textContent?.trim() ?? '';
        return isVisible(item) && (text === tx('Cancel') || text === 'Cancel' || text === 'Peruuta');
      }) ?? null;
    }, 18000);
    await clickEl(cancel, 650);
    await waitFor(() => window.location.pathname === listPath);
    await sleep(600);
  }

  async function linkCaseToSuite(suiteName: string, caseKey: string, caseTitle: string) {
    say('Now link the test case into the suite, save, then Cancel back to the list.', `7/11 · ${tx('Test Case')}`);
    await navTo('/test-suites');
    const suiteLink = await waitFor(() => {
      const links = Array.from(document.querySelectorAll<HTMLAnchorElement>('main a[href^="/test-suites/"]'));
      return links.find((item) => {
        const href = item.getAttribute('href') ?? '';
        return isVisible(item) && !href.endsWith('/new') && !href.endsWith('/trash')
          && (item.textContent?.includes(suiteName) ?? false);
      }) ?? null;
    }, 18000);
    await clickEl(suiteLink, 700);
    await waitFor(() => window.location.pathname.startsWith('/test-suites/')
      && window.location.pathname !== '/test-suites/new');
    await sleep(750);
    const suiteNameInput = Array.from(document.querySelectorAll<HTMLInputElement>('main input')).filter(isVisible)[0];
    if (suiteNameInput) {
      await moveTo(suiteNameInput);
      await sleep(450);
      setHighlight(null);
    }
    const suiteDescription = Array.from(document.querySelectorAll<HTMLTextAreaElement>('main textarea')).filter(isVisible)[0];
    if (suiteDescription) {
      await moveTo(suiteDescription);
      await sleep(450);
      setHighlight(null);
    }
    await chooseNativeOption([caseKey, caseTitle]);
    const addCase = await waitFor(() => {
      const buttons = Array.from(document.querySelectorAll<HTMLButtonElement>('main button')).filter(isVisible);
      return buttons.find((button) => {
        const text = button.textContent?.trim() ?? '';
        return text === tx('Add Case') || text === 'Add Case';
      }) ?? null;
    }, 18000);
    await clickEl(addCase, 800);
    await waitFor(() => {
      const links = Array.from(document.querySelectorAll<HTMLAnchorElement>('main a[href^="/test-cases/"]'));
      return links.find((item) => isVisible(item) && (item.textContent?.includes(caseKey) ?? false)) ?? null;
    }, 18000);
    const save = await waitFor(() => {
      const buttons = Array.from(document.querySelectorAll<HTMLButtonElement>('main button')).filter(isVisible);
      return buttons.find((button) => {
        const text = button.textContent?.trim() ?? '';
        return text === tx('Save Changes') || text === 'Save Changes';
      }) ?? null;
    }, 18000);
    await clickEl(save, 900);
    const cancel = await waitFor(() => {
      const links = Array.from(document.querySelectorAll<HTMLAnchorElement>('main a[href="/test-suites"]'));
      return links.find((item) => {
        const text = item.textContent?.trim() ?? '';
        return isVisible(item) && (text === tx('Cancel') || text === 'Cancel' || text === 'Peruuta');
      }) ?? null;
    }, 18000);
    await clickEl(cancel, 650);
    await waitFor(() => window.location.pathname === '/test-suites');
    await sleep(600);
  }

  async function chooseDate(index: number, target: string) {
    const trigger = await waitFor(() => {
      const triggers = Array.from(document.querySelectorAll<HTMLButtonElement>('main form button[data-date-trigger="true"]'))
        .filter(isVisible);
      return triggers[index] ?? null;
    }, 18000);
    await clickEl(trigger, 650);
    for (let attempt = 0; attempt < 24; attempt += 1) {
      const day = document.querySelector<HTMLButtonElement>(`button[data-date-value="${target}"]`);
      if (day && isVisible(day)) {
        await clickEl(day, 650);
        return;
      }
      const panel = document.querySelector<HTMLElement>('[data-date-calendar="true"]');
      const selects = panel?.querySelectorAll<HTMLSelectElement>('select');
      if (!panel || !selects || selects.length < 2) {
        await sleep(220);
        continue;
      }
      const [targetYear, targetMonth] = target.split('-').map(Number);
      const viewMonth = Number(selects[0].value) + 1;
      const viewYear = Number(selects[1].value);
      const delta = (targetYear - viewYear) * 12 + (targetMonth - viewMonth);
      if (delta === 0) {
        await sleep(220);
        continue;
      }
      const nav = panel.querySelector<HTMLButtonElement>(
        delta > 0 ? 'button[data-date-next-month="true"]' : 'button[data-date-prev-month="true"]'
      );
      if (!nav) break;
      await clickEl(nav, 420);
    }
    throw new Error(`Tour date not found: ${target}`);
  }

  async function executeFailedRun(caseKey: string) {
    await chooseNativeOption([tx('All Results'), 'All Results', 'Kaikki']);
    const viewSteps = await waitFor(() => {
      const buttons = Array.from(document.querySelectorAll<HTMLButtonElement>('main button')).filter(isVisible);
      return buttons.find((button) =>
        button.textContent?.includes('View steps') || button.textContent?.includes('▼')) ?? null;
    }, 18000);
    await clickEl(viewSteps, 700);

    const actual = await waitFor(() => {
      const areas = Array.from(document.querySelectorAll<HTMLTextAreaElement>('main textarea')).filter(isVisible);
      return areas[0] ?? null;
    }, 18000);
    await typeInto(actual, 'Confirmation took 6.2 seconds, over the 3 second requirement.', 12);

    const status = await waitFor(() => {
      const selects = Array.from(document.querySelectorAll<HTMLSelectElement>('main select')).filter(isVisible);
      return selects.find((select) =>
        select.value === 'not_run'
        && Array.from(select.options).some((option) => option.value === 'failed')) ?? null;
    }, 18000);
    const failedOption = Array.from(status.options).find((option) => option.value === 'failed');
    if (failedOption) await selectNativeOption(status, failedOption);

    const save = await waitFor(() => {
      const buttons = Array.from(document.querySelectorAll<HTMLButtonElement>('main button')).filter(isVisible);
      return buttons.find((button) =>
        button.textContent?.includes(caseKey) && !button.textContent?.includes('▼')) ?? null;
    }, 18000);
    await clickEl(save, 900);
    await sleep(750);

    const hideSteps = await waitFor(() => {
      const buttons = Array.from(document.querySelectorAll<HTMLButtonElement>('main button')).filter(isVisible);
      return buttons.find((button) =>
        button.textContent?.includes('Hide steps') || button.textContent?.includes('▲')) ?? null;
    }, 2500).catch(() => null);
    if (hideSteps) await clickEl(hideSteps, 600);

    const back = await waitFor(() => {
      const links = Array.from(document.querySelectorAll<HTMLAnchorElement>('main a[href="/test-runs"]'));
      return links.find(isVisible) ?? null;
    }, 18000);
    await clickEl(back, 650);
    await waitFor(() => window.location.pathname === '/test-runs');
    await sleep(600);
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
    setChapterMode(false);
    setActive(true);
    document.body.dataset.qmpSandboxTour = 'true';
    posRef.current = { x: startX, y: startY };
    setPos({ x: startX, y: startY });

    const stamp = String(Date.now()).slice(-6);
    const organizationName = `Sandbox Demo Organization ${stamp}`;
    const projectKey = `DEMO${stamp}`;
    const projectName = `Demo Checkout ${stamp}`;
    const milestoneName = `Checkout Release ${stamp}`;
    const reqKey = `REQ-${stamp}`;
    const reqTitle = 'Saved-card checkout completes within 3 seconds';
    const planName = `Checkout Plan ${stamp}`;
    const suiteName = `Saved-card Checkout Suite ${stamp}`;
    const caseKey = `TC-${stamp}`;
    const caseTitle = 'Checkout with saved card completes';
    const runName = `Checkout Run ${stamp}`;
    const dateAfter = (days: number) => {
      const date = new Date();
      date.setDate(date.getDate() + days);
      return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;
    };

    try {
      say('This is your private sandbox. It starts empty. Watch the cursor work through a full QA workflow.', '');
      await sleep(700);

      say('First, create an organization. It isolates projects, test runs, defects, and team members.', `1/11 · ${tx('Organization')}`);
      const startState = await waitFor(() => {
        const create = Array.from(document.querySelectorAll<HTMLElement>('a[href="/organizations/new"], button, a'))
          .find((el) => isVisible(el) && (
            el.getAttribute('href') === '/organizations/new'
            || el.textContent?.trim() === tx('Create Organization')
            || el.textContent?.trim() === 'Create Organization'
          ));
        if (create) return { create };
        const quickLink = Array.from(document.querySelectorAll<HTMLAnchorElement>('main a[href="/requirements/new"], main a[href="/test-cases/new"]'))
          .find(isVisible);
        const reset = Array.from(document.querySelectorAll<HTMLButtonElement>('button'))
          .find((button) => isVisible(button) && (
            button.textContent?.includes(tx('Reset sandbox'))
            || button.textContent?.includes('Reset sandbox')
          ));
        return quickLink || reset ? { create: null } : null;
      }, 18000);
      if (!startState.create) {
        say('This sandbox already has an organization. Reset the sandbox from the header, then watch the guided demo again from an empty sandbox.', '');
        setFinished(true);
        return;
      }
      await clickEl(startState.create, 650);
      await waitFor(() => window.location.pathname === '/organizations/new');
      document.querySelector('main')?.style.setProperty('padding-bottom', '12.5rem');
      await sleep(550);
      let form = await waitForm();
      await typeInto(textInputs(form)[0], organizationName, 24);
      await sleep(650);
      await submitForm('/dashboard');

      say('Open Organization Settings to check the created organization, then return to Projects.', `1/11 · ${tx('Organization')}`);
      await navTo('/settings');
      await waitFor(() => document.body.textContent?.includes(organizationName), 18000);
      await sleep(900);
      await navTo('/projects');

      say('Now create a project inside that organization.', `2/11 · ${tx('Project')}`);
      await clickMainLink('/projects/new');
      await waitForm();
      await chooseFormOption(0, organizationName);
      form = await waitForm();
      await typeInto(textInputs(form)[0], projectKey, 34);
      await typeInto(textInputs(form)[1], projectName, 26);
      await typeInto(textAreas(form)[0], 'Demo project created by the guided sandbox tour.', 11);
      await submitForm('/projects');
      await openCreatedAndCancel('/projects', [projectName], `2/11 · ${tx('Project')}`);

      say('Add a milestone with start and due dates.', `3/11 · ${tx('Milestone')}`);
      await navTo('/milestones');
      await clickMainLink('/milestones/new');
      form = await waitForm();
      await chooseNativeOption(projectName);
      form = await waitForm();
      await typeInto(textInputs(form)[0], milestoneName, 24);
      await chooseNativeOption(tx('In Progress'));
      await chooseDate(0, dateAfter(0));
      await chooseDate(1, dateAfter(14));
      await typeInto(textAreas(form)[0], 'Saved-card checkout release milestone.', 11);
      await submitForm('/milestones');
      await openCreatedAndCancel('/milestones', [milestoneName], `3/11 · ${tx('Milestone')}`);

      say('Next, a requirement for this project.', `4/11 · ${tx('Requirement')}`);
      await navTo('/requirements');
      await clickMainLink('/requirements/new');
      await waitForm();
      await chooseFormOption(0, projectName);
      form = await waitForm();
      await typeInto(textInputs(form)[0], reqKey, 34);
      await typeInto(textInputs(form)[1], reqTitle, 20);
      await typeInto(textAreas(form)[0], 'Returning customers paying with a saved card should see confirmation within 3 seconds.', 10);
      await chooseFormOption(1, tx('Functional'));
      await chooseFormOption(2, tx('High'));
      await chooseFormOption(3, tx('Approved'));
      await submitForm('/requirements');
      await openCreatedAndCancel('/requirements', [reqKey, reqTitle], `4/11 · ${tx('Requirement')}`);

      say('A test plan groups the testing effort and links to the milestone.', `5/11 · ${tx('Test Plan')}`);
      await navTo('/test-plans');
      await clickMainLink('/test-plans/new');
      await waitForm();
      await chooseFormOption(0, projectName);
      await chooseFormOption(1, milestoneName);
      form = await waitForm();
      await typeInto(textInputs(form)[0], planName, 26);
      await typeInto(textAreas(form)[0], 'Covers saved-card checkout for the demo release.', 11);
      await chooseFormOption(2, tx('Active'));
      await chooseDate(0, dateAfter(0));
      await chooseDate(1, dateAfter(10));
      await submitForm('/test-plans');
      await openCreatedAndCancel('/test-plans', [planName], `5/11 · ${tx('Test Plan')}`);

      say('A test suite groups related cases inside the plan.', `6/11 · ${tx('Test Suite')}`);
      await navTo('/test-suites');
      await clickMainLink('/test-suites/new');
      await waitForm();
      await chooseFormOption(0, projectName);
      await chooseFormOption(1, planName);
      form = await waitForm();
      await typeInto(textInputs(form)[0], suiteName, 24);
      await typeInto(textAreas(form)[0], 'Saved-card checkout cases for the demo release.', 11);
      await submitForm('/test-suites');
      await openCreatedAndCancel('/test-suites', [suiteName], `6/11 · ${tx('Test Suite')}`);

      say('Now a test case, linked to the plan, the requirement, and then the suite.', `7/11 · ${tx('Test Case')}`);
      await navTo('/test-cases');
      await clickMainLink('/test-cases/new');
      await waitForm();
      await chooseFormOption(0, projectName);
      await chooseFormOption(1, planName);
      form = await waitForm();
      await typeInto(textInputs(form)[0], caseKey, 34);
      await typeInto(textInputs(form)[1], caseTitle, 22);
      await typeInto(textAreas(form)[0], 'Verifies saved-card checkout meets the 3 second requirement.', 11);
      await typeInto(textAreas(form)[1], 'Returning customer is signed in and has a saved card.', 11);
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
      await chooseFormOption(2, tx('Checkout'));
      await chooseFormOption(3, tx('Functional'));
      await chooseFormOption(4, tx('High'));
      await chooseFormOption(5, tx('Approved'));
      await clickCheckboxByText([reqTitle, reqKey]);
      await submitForm('/test-cases');
      await openCreatedAndCancel('/test-cases', [caseKey, caseTitle], `7/11 · ${tx('Test Case')}`);
      await linkCaseToSuite(suiteName, caseKey, caseTitle);

      say('Create a test run from the plan and pick the suite and the case.', `8/11 · ${tx('Test Run')}`);
      await navTo('/test-runs');
      await clickMainLink('/test-runs/new');
      await waitForm();
      await chooseFormOption(0, projectName);
      form = await waitForm();
      await typeInto(textInputs(form)[0], runName, 26);
      await chooseFormOption(1, planName);
      await clickCheckboxByText([suiteName]);
      await clickCheckboxByText([caseTitle, caseKey]);
      form = await waitForm();
      if (textInputs(form)[1]) await typeInto(textInputs(form)[1], 'Demo Tester', 24);
      if (textInputs(form)[2]) await typeInto(textInputs(form)[2], 'Chrome, Windows', 24);
      if (textAreas(form)[0]) await typeInto(textAreas(form)[0], 'Verify saved-card checkout against the 3 second requirement.', 11);
      await submitForm('/test-runs/', true);

      say('Execute the case, mark it Failed, save the steps, then return to the run list.', `8/11 · ${tx('Test Run')}`);
      await executeFailedRun(caseKey);

      say('The case failed, so file a defect linked to that test case.', `9/11 · ${tx('Defect')}`);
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
      await chooseNativeOption([caseKey, caseTitle]);
      form = await waitForm();
      await typeInto(textInputs(form)[0], `BUG-${stamp}`, 30);
      await typeInto(textInputs(form)[1], 'Saved-card checkout spinner exceeds 3 seconds', 18);
      await typeInto(textAreas(form)[0], 'Confirmation took 6.2 seconds with a saved card, over the 3 second requirement.', 10);
      await chooseFormOption(0, tx('Major'));
      await chooseFormOption(1, tx('High'));
      form = await waitForm();
      await typeInto(textInputs(form)[2], 'Chrome, Windows', 24);
      await typeInto(textAreas(form)[1], 'Add an item to the cart and confirm payment with the saved card.', 11);
      await typeInto(textAreas(form)[2], 'Confirmation appears within 3 seconds.', 14);
      await typeInto(textAreas(form)[3], 'Confirmation took 6.2 seconds.', 14);
      await submitForm('/defects');
      await openCreatedAndCancel('/defects', ['Saved-card checkout spinner exceeds 3 seconds'], `9/11 · ${tx('Defect')}`);

      say('Traceability links the requirement to its test case and defect.', `10/11 · ${tx('Traceability')}`);
      await navTo('/traceability');
      await typeMainSearch(reqKey);
      await sleep(900);

      say('Insights: Reports summarize coverage, test runs, and defects for the project.', `11/11 · ${tx('Insights')}`);
      await navTo('/reports');
      await chooseNativeOption(projectName);
      await sleep(1000);

      say('AI Coverage Copilot generates grouped Happy, Negative, Edge, and Security cases from the requirement, shows coverage gaps, then approves selected cases into the suite.', `11/11 · ${tx('AI Copilot')}`);
      await navTo('/ai-assistant');
      await chooseNativeOption(projectName);
      await chooseNativeOption([reqTitle, reqKey]);
      const generateButton = await waitFor(() => {
        const buttons = Array.from(document.querySelectorAll<HTMLButtonElement>('main button')).filter(isVisible);
        return buttons.find((button) => {
          const label = button.textContent?.trim() ?? '';
          return label === tx('Generate') || label === 'Generate';
        }) ?? null;
      }, 18000);
      await clickEl(generateButton, 1200);
      await waitFor(() => document.body.textContent?.includes(tx('Coverage Copilot')) || document.body.textContent?.includes('Coverage Copilot'), 60000);
      await sleep(1200);
      const approveButton = await waitFor(() => {
        const buttons = Array.from(document.querySelectorAll<HTMLButtonElement>('main button')).filter(isVisible);
        return buttons.find((button) => {
          const label = button.textContent?.trim() ?? '';
          return label.includes(tx('Approve to Suite')) || label.includes('Approve to Suite') || label.includes(tx('Create Selected')) || label.includes('Create Selected');
        }) ?? null;
      }, 18000).catch(() => null);
      if (approveButton) {
        await clickEl(approveButton, 1500);
        await waitFor(() => document.body.textContent?.includes('added to suite') || document.body.textContent?.includes(tx('added to suite')) || document.body.textContent?.includes('test case(s) created'), 30000).catch(() => null);
      }
      await sleep(1400);

      say('Audit Log records who created or changed each item.', `11/11 · ${tx('Insights')}`);
      await navTo('/audit-log');
      await sleep(1600);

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
      delete document.body.dataset.qmpSandboxTour;
      document.querySelector('main')?.style.removeProperty('padding-bottom');
      runningRef.current = false;
      setHighlight(null);
    }
  }

  if (!active) return null;

  return (
    <>
      {!chapterMode && <div className="fixed inset-0 z-[9990]" aria-hidden />}
      {!chapterMode && highlight && (
        <div
          className="pointer-events-none fixed z-[9995] rounded-xl border-2 border-[#667eea] shadow-[0_0_0_4px_rgba(102,126,234,0.22)] transition-none"
          style={{ left: highlight.x, top: highlight.y, width: highlight.w, height: highlight.h }}
          aria-hidden
        />
      )}
      {!chapterMode && (
      <div
        className="pointer-events-none fixed z-[9999] transition-[left,top] duration-700 ease-out"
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
      )}
      <div className="pointer-events-none fixed bottom-4 left-4 md:left-[15.5rem] z-[9998] w-[min(24rem,calc(100vw-2rem))] md:w-[min(24rem,calc(100vw-17rem))]">
        <div className="rounded-2xl border border-white/15 bg-[#0a0d1c]/95 px-4 py-3 shadow-2xl backdrop-blur-xl">
          <div className="flex items-center gap-3">
          <div className="min-w-0 flex-1">
            {section && (
              <p className="text-[0.6875rem] font-semibold uppercase tracking-wider text-[#a5b4fc]">{section}</p>
            )}
            <p className="text-[0.875rem] leading-5 text-[#f5f6fc]" role="status">{caption}</p>
          </div>
          <button
            type="button"
            onClick={stop}
            className="pointer-events-auto inline-flex shrink-0 items-center gap-1.5 rounded-xl border border-white/20 px-3 py-2 text-[0.8125rem] font-medium text-white transition-colors hover:bg-white/10"
          >
            <X className="h-4 w-4" />
            {finished ? tx('Close') : tx('Stop demo')}
          </button>
          </div>
          <div className="pointer-events-auto mt-3 flex flex-wrap gap-1.5">
            {[
              ['AI Copilot', '/ai-assistant', 'AI Coverage Copilot: pick project and requirement, Generate grouped cases, review gaps, approve selected into suite.'],
              ['Traceability', '/traceability', 'Traceability links requirement to test cases, executions, and defects.'],
              ['Reports', '/reports', 'Reports summarize coverage, test runs, and defects.'],
              ['Defects', '/defects', 'Defects linked to failed executions and test cases.'],
              ['Test Runs', '/test-runs', 'Test runs execute suites and record pass, fail, and blocked results.'],
            ].map(([label, href, text]) => (
              <button
                key={href}
                type="button"
                onClick={() => jumpToChapter(href, label, text)}
                className="rounded-full border border-white/20 px-2.5 py-1 text-[0.6875rem] font-medium text-white transition-colors hover:bg-white/10"
              >
                {tx(label)}
              </button>
            ))}
          </div>
        </div>
      </div>
    </>
  );
}
