'use client';

import { forwardRef, useEffect, useMemo, useRef, useState, type HTMLAttributes } from 'react';
import { cx } from '../../../internal/cx.js';
import {
  AiMarkdown,
  blockText,
  parseMarkdownBlocks,
  parseMarkdownIncremental,
  type AiMarkdownMessages,
  type AiMarkdownProps,
  type MarkdownBlock,
  type MarkdownParseState,
} from '../ai-markdown/index.js';

/** Every user-visible (spoken) string AiStreamingText adds. */
export interface AiStreamingTextMessages {
  /** Announced when streaming ends. Default "Response complete". */
  complete: string;
  /** Announced in place of a code block's contents. Default "Code block". */
  codeBlock: string;
  /** Announced in place of a table's contents. Default "Table". */
  table: string;
}

export const AI_STREAMING_TEXT_MESSAGES: AiStreamingTextMessages = {
  complete: 'Response complete',
  codeBlock: 'Code block',
  table: 'Table',
};

export interface AiStreamingTextProps
  extends
    Omit<HTMLAttributes<HTMLDivElement>, 'children'>,
    Pick<
      AiMarkdownProps,
      | 'headingLevelOffset'
      | 'allowImages'
      | 'allowImageHosts'
      | 'resolveImageUrl'
      | 'externalLinksInNewTab'
      | 'renderCode'
      | 'renderMath'
      | 'codeBlockProps'
    > {
  /** The Markdown received so far. It normally only grows while `streaming`. */
  text: string;
  /** True while more text is arriving: shows the caret, sets `aria-busy` and announces sentences. */
  streaming: boolean;
  /**
   * Announce new complete sentences and paragraphs, then "Response complete",
   * through a polite live region. Turn it off when the surrounding thread
   * announces messages itself. Default true.
   */
  announce?: boolean;
  /** Minimum milliseconds between announcements. Values below 1000 are raised to 1000. Default 1000. */
  announceInterval?: number;
  /**
   * Whether "Response complete" may be announced when this text stops
   * streaming. Pass false while the reply as a whole goes on (a tool runs
   * after this text), then true once it finishes: the announcement follows
   * the message, not the text part. Default true.
   */
  announceComplete?: boolean;
  /** Show the blinking caret at the end while streaming (static under reduced motion). Default true. */
  caret?: boolean;
  /**
   * Evens out bursty chunks: text that arrives in lumps is revealed at a
   * steady pace instead of jumping, and the reveal catches up within about
   * half a second, so nothing lags behind. Only what is drawn changes: the
   * final text is the same, and announcements follow the text as it arrived.
   * Instant under `prefers-reduced-motion`, on the server and for text that
   * was never streaming. Default false.
   */
  smooth?: boolean;
  /**
   * The slowest the smoothed reveal goes, in characters per second, when
   * little is waiting. Default 60.
   */
  smoothRate?: number;
  /** With `smooth`: each new block also fades in softly. Off under reduced motion. Default false. */
  smoothFade?: boolean;
  /** Replaces any of the spoken English strings. */
  messages?: Partial<AiStreamingTextMessages> | undefined;
  /** Passed to AiMarkdown as its `messages`. */
  markdownMessages?: Partial<AiMarkdownMessages> | undefined;
}

const ESCAPE_OR_CODE = /\\.|`+/g;

/** Delimiter runs of `*`, `_`, `~` outside code spans, with CommonMark flanking. */
function openEmphasis(src: string): string[] {
  const stack: { char: string; len: number }[] = [];
  const re = /\\.|(`+)|([*_~]+)/g;
  let codeRun = 0;
  for (let m = re.exec(src); m; m = re.exec(src)) {
    if (m[1]) {
      if (codeRun === 0) codeRun = m[1].length;
      else if (codeRun === m[1].length) codeRun = 0;
      continue;
    }
    if (!m[2] || codeRun) continue;
    // A run may mix characters ("*_"); handle the first character's run only.
    const char = m[2][0] as string;
    let len = 1;
    while (m[2][len] === char) len += 1;
    re.lastIndex = m.index + len;
    const before = m.index === 0 ? ' ' : (src[m.index - 1] as string);
    const after = src[m.index + len] ?? ' ';
    const space = /\s/;
    const punct = /[\p{P}\p{S}]/u;
    const left =
      !space.test(after) && (!punct.test(after) || space.test(before) || punct.test(before));
    const right =
      !space.test(before) && (!punct.test(before) || space.test(after) || punct.test(after));
    const canOpen = char === '_' ? left && (!right || punct.test(before)) : left;
    const canClose = char === '_' ? right && (!left || punct.test(after)) : right;
    if (char === '~' && len > 2) continue;
    const at = canClose ? stack.map((s) => s.char).lastIndexOf(char) : -1;
    if (at >= 0) stack.splice(at);
    else if (canOpen) stack.push({ char, len });
  }
  return stack.map((s) => s.char.repeat(s.len)).reverse();
}

