'use client';

import { useEffect, useId, useRef, useState, type KeyboardEvent, type ReactNode } from 'react';
import { CheckGlyph } from '../../../internal/icons.js';
import { Input } from '../../forms/text-field/index.js';

/** Something to pick from a list. */
export interface Option {
  id: string;
  label: string;
  /** Heading it is listed under. */
  group?: string | undefined;
  /** Other words that find it. */
  keywords?: string | undefined;
  icon?: ReactNode;
  selected?: boolean | undefined;
}

const plain = (text: string) =>
  text
    .normalize('NFD')
    .replace(/\p{Diacritic}/gu, '')
    .toLowerCase();

/** Options in which every word of the query starts a word, or appears in one. */
export function matching<T extends Option>(options: readonly T[], query: string): T[] {
  const words = plain(query).split(/\s+/).filter(Boolean);
  return options.filter((o) => {
    const text = plain(`${o.label} ${o.keywords ?? ''}`);
    return words.every((w) => text.includes(w));
  });
}

/** The rows of a listbox. The element that owns focus points at the active one. */
export function OptionRows({
  id,
  label,
  options,
  active,
  onActive,
  onPick,
}: {
  id: string;
  label: string;
  options: readonly Option[];
  active: number;
  onActive: (index: number) => void;
  onPick: (option: Option) => void;
}) {
  const listRef = useRef<HTMLDivElement | null>(null);
  useEffect(() => {
    listRef.current?.querySelector('[data-active]')?.scrollIntoView?.({ block: 'nearest' });
  }, [active]);
  const groups: { name: string; items: { option: Option; index: number }[] }[] = [];
  options.forEach((option, index) => {
    const name = option.group ?? '';
    const last = groups[groups.length - 1];
    if (last?.name === name) last.items.push({ option, index });
    else groups.push({ name, items: [{ option, index }] });
  });
  return (
    <div
      ref={listRef}
      id={id}
      role="listbox"
      aria-label={label}
      className="mn-ai-automation-sentence__list"
    >
      {groups.map(({ name, items }) => (
        <div
          key={`${name}${items[0]?.index}`}
          role={name ? 'group' : 'presentation'}
          aria-label={name || undefined}
        >
          {name ? (
            <div className="mn-ai-automation-sentence__group" aria-hidden>
              {name}
            </div>
          ) : null}
          {items.map(({ option, index }) => (
            // Keys are handled where focus is: on the field, or on the list around the rows.
            // eslint-disable-next-line jsx-a11y/click-events-have-key-events
            <div
              key={option.id}
              id={`${id}-${index}`}
              role="option"
              tabIndex={-1}
              aria-selected={option.selected ?? index === active}
              data-active={index === active || undefined}
              className="mn-ai-automation-sentence__option"
              onPointerMove={() => {
                if (index !== active) onActive(index);
              }}
              onMouseDown={(e) => e.preventDefault()}
              onClick={() => onPick(option)}
            >
              {option.icon ? (
                <span className="mn-ai-automation-sentence__option-icon" aria-hidden>
                  {option.icon}
                </span>
              ) : null}
              <span className="mn-ai-automation-sentence__option-label" dir="auto">
                {option.label}
              </span>
              {option.selected ? <CheckGlyph /> : null}
            </div>
          ))}
        </div>
      ))}
    </div>
  );
}

/** Arrow keys, Home and End over `count` rows. Returns the new row, or null for other keys. */
export function nextRow(event: KeyboardEvent, active: number, count: number): number | null {
  if (!count || event.altKey || event.ctrlKey || event.metaKey) return null;
  if (event.key === 'ArrowDown') return (active + 1) % count;
  if (event.key === 'ArrowUp') return (active <= 0 ? count : active) - 1;
  return null;
}

/** More rows than this get a field to search them. */
const SEARCH_FROM = 8;

/** A whole list in a popover: searchable when long, and by first letters when short. */
export function OptionPicker({
  label,
  search,
  none,
  options,
  onPick,
}: {
  label: string;
  /** Accessible name and placeholder of the search field. */
  search: string;
  none: string;
  options: readonly Option[];
  onPick: (option: Option) => void;
}) {
  const id = useId();
  const [query, setQuery] = useState('');
  const shown = matching(options, query);
  const [active, setActive] = useState(() =>
    Math.max(
      0,
      options.findIndex((o) => o.selected),
    ),
  );
  const typed = useRef({ text: '', at: 0 });
  const searchable = options.length > SEARCH_FROM;
  const current = shown[active] ? `${id}-${active}` : undefined;

  const onKeyDown = (event: KeyboardEvent) => {
    const to = nextRow(event, active, shown.length);
    if (to !== null) {
      event.preventDefault();
      setActive(to);
    } else if (event.key === 'Enter' && !event.nativeEvent.isComposing) {
      event.preventDefault();
      const option = shown[active];
      if (option) onPick(option);
    } else if (!searchable && event.key === ' ') {
      event.preventDefault();
      const option = shown[active];
      if (option) onPick(option);
    } else if (!searchable && event.key.length === 1 && !event.ctrlKey && !event.metaKey) {
      const now = Date.now();
      typed.current = {
        text: now - typed.current.at < 700 ? typed.current.text + event.key : event.key,
        at: now,
      };
      const found = options.findIndex((o) => plain(o.label).startsWith(plain(typed.current.text)));
      if (found >= 0) setActive(found);
    }
  };
  const rows = (
    <OptionRows
      id={id}
      label={label}
      options={shown}
      active={active}
      onActive={setActive}
      onPick={onPick}
    />
  );
  if (!searchable)
    return (
      // The list itself holds focus, so its rows need no tab stops of their own.
      <div
        role="combobox"
        aria-label={label}
        aria-expanded
        aria-haspopup="listbox"
        aria-controls={id}
        aria-activedescendant={current}
        tabIndex={0}
        data-first=""
        className="mn-ai-automation-sentence__picker"
        onKeyDown={onKeyDown}
      >
        {rows}
      </div>
    );
  return (
    <div className="mn-ai-automation-sentence__picker">
      <Input
        size="sm"
        dir="auto"
        role="combobox"
        aria-expanded
        aria-autocomplete="list"
        aria-controls={id}
        aria-activedescendant={current}
        aria-label={search}
        placeholder={search}
        data-first=""
        value={query}
        onChange={(e) => {
          setQuery(e.target.value);
          setActive(0);
        }}
        onKeyDown={onKeyDown}
      />
      {shown.length ? rows : <p className="mn-ai-automation-sentence__none">{none}</p>}
    </div>
  );
}
