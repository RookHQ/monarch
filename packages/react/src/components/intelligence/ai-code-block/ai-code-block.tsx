'use client';

import {
  forwardRef,
  memo,
  useMemo,
  useRef,
  useState,
  type HTMLAttributes,
  type ReactNode,
} from 'react';
import { cx } from '../../../internal/cx.js';
import { diffSequences } from '../../../internal/diff.js';
import { Button } from '../../actions/button/index.js';
import { CopyButton } from '../../actions/copy-button/index.js';
import { SegmentedControl } from '../../forms/segmented-control/index.js';
import {
  resolveCodeLanguage,
  tokenizeCode,
  tokenizeCodeIncremental,
  tokensToLines,
  type CodeToken,
  type CodeTokenizeState,
} from './ai-code-block.tokenize.js';

export {
  tokenizeCode,
  tokenizeCodeIncremental,
  resolveCodeLanguage,
  type CodeToken,
  type CodeTokenType,
  type CodeTokenizeState,
} from './ai-code-block.tokenize.js';

/** Every user-visible string in AiCodeBlock. */
export interface AiCodeBlockMessages {
  /** Copy button label. Default "Copy". */
  copy: string;
  /** Copy button label after copying. Default "Copied". */
  copied: string;
  /** Copy button label after a failed copy. Default "Couldn't copy". */
  copyError: string;
  /** Wrap toggle label (a pressed/not pressed button). Default "Wrap lines". */
  wrap: string;
  /** Apply action label. Default "Apply". */
  apply: string;
  /** Insert action label. Default "Insert". */
  insert: string;
  /** Accessible name of the Code / Changes switch. Default "View". */
  view: string;
  /** Shows the code as it is now. Default "Code". */
  viewCode: string;
  /** Shows what changed since `previousCode`. Default "Changes". */
  viewChanges: string;
  /** Spoken before an added diff line. Default "Added". */
  added: string;
  /** Spoken before a removed diff line. Default "Removed". */
  removed: string;
  /**
   * Names the code: the scroll region's label and the hidden target of the
   * copy, apply and insert buttons. Default: the filename, else
   * "TypeScript code" (from the language), else "Code".
   */
  label: (info: { filename?: string | undefined; language?: string | undefined }) => string;
}

const LANGUAGE_NAMES: Record<string, string> = {
  js: 'JavaScript',
  javascript: 'JavaScript',
  mjs: 'JavaScript',
  cjs: 'JavaScript',
  jsx: 'JSX',
  ts: 'TypeScript',
  typescript: 'TypeScript',
  tsx: 'TSX',
  json: 'JSON',
  jsonc: 'JSON',
  py: 'Python',
  python: 'Python',
  sh: 'Shell',
  bash: 'Bash',
  zsh: 'Shell',
  shell: 'Shell',
  console: 'Shell',
  css: 'CSS',
  scss: 'SCSS',
  html: 'HTML',
  xml: 'XML',
  svg: 'SVG',
  sql: 'SQL',
  go: 'Go',
  golang: 'Go',
  rust: 'Rust',
  rs: 'Rust',
  diff: 'Diff',
  yaml: 'YAML',
  yml: 'YAML',
  md: 'Markdown',
  markdown: 'Markdown',
};

/** A display name for a language id ("ts" → "TypeScript"); unknown ids are returned as given. */
export function codeLanguageName(language: string | undefined): string | undefined {
  const id = (language ?? '').trim();
  if (!id) return undefined;
  return LANGUAGE_NAMES[id.toLowerCase()] ?? id;
}

export const AI_CODE_BLOCK_MESSAGES: AiCodeBlockMessages = {
  copy: 'Copy',
  copied: 'Copied',
  copyError: "Couldn't copy",
  wrap: 'Wrap lines',
  apply: 'Apply',
  insert: 'Insert',
  view: 'View',
  viewCode: 'Code',
  viewChanges: 'Changes',
  added: 'Added',
  removed: 'Removed',
  label: ({ filename, language }) => {
    if (filename) return filename;
    const name = codeLanguageName(language);
    return name ? `${name} code` : 'Code';
  },
};

/** The two sides of a block with `previousCode`. */
export type AiCodeBlockView = 'code' | 'changes';

