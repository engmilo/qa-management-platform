'use client';

import { useEffect, useLayoutEffect, useRef, useState, useCallback } from 'react';

import Link from 'next/link';
import { useTranslation } from '@/lib/i18n';
import { Calendar, ChevronDown, ChevronLeft, ChevronRight, X } from 'lucide-react';

export const inputCls =
  'w-full h-9 rounded-[0.625rem] border border-[var(--app-input-border)] bg-[var(--app-input-bg)] px-3 text-[0.8125rem] text-[var(--app-text)] shadow-[var(--app-inset)] placeholder:text-[var(--app-muted)] transition-colors hover:border-[var(--app-input-border-hover)] focus:outline-none focus:border-[var(--app-focus-border)] focus:ring-[0.1875rem] focus:ring-[var(--app-accent-ring)]';

export const labelCls =
  'block text-[0.78125rem] font-medium text-[var(--app-text-2)] mb-1.5';

type Option = { value: string; label: string };

export function FormField({ label, children, labelClassName }: { label: string; children: React.ReactNode; labelClassName?: string }) {
  const { tx } = useTranslation();
  return (
    <div>
      <label className={labelClassName ?? labelCls}>{tx(label)}</label>
      {children}
    </div>
  );
}

/* =========================================================================
   FormSelect — accessible custom select
   Supports: ArrowUp/Down, Home/End, Enter/Space to select, Escape to close,
   Tab to move away. ARIA: listbox, option, aria-selected, aria-activedescendant.
   ========================================================================= */