/**
 * Makes the unfinished end of a streaming answer displayable without flashes:
 * closes open emphasis and code spans, hides a link whose target is still
 * arriving (its text shows plainly), hides a lone trailing `*`/`_`/`` ` ``,
 * and holds back table rows until the delimiter row makes them a table. Pass
 * only the last block's source; an unclosed code fence already renders as code.
 */
export function completeStreamingMarkdown(src: string): string {
  const firstLine = src.split('\n', 1)[0] ?? '';
  // Code and display maths are not Markdown: leave their source alone.
  if (/^ {0,3}(`{3,}|~{3,}|\$\$|\\\[)/.test(firstLine) || /^( {4}|\t)/.test(firstLine)) return src;

  let lines = src.split('\n');
  const parsed = parseMarkdownBlocks(src);
  if (!parsed.some((b) => b.type === 'table')) {
    // Table header (and partial delimiter row) not yet a table: hold them back.
    while (lines.length && /^\s*\|/.test(lines[lines.length - 1] as string))
      lines = lines.slice(0, -1);
  }
  let s = lines.join('\n');

  // A link or image whose target is still arriving shows its text only.
  s = s.replace(/!?\[([^\]\n]*)\]\([^)\s]*$/, '$1');
  s = s.replace(/!?\[([^\]\n^][^\]\n]*)\]$/, '$1');
  s = s.replace(/!?\[\^?[^\]\n]*$/, (m) => (m.startsWith('[^') ? '' : m.replace(/^!?\[/, '')));
  // A delimiter run with nothing after it yet.
  s = s.replace(/(^|\s)[*_~`]+$/, '$1');

  // Close an open code span.
  let open = 0;
  for (const m of s.matchAll(ESCAPE_OR_CODE)) {
    if (m[0][0] !== '`') continue;
    if (open === 0) open = m[0].length;
    else if (open === m[0].length) open = 0;
  }
  if (open) return `${s.replace(/\s+$/, '')}${'`'.repeat(open)}`;

  const closers = openEmphasis(s);
  return closers.length ? `${s.replace(/\s+$/, '')}${closers.join('')}` : s;
}

/** How long the smoothed reveal takes to catch up with what has arrived, in milliseconds. */
const CATCH_UP_MS = 500;

function prefersReducedMotion(): boolean {
  return (
    typeof window !== 'undefined' &&
    typeof window.matchMedia === 'function' &&
    window.matchMedia('(prefers-reduced-motion: reduce)').matches
  );
}

/** Never cut between the two halves of a surrogate pair (an emoji, say). */
function safeCut(text: string, at: number): number {
  if (at <= 0 || at >= text.length) return Math.max(0, Math.min(at, text.length));
  const code = text.charCodeAt(at);
  return code >= 0xdc00 && code <= 0xdfff ? at + 1 : at;
}

/**
 * How many characters of a growing text to draw. While `enabled` and the text
 * streams (or still has a backlog), the count rises every frame at a pace
 * that clears the backlog in about half a second and never drops below
 * `rate`. Everything else is drawn at once.
 */