export interface AiCodeBlockProps extends Omit<HTMLAttributes<HTMLDivElement>, 'children'> {
  /** The code to show, exactly as it should be copied. */
  code: string;
  /**
   * Language id ("ts", "python", "bash", "diff"…). Picks the highlighter and
   * the header label. Unknown languages render as plain text.
   */
  language?: string | undefined;
  /** Shown in the header instead of the language, and used to name the block. */
  filename?: string | undefined;
  /** Show line numbers in a gutter. They are hidden from screen readers and from selection. Default false. */
  lineNumbers?: boolean;
  /**
   * Render as a diff: `+` and `-` lines get the diff colours and a visible
   * `+` / `−` marker, `@@` lines are hunk headers. Default: true when
   * `language` is "diff" or "patch".
   */
  diff?: boolean;
  /**
   * The code before this edit. The header then offers Code and Changes: the
   * same block shows the new code, or a line by line comparison with how many
   * lines were added and removed. Copy, Apply and Insert always use `code`.
   */
  previousCode?: string | undefined;
  /** The view in front (with `previousCode`), when you control it. */
  view?: AiCodeBlockView | undefined;
  /** The first view when uncontrolled. Default `code`. */
  defaultView?: AiCodeBlockView | undefined;
  /** Called when the person switches view. */
  onViewChange?: ((view: AiCodeBlockView) => void) | undefined;
  /** Turn syntax colouring off. Default true. */
  highlight?: boolean;
  /** Wrap long lines (controlled). Without it the block scrolls sideways. */
  wrap?: boolean;
  /** Initial wrap state when uncontrolled. Default false. */
  defaultWrap?: boolean;
  /** Called when the wrap toggle is pressed. */
  onWrapChange?: (wrap: boolean) => void;
  /** Show the wrap toggle. Default true. */
  showWrapToggle?: boolean;
  /** Show the copy button. Default true. */
  copyable?: boolean;
  /** Shows an "Apply" action that receives the code (for example, apply an edit to a file). */
  onApply?: (code: string) => void;
  /** Shows an "Insert" action that receives the code (for example, insert at the cursor). */
  onInsert?: (code: string) => void;
  /**
   * The code is still arriving (a streaming answer): Apply and Insert are
   * disabled until it is complete. Copy stays available.
   */
  incomplete?: boolean;
  /** Extra controls placed in the header before the built-in actions. */
  actions?: ReactNode;
  /** Replaces any of the English strings. */
  messages?: Partial<AiCodeBlockMessages> | undefined;
}

type DiffKind = 'add' | 'remove' | 'hunk' | 'meta' | 'context' | 'gap';

function diffKinds(lines: readonly string[]): DiffKind[] {
  let inHunk = false;
  return lines.map((line) => {
    if (line.startsWith('@@')) {
      inHunk = true;
      return 'hunk';
    }
    if (
      !inHunk &&
      /^(diff |index |\+\+\+ |--- |new file|deleted file|similarity|rename )/.test(line)
    )
      return 'meta';
    if (line.startsWith('+')) return 'add';
    if (line.startsWith('-')) return 'remove';
    return 'context';
  });
}

interface CodeLineData {
  /** Line number in the new code, for a comparison. `null` for a removed line. */
  number?: number | null;
  kind: DiffKind | undefined;
  tokens: CodeToken[];
}

/** Lines around a change that stay in view; longer unchanged runs fold into one row. */
const CONTEXT = 3;

/** `code` against `previous`, line by line, coloured like code; long unchanged runs are cut. */
function compareLines(
  previous: string,
  code: string,
  colour: (source: string) => CodeToken[][],
): { lines: CodeLineData[]; added: number; removed: number } {
  const trim = (s: string) => (s.endsWith('\n') ? s.slice(0, -1) : s);
  const before = trim(previous);
  const after = trim(code);
  const oldTokens = colour(before);
  const newTokens = colour(after);
  let o = 0;
  let n = 0;
  let added = 0;
  let removed = 0;
  const all = diffSequences(before.split('\n'), after.split('\n'), 4_000_000).map(
    (op): CodeLineData => {
      if (op.type === 'delete') {
        removed += 1;
        return { kind: 'remove', number: null, tokens: oldTokens[o++] ?? [] };
      }
      if (op.type === 'insert') added += 1;
      else o += 1;
      n += 1;
      return {
        kind: op.type === 'insert' ? 'add' : 'context',
        number: n,
        tokens: newTokens[n - 1] ?? [],
      };
    },
  );
  const near = new Set<number>();
  all.forEach((line, i) => {
    if (line.kind === 'context') return;
    for (let k = i - CONTEXT; k <= i + CONTEXT; k++) near.add(k);
  });
  const lines: CodeLineData[] = [];
  all.forEach((line, i) => {
    if (near.has(i)) lines.push(line);
    else if (lines[lines.length - 1]?.kind !== 'gap')
      lines.push({ kind: 'gap', number: null, tokens: [{ type: 'plain', text: '⋯' }] });
  });
  return { lines, added, removed };
}

