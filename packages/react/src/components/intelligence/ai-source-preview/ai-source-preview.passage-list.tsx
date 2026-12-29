'use client';

import { forwardRef, useId, type HTMLAttributes, type ReactNode } from 'react';
import { cx } from '../../../internal/cx.js';
import { Skeleton } from '../../feedback/skeleton/index.js';
import type { AiSourcePart } from '../ai-conversation/index.js';
import { AI_SOURCE_LINK_REL, AiSourceGlyph, aiSafeSourceUrl } from '../ai-citation/index.js';

/** One piece of text the assistant found and may answer from. */
export interface AiPassage {
  id: string;
  /** Where in the source it is, e.g. "Late replies" or "Section 4". */
  title: string;
  /** The text as found. */
  text: string;
  /** The document, page or record it comes from. */
  source: AiSourcePart;
  /** How much was read, ready to show, e.g. "264 words" or "Page 12". */
  size?: ReactNode;
}

/** Every visible and assistive-technology string. English defaults. */
export interface AiPassageListMessages {
  /** Heading of the list. Default "Passages found". */
  heading: string;
  /** Read after the count. Default "3 passages". */
  count: (count: number) => string;
  /** Read before the source's name on its button or link. Default "Open". */
  open: string;
  /** Appended to external links for screen readers. */
  newTab: string;
  /** Announced while looking. Default "Looking for passages". */
  loading: string;
  /** Shown when nothing was found. */
  empty: string;
}

export const AI_PASSAGE_LIST_MESSAGES: AiPassageListMessages = {
  heading: 'Passages found',
  count: (n) => (n === 1 ? '1 passage' : `${n} passages`),
  open: 'Open',
  newTab: '(opens in a new tab)',
  loading: 'Looking for passages',
  empty: 'Nothing found in the selected sources.',
};

export interface AiPassageListProps extends Omit<HTMLAttributes<HTMLElement>, 'children'> {
  /** The passages, best match first. */
  passages: readonly AiPassage[];
  /**
   * Called when a source is pressed, e.g. to open AiSourcePreview at the
   * passage. Without it, a source with a safe URL links to it in a new tab.
   */
  onOpen?: ((passage: AiPassage) => void) | undefined;
  /** The search is still running. Shows placeholders after the passages so far. */
  loading?: boolean | undefined;
  /** Lines of text shown per passage. Default 3. */
  lines?: 2 | 3 | 4 | undefined;
  /** Replaces any of the English strings. */
  messages?: Partial<AiPassageListMessages> | undefined;
}

/**
 * The passages the assistant found before it answered: where each is, how much
 * was read, the text itself and the source it can be opened in.
 */
export const AiPassageList = forwardRef<HTMLElement, AiPassageListProps>(function AiPassageList(
  { passages, onOpen, loading = false, lines = 3, messages: messagesProp, className, ...rest },
  ref,
) {
  const m = { ...AI_PASSAGE_LIST_MESSAGES, ...messagesProp };
  const id = useId();
  const headingId = `${id}-heading`;

  const sourceOf = (passage: AiPassage) => {
    const { source } = passage;
    const href = aiSafeSourceUrl(source.url);
    const inner = (
      <>
        <AiSourceGlyph source={source} />
        <span className="mn-ai-passage-list__source-title" dir="auto">
          {source.title}
        </span>
      </>
    );
    if (onOpen)
      return (
        <button
          type="button"
          className="mn-ai-passage-list__source"
          onClick={() => onOpen(passage)}
        >
          <span className="mn-visually-hidden">{m.open} </span>
          {inner}
        </button>
      );
    if (href)
      return (
        <a
          className="mn-ai-passage-list__source"
          href={href}
          target="_blank"
          rel={AI_SOURCE_LINK_REL}
        >
          <span className="mn-visually-hidden">{m.open} </span>
          {inner}
          <span className="mn-visually-hidden"> {m.newTab}</span>
        </a>
      );
    return <span className="mn-ai-passage-list__source">{inner}</span>;
  };

  return (
    <section
      ref={ref}
      role="group"
      aria-labelledby={headingId}
      aria-busy={loading || undefined}
      {...rest}
      className={cx('mn-ai-passage-list', className)}
      data-lines={lines}
    >
      <div className="mn-ai-passage-list__header">
        <p id={headingId} className="mn-ai-passage-list__heading">
          {m.heading}
        </p>
        {passages.length ? (
          <span className="mn-ai-passage-list__count">
            <span aria-hidden>{passages.length}</span>
            <span className="mn-visually-hidden">{m.count(passages.length)}</span>
          </span>
        ) : null}
      </div>
      {passages.length ? (
        <ul className="mn-ai-passage-list__list" aria-labelledby={headingId}>
          {passages.map((passage) => (
            <li key={passage.id} className="mn-ai-passage-list__item">
              <div className="mn-ai-passage-list__line">
                <span className="mn-ai-passage-list__title" dir="auto">
                  {passage.title}
                </span>
                {passage.size != null ? (
                  <span className="mn-ai-passage-list__size">{passage.size}</span>
                ) : null}
              </div>
              <p className="mn-ai-passage-list__text" dir="auto">
                {passage.text}
              </p>
              {sourceOf(passage)}
            </li>
          ))}
        </ul>
      ) : null}
      <div role="status" className="mn-ai-passage-list__status">
        {loading ? (
          <>
            <span className="mn-visually-hidden">{m.loading}</span>
            <Skeleton className="mn-ai-passage-list__skeleton" />
            <Skeleton className="mn-ai-passage-list__skeleton" />
          </>
        ) : passages.length === 0 ? (
          <span className="mn-ai-passage-list__empty">{m.empty}</span>
        ) : null}
      </div>
    </section>
  );
});