export function FormSelect({
  label,
  value,
  onChange,
  options,
  placeholder,
}: {
  label: string;
  value: string;
  onChange: (v: string) => void;
  options: Option[];
  placeholder?: string;
}) {
  const { tx } = useTranslation();
  const [open, setOpen] = useState(false);
  const [dropUp, setDropUp] = useState(false);
  const [menuMaxH, setMenuMaxH] = useState(420);
  const [activeIndex, setActiveIndex] = useState(-1);
  const containerRef = useRef<HTMLDivElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const listRef = useRef<HTMLUListElement>(null);
  const optionRefs = useRef<(HTMLLIElement | null)[]>([]);

  const allOptions = [
    ...(placeholder !== undefined ? [{ value: '', label: placeholder }] : []),
    ...options,
  ];

  const selected = options.find((o) => o.value === value);
  const display = tx(selected ? selected.label : (placeholder ?? 'Select'));

  // Close on outside click
  useEffect(() => {
    function onClick(e: MouseEvent) {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    }
    document.addEventListener('mousedown', onClick);
    return () => document.removeEventListener('mousedown', onClick);
  }, []);

  // Focus management: when opening, set active to current selection
  useEffect(() => {
    if (open) {
      const idx = allOptions.findIndex((o) => o.value === value);
      setActiveIndex(idx >= 0 ? idx : 0);
    } else {
      setActiveIndex(-1);
    }
  }, [open]); // eslint-disable-line react-hooks/exhaustive-deps

  // Scroll active option into view
  useEffect(() => {
    if (open && activeIndex >= 0 && optionRefs.current[activeIndex]) {
      optionRefs.current[activeIndex]?.scrollIntoView({ block: 'nearest' });
    }
  }, [activeIndex, open]);

  const selectOption = useCallback((idx: number) => {
    const opt = allOptions[idx];
    if (opt) {
      onChange(opt.value);
    }
    setOpen(false);
    triggerRef.current?.focus();
  }, [allOptions, onChange]);

  const handleKeyDown = useCallback((e: React.KeyboardEvent) => {
    if (!open) {
      // Open on Enter, Space, or arrow keys when closed
      if (e.key === 'Enter' || e.key === ' ' || e.key === 'ArrowDown' || e.key === 'ArrowUp') {
        e.preventDefault();
        setOpen(true);
      }
      return;
    }

    switch (e.key) {
      case 'ArrowDown':
        e.preventDefault();
        setActiveIndex((prev) => (prev < allOptions.length - 1 ? prev + 1 : 0));
        break;
      case 'ArrowUp':
        e.preventDefault();
        setActiveIndex((prev) => (prev > 0 ? prev - 1 : allOptions.length - 1));
        break;
      case 'Home':
        e.preventDefault();
        setActiveIndex(0);
        break;
      case 'End':
        e.preventDefault();
        setActiveIndex(allOptions.length - 1);
        break;
      case 'Enter':
      case ' ':
        e.preventDefault();
        if (activeIndex >= 0) {
          selectOption(activeIndex);
        }
        break;
      case 'Escape':
        e.preventDefault();
        setOpen(false);
        triggerRef.current?.focus();
        break;
      case 'Tab':
        // Let Tab close the menu naturally
        setOpen(false);
        break;
    }
  }, [open, activeIndex, allOptions.length, selectOption]);

  const toggle = () => {
    if (!open && containerRef.current) {
      const rect = containerRef.current.getBoundingClientRect();
      const viewportH = window.visualViewport?.height ?? window.innerHeight;
      const itemCount = allOptions.length;
      const menuH = itemCount * 29 + 8;
      const mainTop = containerRef.current.closest('main')?.getBoundingClientRect().top ?? 0;
      const spaceAbove = rect.top - mainTop;
      const spaceBelow = viewportH - rect.bottom;
      const up = spaceBelow < menuH + 8 && spaceAbove > spaceBelow;
      setDropUp(up);
      setMenuMaxH(Math.max(120, Math.min(menuH, (up ? spaceAbove : spaceBelow) - 8)));
    }
    setOpen((v) => !v);
  };

  const listId = `form-select-${label.replace(/\s+/g, '-').toLowerCase()}`;

  return (
    <FormField label={label}>
      <div ref={containerRef} className="relative">
        <button
          ref={triggerRef}
          type="button"
          onClick={toggle}
          onKeyDown={handleKeyDown}
          aria-haspopup="listbox"
          aria-expanded={open}
          aria-controls={open ? listId : undefined}
          aria-label={tx(label)}
          className={`${inputCls} flex items-center justify-between text-left pr-10 cursor-pointer`}
        >
          <span className="truncate max-sm:min-w-0" title={display}>{display}</span>
          <ChevronDown className="w-4 h-4 text-[var(--app-muted)] absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none" />
        </button>
        {open && (
          <ul
            id={listId}
            ref={listRef}
            role="listbox"
            aria-label={tx(label)}
            aria-activedescendant={activeIndex >= 0 ? `${listId}-opt-${activeIndex}` : undefined}
            tabIndex={-1}
            style={{ maxHeight: menuMaxH }}
            onKeyDown={handleKeyDown}
            className={`qmp-menu absolute z-50 left-0 right-0 ${dropUp ? 'bottom-full mb-1' : 'top-full mt-1'} overflow-y-auto p-1 outline-none`}
          >
            {allOptions.map((o, i) => (
              <li
                key={`${o.value}-${o.label}`}
                ref={(el) => { optionRefs.current[i] = el; }}
                id={`${listId}-opt-${i}`}
                role="option"
                aria-selected={o.value === value}
                onClick={() => selectOption(i)}
                onMouseEnter={() => setActiveIndex(i)}
                className={
                  o.value === value
                    ? "px-2.5 py-1.5 leading-[1.25] text-[0.8125rem] rounded-lg cursor-pointer bg-[var(--app-accent-soft)] text-[var(--app-accent-text)] font-medium"
                    : activeIndex === i
                      ? "px-2.5 py-1.5 leading-[1.25] text-[0.8125rem] rounded-lg cursor-pointer bg-[var(--app-hover)] text-[var(--app-text)]"
                      : "px-2.5 py-1.5 leading-[1.25] text-[0.8125rem] rounded-lg cursor-pointer text-[var(--app-text)] hover:bg-[var(--app-hover)]"
                }
              >
                {tx(o.label)}
              </li>
            ))}
          </ul>
        )}
      </div>
    </FormField>
  );
}