const sameTokens = (a: readonly CodeToken[], b: readonly CodeToken[]) =>
  a.length === b.length && a.every((t, i) => t.type === b[i]?.type && t.text === b[i]?.text);

/**
 * Keeps the previous object for every line whose tokens did not change, so a
 * streaming block re-renders only the lines that grew.
 */
function reuseLines(next: CodeLineData[], prev: readonly CodeLineData[]): CodeLineData[] {
  return next.map((line, i) => {
    const old = prev[i];
    return old && old.kind === line.kind && sameTokens(old.tokens, line.tokens) ? old : line;
  });
}

function renderTokens(tokens: readonly CodeToken[]): ReactNode {
  return tokens.map((t, i) =>
    t.type === 'plain' ? (
      t.text
    ) : (
      <span key={i} className="mn-ai-code-block__token" data-token={t.type}>
        {t.text}
      </span>
    ),
  );
}

function WrapGlyph() {
  return (
    <svg
      width="16"
      height="16"
      viewBox="0 0 16 16"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.75}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden
      focusable={false}
    >
      <path d="M2.5 4h11M2.5 8h8.75a2 2 0 0 1 0 4H8.5M10 10.5L8.5 12l1.5 1.5M2.5 12h3" />
    </svg>
  );
}

const CodeLine = memo(function CodeLine({
  line,
  number,
  diff,
  added,
  removed,
}: {
  line: CodeLineData;
  number: number | null | undefined;
  diff: boolean;
  added: string;
  removed: string;
}) {
  return (
    <span className="mn-ai-code-block__line" data-diff={line.kind}>
      {number !== undefined ? (
        <span className="mn-ai-code-block__number" aria-hidden="true">
          {number}
        </span>
      ) : null}
      {diff ? (
        <span className="mn-ai-code-block__marker" aria-hidden="true">
          {line.kind === 'add' ? '+' : line.kind === 'remove' ? '−' : ' '}
        </span>
      ) : null}
      <span className="mn-ai-code-block__content">
        {line.kind === 'add' || line.kind === 'remove' ? (
          <span className="mn-visually-hidden">{line.kind === 'add' ? added : removed}: </span>
        ) : null}
        {line.tokens.length ? renderTokens(line.tokens) : ' '}
      </span>
    </span>
  );
});

/**
 * Shows a code sample with a filename or language header, copy, a wrap
 * toggle, optional line numbers, light syntax colouring and a diff mode.
 * Optional Apply and Insert actions hand the code back to the product. The
 * code scrolls sideways inside its own focusable, labelled region, so the
 * page never scrolls horizontally. Works anywhere, not only in AI answers.
 */