function useSmoothedLength(
  text: string,
  streaming: boolean,
  enabled: boolean,
  rate: number,
): number {
  // Text present at mount (history, the server) is never replayed.
  const [shown, setShown] = useState(text.length);
  const state = useRef({ shown: text.length, text, frame: 0, last: 0, active: streaming });
  // Read after mount (the server has no media queries) and again whenever text arrives.
  const reduced = useRef(false);
  const s = state.current;
  // A different answer (regenerate, reset): start again from what both share.
  if (!text.startsWith(s.text.slice(0, s.shown))) s.shown = 0;
  if (streaming) s.active = true;
  s.text = text;
  const smoothing = enabled && s.active && !reduced.current;
  if (!smoothing) s.shown = text.length;
  else if (s.shown > text.length) s.shown = text.length;

  useEffect(() => {
    const st = state.current;
    reduced.current = prefersReducedMotion();
    if (!smoothing || st.shown >= st.text.length || reduced.current) {
      if (st.shown !== st.text.length || shown !== st.text.length) {
        st.shown = st.text.length;
        setShown(st.text.length);
      }
      if (!streaming) st.active = false;
      return;
    }
    if (st.frame) return;
    const raf: (cb: (t: number) => void) => number =
      typeof requestAnimationFrame === 'function'
        ? requestAnimationFrame
        : (cb) => setTimeout(() => cb(Date.now()), 16) as unknown as number;
    st.last = 0;
    const step = (time: number) => {
      const now = state.current;
      const dt = now.last ? Math.min(100, time - now.last) : 16;
      now.last = time;
      const backlog = now.text.length - now.shown;
      if (backlog <= 0) {
        now.frame = 0;
        return;
      }
      const perSecond = Math.max(rate, (backlog / CATCH_UP_MS) * 1000);
      const next = safeCut(now.text, now.shown + Math.max(1, (perSecond * dt) / 1000));
      now.shown = Math.min(now.text.length, next);
      setShown(Math.floor(now.shown));
      now.frame = now.shown < now.text.length ? raf(step) : 0;
    };
    st.frame = raf(step);
    // The loop reads the latest text through the ref; it only needs starting.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [smoothing, text, streaming]);

  useEffect(
    () => () => {
      const frame = state.current.frame;
      if (!frame) return;
      if (typeof cancelAnimationFrame === 'function') cancelAnimationFrame(frame);
      else clearTimeout(frame);
      state.current.frame = 0;
    },
    [],
  );

  return smoothing ? Math.min(text.length, Math.floor(Math.max(shown, 0))) : text.length;
}

const SENTENCE_END = /[.!?…。！？][”’"')\]]*(?=\s)/g;

const CARET = <span className="mn-ai-streaming-text__caret" aria-hidden="true" />;

const spokenCache = new WeakMap<MarkdownBlock, string>();

/**
 * Renders a growing Markdown answer. Completed blocks are parsed once and
 * not re-rendered; only the last block updates as tokens arrive, with
 * half-finished syntax closed for display so nothing flashes. While
 * `streaming` it shows a caret and sets `aria-busy`, and a throttled polite
 * live region announces complete sentences (never single tokens), then
 * "Response complete".
 */
export const AiStreamingText = forwardRef<HTMLDivElement, AiStreamingTextProps>(
  function AiStreamingText(
    {
      text,
      streaming,
      announce = true,
      announceInterval = 1000,
      announceComplete = true,
      caret = true,
      smooth = false,
      smoothRate = 60,
      smoothFade = false,
      messages,
      markdownMessages,
      headingLevelOffset,
      allowImages,
      allowImageHosts,
      resolveImageUrl,
      externalLinksInNewTab,
      renderCode,
      renderMath,
      codeBlockProps,
      className,
      ...rest
    },
    ref,
  ) {
    const m = { ...AI_STREAMING_TEXT_MESSAGES, ...messages };

    // Incremental parse: every block before the last keeps its identity.
    const parseRef = useRef<MarkdownParseState | null>(null);
    const parsed = parseMarkdownIncremental(text, parseRef.current);
    parseRef.current = parsed;

    const blocks = useMemo(() => {
      const all = parsed.blocks;
      const last = all[all.length - 1];
      // A code block needs no completing: reuse it rather than parse it again every frame.
      if (!streaming || !last || last.type === 'code') return all;
      return [...all.slice(0, -1), ...parseMarkdownBlocks(completeStreamingMarkdown(last.raw))];
    }, [parsed, streaming]);

    // What is drawn may trail what has arrived (`smooth`); what is announced never does.
    const shownLength = useSmoothedLength(text, streaming, smooth, smoothRate);
    const trailing = shownLength < text.length;
    const drawing = streaming || trailing;
    const shownParseRef = useRef<MarkdownParseState | null>(null);
    const shownParsed = trailing
      ? parseMarkdownIncremental(text.slice(0, shownLength), shownParseRef.current)
      : null;
    shownParseRef.current = shownParsed;
    const shownBlocks = useMemo(() => {
      if (!shownParsed) return blocks;
      const all = shownParsed.blocks;
      const last = all[all.length - 1];
      if (!last || last.type === 'code') return all;
      return [...all.slice(0, -1), ...parseMarkdownBlocks(completeStreamingMarkdown(last.raw))];
    }, [shownParsed, blocks]);

    // Spoken text: completed blocks are cached per block object.
    const { codeBlock, table } = m;
    const speakOptions = useMemo(
      () => ({ code: () => codeBlock, table: () => table }),
      [codeBlock, table],
    );
    const spokenOf = (b: MarkdownBlock, cache: boolean) => {
      const hit = cache ? spokenCache.get(b) : undefined;
      if (hit !== undefined) return hit;
      const value = blockText(b, speakOptions).trim();
      if (cache) spokenCache.set(b, value);
      return value;
    };
    // Spoken text is only worked out when this component announces.
    const done = announce
      ? blocks
          .slice(0, streaming ? -1 : undefined)
          .map((b) => spokenOf(b, true))
          .filter(Boolean)
          .join('\n\n')
      : '';
    const tailBlock = announce && streaming ? blocks[blocks.length - 1] : undefined;
    const tail = tailBlock ? spokenOf(tailBlock, false) : '';
    const spoken = done && tail ? `${done}\n\n${tail}` : done || tail;

    const [live, setLive] = useState('');
    const latest = useRef({
      spoken,
      done: done.length,
      streaming,
      complete: m.complete,
      announceComplete,
    });
    latest.current = {
      spoken,
      done: done.length,
      streaming,
      complete: m.complete,
      announceComplete,
    };
    const status = useRef({
      announced: 0,
      prefix: '',
      last: Number.NEGATIVE_INFINITY,
      timer: undefined as ReturnType<typeof setTimeout> | undefined,
      wasStreaming: false,
      /** The text finished while the reply went on; "Response complete" is still owed. */
      owesComplete: false,
    });
    const interval = Math.max(1000, announceInterval);

    useEffect(() => {
      if (!announce) return;
      const s = status.current;
      if (streaming) {
        s.wasStreaming = true;
        s.owesComplete = false;
      }
      const flush = () => {
        const now = latest.current;
        // The reply finished after this text did: only "Response complete" is left to say.
        if (!now.streaming && !s.wasStreaming && s.owesComplete) {
          if (!now.announceComplete) return;
          s.owesComplete = false;
          setLive(now.complete);
          return;
        }
        // Text that was never streamed here (history) is not announced.
        if (!now.streaming && !s.wasStreaming) return;
        // A different answer (regenerate, reset): start over.
        if (!now.spoken.startsWith(s.prefix)) s.announced = 0;
        let boundary = now.spoken.length;
        if (now.streaming) {
          boundary = now.done;
          for (const match of now.spoken.slice(now.done).matchAll(SENTENCE_END)) {
            boundary = now.done + (match.index ?? 0) + match[0].length;
          }
        }
        const finished = !now.streaming && s.wasStreaming;
        const chunk = boundary > s.announced ? now.spoken.slice(s.announced, boundary).trim() : '';
        if (!chunk && !finished) return;
        const wait = s.last + interval - Date.now();
        if (wait > 0) {
          s.timer ??= setTimeout(() => {
            s.timer = undefined;
            flush();
          }, wait);
          return;
        }
        s.announced = Math.max(s.announced, boundary);
        s.prefix = now.spoken.slice(0, s.announced);
        s.last = Date.now();
        if (finished) {
          s.wasStreaming = false;
          s.owesComplete = !now.announceComplete;
        }
        const sayComplete = finished && now.announceComplete;
        setLive(sayComplete ? [chunk, now.complete].filter(Boolean).join('\n\n') : chunk);
      };
      flush();
    }, [announce, spoken, streaming, interval, announceComplete]);

    useEffect(
      () => () => {
        clearTimeout(status.current.timer);
      },
      [],
    );

    return (
      <div
        ref={ref}
        {...rest}
        className={cx('mn-ai-streaming-text', className)}
        data-streaming={streaming || undefined}
        data-revealing={trailing || undefined}
        data-fade={(smooth && smoothFade) || undefined}
      >
        <AiMarkdown
          className="mn-ai-streaming-text__content"
          blocks={shownBlocks}
          streaming={drawing}
          trailing={drawing && caret ? CARET : undefined}
          aria-busy={drawing || undefined}
          messages={markdownMessages}
          {...(headingLevelOffset !== undefined ? { headingLevelOffset } : {})}
          {...(allowImages !== undefined ? { allowImages } : {})}
          {...(allowImageHosts !== undefined ? { allowImageHosts } : {})}
          {...(resolveImageUrl !== undefined ? { resolveImageUrl } : {})}
          {...(externalLinksInNewTab !== undefined ? { externalLinksInNewTab } : {})}
          {...(renderCode ? { renderCode } : {})}
          {...(renderMath ? { renderMath } : {})}
          {...(codeBlockProps ? { codeBlockProps } : {})}
        />
        {announce ? (
          // Outside the busy subtree, so screen readers do not hold it back.
          <div className="mn-visually-hidden" role="status" aria-live="polite" aria-atomic="true">
            {live}
          </div>
        ) : null}
      </div>
    );
  },
);