function formatDateValue(year: number, month: number, day: number) {
  return `${year}-${String(month + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
}

function parseDateValue(value: string) {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value);
  return match ? { year: Number(match[1]), month: Number(match[2]) - 1, day: Number(match[3]) } : null;
}

// Desktop/tablet keep the native picker. Mobile gets an in-viewport calendar
// panel because the native popup position cannot be controlled with CSS.
export function DateField({
  label,
  value,
  onChange,
  labelClassName,
  inputClassName,
  hideLabel,
}: {
  label: string;
  value: string;
  onChange: (v: string) => void;
  labelClassName?: string;
  inputClassName?: string;
  hideLabel?: boolean;
}) {
  const { tx, locale } = useTranslation();
  const dateRef = useRef<HTMLInputElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const panelRef = useRef<HTMLDivElement>(null);
  const [open, setOpen] = useState(false);
  const [anchor, setAnchor] = useState<{ left: number; top: number } | null>(null);
  const localeTag = locale === 'fi' ? 'fi-FI' : 'en-US';
  const display = value ? new Date(value + "T00:00:00").toLocaleDateString(localeTag, { month: "short", day: "numeric", year: "numeric" }) : "";
  const parsed = parseDateValue(value);
  const today = new Date();
  const todayValue = formatDateValue(today.getFullYear(), today.getMonth(), today.getDate());
  const [view, setView] = useState(() => parsed
    ? { year: parsed.year, month: parsed.month }
    : { year: today.getFullYear(), month: today.getMonth() });
  const [focusDay, setFocusDay] = useState<number | null>(null);

  function daysInMonthView(y: number, m: number) {
    return new Date(y, m + 1, 0).getDate();
  }

  function moveFocus(delta: number) {
    const days = daysInMonthView(view.year, view.month);
    const current = focusDay ?? parsed?.day ?? today.getDate();
    let next = current + delta;
    if (next < 1) {
      // Move to previous month
      const prev = new Date(view.year, view.month, 0);
      setView({ year: prev.getFullYear(), month: prev.getMonth() });
      setFocusDay(daysInMonthView(prev.getFullYear(), prev.getMonth()));
    } else if (next > days) {
      // Move to next month
      const nextM = new Date(view.year, view.month + 1, 1);
      setView({ year: nextM.getFullYear(), month: nextM.getMonth() });
      setFocusDay(1);
    } else {
      setFocusDay(next);
    }
  }

  function closeCalendar() {
    setOpen(false);
    setAnchor(null);
    setFocusDay(null);
    triggerRef.current?.focus();
  }

  function selectDate(day: number) {
    const dateValue = formatDateValue(view.year, view.month, day);
    onChange(dateValue);
    closeCalendar();
  }

  useEffect(() => {
    if (!open) return;
    panelRef.current?.focus();
    function onKey(e: KeyboardEvent) {
      switch (e.key) {
        case 'Escape':
          e.preventDefault();
          closeCalendar();
          break;
        case 'ArrowLeft':
          e.preventDefault();
          moveFocus(-1);
          break;
        case 'ArrowRight':
          e.preventDefault();
          moveFocus(1);
          break;
        case 'ArrowUp':
          e.preventDefault();
          moveFocus(-7);
          break;
        case 'ArrowDown':
          e.preventDefault();
          moveFocus(7);
          break;
        case 'Enter':
        case ' ':
          e.preventDefault();
          if (focusDay !== null) {
            selectDate(focusDay);
          }
          break;
        case 'Tab':
          // Let Tab close the panel and move focus naturally
          closeCalendar();
          break;
      }
    }
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [open, focusDay, view]);

  useLayoutEffect(() => {
    if (!open || !anchor) return;
    function place() {
      const trigger = triggerRef.current;
      const panel = panelRef.current;
      if (!trigger || !panel) return;
      const rect = trigger.getBoundingClientRect();
      const panelRect = panel.getBoundingClientRect();
      const width = panelRect.width;
      const height = panelRect.height;
      const left = Math.max(16, Math.min(rect.left, window.innerWidth - width - 16));
      let top = rect.bottom + 8;
      if (top + height > window.innerHeight - 16 && rect.top - height - 8 >= 16) {
        top = rect.top - height - 8;
      }
      top = Math.max(16, Math.min(top, window.innerHeight - height - 16));
      setAnchor((prev) => (
        prev && Math.abs(prev.left - left) < 1 && Math.abs(prev.top - top) < 1
          ? prev
          : { left, top }
      ));
    }
    place();
    window.addEventListener('resize', place);
    window.addEventListener('scroll', place, true);
    return () => {
      window.removeEventListener('resize', place);
      window.removeEventListener('scroll', place, true);
    };
  }, [open, anchor?.left, anchor?.top, view.year, view.month]);

  function openCalendar() {
    const initial = parsed ?? { year: today.getFullYear(), month: today.getMonth(), day: today.getDate() };
    setView({ year: initial.year, month: initial.month });
    const tour = document.body.dataset.qmpSandboxTour === 'true';
    if (tour || window.matchMedia('(max-width: 639px)').matches) {
      if (tour && triggerRef.current) {
        const rect = triggerRef.current.getBoundingClientRect();
        const width = Math.min(384, window.innerWidth - 32);
        const left = Math.max(16, Math.min(rect.left, window.innerWidth - width - 16));
        let top = rect.bottom + 8;
        if (top + 408 > window.innerHeight) top = Math.max(16, rect.top - 408);
        setAnchor({ left, top });
      } else {
        setAnchor(null);
      }
      setOpen(true);
    } else if (dateRef.current?.showPicker) {
      try { dateRef.current.showPicker(); } catch { dateRef.current.focus(); }
    } else {
      dateRef.current?.click();
    }
  }

  function moveMonth(delta: number) {
    setView((v) => {
      const next = new Date(v.year, v.month + delta, 1);
      return { year: next.getFullYear(), month: next.getMonth() };
    });
  }

  const monthNames = Array.from({ length: 12 }, (_, m) =>
    new Date(2024, m, 1).toLocaleDateString(localeTag, { month: 'long' }));
  const weekdayNames = Array.from({ length: 7 }, (_, i) =>
    new Date(2024, 0, 1 + i).toLocaleDateString(localeTag, { weekday: 'short' }));
  const firstOffset = (new Date(view.year, view.month, 1).getDay() + 6) % 7;
  const daysInMonth = new Date(view.year, view.month + 1, 0).getDate();
  const cells: (number | null)[] = [
    ...Array.from({ length: firstOffset }, () => null),
    ...Array.from({ length: daysInMonth }, (_, i) => i + 1),
  ];
  const startYear = Math.min(view.year, today.getFullYear() - 10);
  const endYear = Math.max(view.year, today.getFullYear() + 10);
  const years = Array.from({ length: endYear - startYear + 1 }, (_, i) => startYear + i);
  const prevMonthLabel = new Date(view.year, view.month - 1, 1)
    .toLocaleDateString(localeTag, { month: 'long', year: 'numeric' });
  const nextMonthLabel = new Date(view.year, view.month + 1, 1)
    .toLocaleDateString(localeTag, { month: 'long', year: 'numeric' });
  const navBtnCls = "flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-[var(--app-text-2)] hover:bg-[var(--app-hover)]";

  const field = (
    <div className="relative min-w-0 w-full max-w-full">
      <button
        ref={triggerRef}
        type="button"
        onClick={openCalendar}
        aria-haspopup="dialog"
        aria-expanded={open}
        data-date-trigger="true"
        aria-label={tx(label)}
        className={`${inputClassName ?? `${inputCls} pr-10`} relative flex min-w-0 max-w-full items-center text-left cursor-pointer`}
      >
        <span className={`min-w-0 truncate pr-6 ${display ? '' : 'text-[var(--app-muted)]'}`}>
          {display || tx("dd/mm/yyyy")}
        </span>
      </button>
      <input ref={dateRef} type="date" value={value} onChange={(e) => onChange(e.target.value)} aria-hidden="true" tabIndex={-1} className="absolute inset-0 h-full w-full opacity-0 pointer-events-none" />
      <Calendar className="w-4 h-4 text-[var(--app-muted)] absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none" />
      {open && (
        <div
          className={anchor ? "fixed inset-0 z-[120] bg-slate-950/30" : "fixed inset-0 z-[120] flex items-end justify-center bg-slate-950/50 sm:items-center sm:p-4"}
          onMouseDown={(e) => { if (e.target === e.currentTarget) closeCalendar(); }}
        >
          <div
            ref={panelRef}
            tabIndex={-1}
            role="dialog"
            data-date-calendar="true"
            aria-modal="true"
            aria-label={tx(label)}
            style={anchor ? { position: 'fixed', left: anchor.left, top: anchor.top, width: 'min(24rem, calc(100vw - 2rem))' } : undefined}
            className="max-h-[calc(100dvh-1rem)] w-full max-w-sm overflow-y-auto rounded-t-2xl border border-[var(--app-border)] bg-[var(--app-surface)] p-4 pb-[max(1rem,env(safe-area-inset-bottom))] text-[var(--app-text)] shadow-xl outline-none sm:rounded-2xl"
          >
            <div className="mb-2 flex items-center gap-1">
              <button type="button" data-date-prev-month="true" aria-label={prevMonthLabel} onClick={() => moveMonth(-1)} className={navBtnCls}>
                <ChevronLeft className="h-5 w-5" />
              </button>
              <select
                aria-label={monthNames[view.month]}
                value={view.month}
                onChange={(e) => setView((v) => ({ ...v, month: Number(e.target.value) }))}
                className="h-10 min-w-0 flex-1 rounded-lg px-2 text-sm font-semibold capitalize"
              >
                {monthNames.map((name, m) => <option key={name} value={m}>{name}</option>)}
              </select>
              <select
                aria-label={String(view.year)}
                value={view.year}
                onChange={(e) => setView((v) => ({ ...v, year: Number(e.target.value) }))}
                className="h-10 w-24 shrink-0 rounded-lg px-2 text-sm font-semibold"
              >
                {years.map((y) => <option key={y} value={y}>{y}</option>)}
              </select>
              <button type="button" data-date-next-month="true" aria-label={nextMonthLabel} onClick={() => moveMonth(1)} className={navBtnCls}>
                <ChevronRight className="h-5 w-5" />
              </button>
              <button type="button" aria-label={tx('Cancel')} onClick={closeCalendar} className={navBtnCls}>
                <X className="h-5 w-5" />
              </button>
            </div>
            <div role="row" className="grid grid-cols-7">
              {weekdayNames.map((name) => (
                <div key={name} role="columnheader" className="py-1 text-center text-xs font-medium capitalize text-[var(--app-muted)]">{name}</div>
              ))}
            </div>
            <div role="grid" aria-label={tx('Date picker calendar')} className="grid grid-cols-7">
              {cells.map((day, i) => {
                if (!day) return <span key={`empty-${i}`} role="gridcell" aria-disabled="true" />;
                const dateValue = formatDateValue(view.year, view.month, day);
                const selected = dateValue === value;
                const isToday = dateValue === todayValue;
                const isFocused = focusDay === day;
                return (
                  <button
                    key={dateValue}
                    data-date-value={dateValue}
                    type="button"
                    role="gridcell"
                    aria-selected={selected}
                    aria-current={isToday ? 'date' : undefined}
                    aria-label={new Date(view.year, view.month, day).toLocaleDateString(localeTag, { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })}
                    onFocus={() => setFocusDay(day)}
                    onClick={() => selectDate(day)}
                    tabIndex={isFocused || (!focusDay && selected) ? 0 : -1}
                    className={`h-10 w-full rounded-full text-sm ${selected ? 'bg-[var(--app-accent)] font-semibold text-white' : isFocused ? 'bg-[var(--app-hover-strong)] ring-2 ring-inset ring-[var(--app-accent)]' : 'hover:bg-[var(--app-hover)]'} ${isToday && !selected && !isFocused ? 'ring-1 ring-inset ring-[var(--app-accent)]' : ''}`}
                  >
                    {day}
                  </button>
                );
              })}
            </div>
            <button type="button" onClick={closeCalendar} className="qmp-btn qmp-btn-secondary mt-3 w-full">
              {tx('Cancel')}
            </button>
          </div>
        </div>
      )}
    </div>
  );

  return hideLabel ? field : (
    <FormField label={label} labelClassName={labelClassName}>{field}</FormField>
  );
}

export function FormActions({
  submitLabel,
  saving,
  savingLabel,
  cancelHref,
}: {
  submitLabel: string;
  saving: boolean;
  savingLabel: string;
  cancelHref: string;
}) {
  const { tx } = useTranslation();
  return (
    <div className="flex items-center gap-2 pt-4 border-t border-[var(--app-border)]">
      <button
        type="submit"
        disabled={saving}
        className="qmp-btn qmp-btn-primary"
      >
        {saving ? tx(savingLabel) : tx(submitLabel)}
      </button>
      <Link
        href={cancelHref}
        className="qmp-btn qmp-btn-secondary"
      >
        {tx('Cancel')}
      </Link>
    </div>
  );
}