export const AiCodeBlock = forwardRef<HTMLDivElement, AiCodeBlockProps>(function AiCodeBlock(
  {
    code,
    language,
    filename,
    lineNumbers = false,
    diff,
    previousCode,
    view: viewProp,
    defaultView = 'code',
    onViewChange,
    highlight = true,
    wrap: wrapProp,
    defaultWrap = false,
    onWrapChange,
    showWrapToggle = true,
    copyable = true,
    onApply,
    onInsert,
    incomplete = false,
    actions,
    messages,
    className,
    ...rest
  },
  ref,
) {
  const m = { ...AI_CODE_BLOCK_MESSAGES, ...messages };
  const [wrapState, setWrapState] = useState(defaultWrap);
  const wrap = wrapProp ?? wrapState;
  const isDiff = diff ?? /^(diff|patch)$/i.test(language ?? '');
  const [viewState, setViewState] = useState<AiCodeBlockView>(defaultView);
  const comparable = previousCode !== undefined && !isDiff;
  const comparing = comparable && (viewProp ?? viewState) === 'changes';
  const label = m.label({ filename, language });
  const title = filename ?? codeLanguageName(language);

  // Streaming code grows at the end: only the new lines are tokenized again,
  // and unchanged lines keep their objects (and so skip re-rendering).
  const tokenState = useRef<CodeTokenizeState | null>(null);
  const previousLines = useRef<readonly CodeLineData[]>([]);
  const lines = useMemo((): CodeLineData[] => {
    const source = code.endsWith('\n') ? code.slice(0, -1) : code;
    if (isDiff) {
      const raw = source.split('\n');
      const kinds = diffKinds(raw);
      return raw.map((text, i) => {
        const kind = kinds[i] as DiffKind;
        const body =
          kind === 'add' || kind === 'remove' || (kind === 'context' && text.startsWith(' '))
            ? text.slice(1)
            : text;
        return { kind, tokens: body ? [{ type: 'plain', text: body } as CodeToken] : [] };
      });
    }
    let tokens: CodeToken[];
    if (highlight && resolveCodeLanguage(language)) {
      tokenState.current = tokenizeCodeIncremental(source, language, tokenState.current);
      tokens = tokenState.current.tokens;
    } else tokens = [{ type: 'plain' as const, text: source }];
    const next = reuseLines(
      tokensToLines(tokens).map((t) => ({ kind: undefined, tokens: t })),
      previousLines.current,
    );
    previousLines.current = next;
    return next;
  }, [code, language, highlight, isDiff]);

  const comparison = useMemo(() => {
    if (!comparable) return null;
    const known = highlight && resolveCodeLanguage(language);
    return compareLines(previousCode, code, (source) =>
      tokensToLines(
        known ? tokenizeCode(source, language) : [{ type: 'plain' as const, text: source }],
      ),
    );
  }, [comparable, previousCode, code, language, highlight]);
  const shown = comparing && comparison ? comparison.lines : lines;

  const toggleWrap = () => {
    const next = !wrap;
    if (wrapProp === undefined) setWrapState(next);
    onWrapChange?.(next);
  };

  return (
    <div
      ref={ref}
      {...rest}
      className={cx('mn-ai-code-block', className)}
      data-wrap={wrap || undefined}
      data-diff={isDiff || comparing || undefined}
      data-view={comparable ? (comparing ? 'changes' : 'code') : undefined}
      data-line-numbers={lineNumbers || undefined}
      data-incomplete={incomplete || undefined}
    >
      <div className="mn-ai-code-block__header">
        <span className="mn-ai-code-block__title" title={title}>
          {title}
        </span>
        {comparable && comparison ? (
          <span className="mn-ai-code-block__counts" dir="ltr">
            <span className="mn-ai-code-block__added">
              <span className="mn-visually-hidden">{m.added} </span>+{comparison.added}
            </span>
            <span className="mn-ai-code-block__removed">
              <span className="mn-visually-hidden">{m.removed} </span>−{comparison.removed}
            </span>
          </span>
        ) : null}
        <div className="mn-ai-code-block__actions">
          {comparable ? (
            <SegmentedControl<AiCodeBlockView>
              size="sm"
              aria-label={m.view}
              className="mn-ai-code-block__view"
              value={comparing ? 'changes' : 'code'}
              onValueChange={(next) => {
                if (viewProp === undefined) setViewState(next);
                onViewChange?.(next);
              }}
              options={[
                { value: 'code', label: m.viewCode },
                { value: 'changes', label: m.viewChanges },
              ]}
            />
          ) : null}
          {actions}
          {showWrapToggle ? (
            <Button
              size="sm"
              variant="ghost"
              title={m.wrap}
              aria-pressed={wrap}
              onClick={toggleWrap}
              className="mn-ai-code-block__wrap"
            >
              <WrapGlyph />
              <span className="mn-visually-hidden">{m.wrap}</span>
            </Button>
          ) : null}
          {copyable ? (
            <CopyButton
              value={code}
              size="sm"
              variant="ghost"
              label={m.copy}
              copiedLabel={m.copied}
              errorLabel={m.copyError}
              target={label}
            />
          ) : null}
          {onInsert ? (
            <Button
              size="sm"
              variant="secondary"
              disabled={incomplete}
              onClick={() => onInsert(code)}
            >
              {m.insert}
              <span className="mn-visually-hidden"> {label}</span>
            </Button>
          ) : null}
          {onApply ? (
            <Button size="sm" variant="primary" disabled={incomplete} onClick={() => onApply(code)}>
              {m.apply}
              <span className="mn-visually-hidden"> {label}</span>
            </Button>
          ) : null}
        </div>
      </div>
      {/* The region is focusable so keyboard users can scroll long lines. */}
      {/* eslint-disable-next-line jsx-a11y/no-noninteractive-tabindex */}
      <div className="mn-ai-code-block__scroll" role="region" aria-label={label} tabIndex={0}>
        <pre className="mn-ai-code-block__pre" dir="ltr">
          <code className="mn-ai-code-block__code" data-language={language || undefined}>
            {shown.map((line, i) => (
              <CodeLine
                key={i}
                line={line}
                number={comparing ? (line.number ?? null) : lineNumbers ? i + 1 : undefined}
                diff={isDiff || comparing}
                added={m.added}
                removed={m.removed}
              />
            ))}
          </code>
        </pre>
      </div>
    </div>
  );
});
