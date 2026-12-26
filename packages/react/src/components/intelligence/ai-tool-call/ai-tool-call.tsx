'use client';

import {
  forwardRef,
  useEffect,
  useId,
  useMemo,
  useRef,
  useState,
  type HTMLAttributes,
  type ReactNode,
  type SyntheticEvent,
} from 'react';
import { cx } from '../../../internal/cx.js';
import {
  CheckGlyph,
  ChevronRightGlyph,
  ClockGlyph,
  CloseGlyph,
  DashGlyph,
  ErrorGlyph,
  PencilGlyph,
  WarningGlyph,
  WrenchGlyph,
} from '../../../internal/icons.js';
import { Button } from '../../actions/button/index.js';
import { Spinner } from '../../feedback/spinner/index.js';
import { AiCodeBlock } from '../ai-code-block/index.js';
import type {
  AiToolApprovalOutcome,
  AiToolCallPart,
  AiToolCallState,
} from '../ai-conversation/index.js';

/**
 * Turns a tool name as the model called it into words: `search_documents`,
 * `searchDocuments` and `search-documents` all become "Search documents".
 */
export function humanizeToolName(name: string): string {
  const words = name
    .replace(/([a-z0-9])([A-Z])/g, '$1 $2')
    .replace(/[_\-.:/]+/g, ' ')
    .trim()
    .toLowerCase();
  return words ? words.charAt(0).toUpperCase() + words.slice(1) : name;
}

/**
 * The display name of a tool: its entry in `toolLabels`, else the humanized
 * name ("Search documents").
 */
export function toolLabel(name: string, toolLabels?: Readonly<Record<string, string>>): string {
  return toolLabels?.[name] ?? humanizeToolName(name);
}

/**
 * Pretty-prints a tool's input or output for display. Objects and arrays are
 * JSON with two-space indentation; a string that holds JSON is re-indented;
 * any other string is returned as is. `json` says whether the result is JSON.
 */
export function formatToolValue(value: unknown): { text: string; json: boolean } {
  if (value === undefined) return { text: '', json: false };
  if (typeof value === 'string') {
    const trimmed = value.trim();
    if (/^[[{]/.test(trimmed)) {
      try {
        return { text: JSON.stringify(JSON.parse(trimmed), null, 2), json: true };
      } catch {
        // Not JSON: show the text.
      }
    }
    return { text: value, json: false };
  }
  try {
    const text = JSON.stringify(value, null, 2);
    if (text !== undefined) return { text, json: true };
  } catch {
    // Circular or a BigInt: fall back to String().
  }
  return { text: String(value), json: false };
}

/**
 * Cuts display text to `max` characters at a line end where one is near.
 * `truncated` says whether anything was cut.
 */
export function truncateToolText(text: string, max: number): { text: string; truncated: boolean } {
  if (max <= 0 || text.length <= max) return { text, truncated: false };
  const cut = text.lastIndexOf('\n', max);
  return { text: text.slice(0, cut > max * 0.8 ? cut : max), truncated: true };
}

/** Milliseconds between `startedAt` and `endedAt`, or `null` while either is missing or invalid. */
export function toolCallDuration(
  part: Pick<AiToolCallPart, 'startedAt' | 'endedAt'>,
): number | null {
  if (!part.startedAt || !part.endedAt) return null;
  const ms = Date.parse(part.endedAt) - Date.parse(part.startedAt);
  return Number.isFinite(ms) && ms >= 0 ? ms : null;
}

/** How AiToolCall is drawn: a collapsible card, or a one-line chip. */
export type AiToolCallVariant = 'card' | 'chip';

/** What a tool call did to a file. */
export type AiToolFileAction = 'created' | 'edited' | 'deleted' | 'renamed';

/** A file a tool call changed, for the file-edit chip. */
export interface AiToolFileEdit {
  /** The file's path or name. The chip shows the last segment and keeps the whole path as its title. */
  path: string;
  /** Default `edited`. */
  action?: AiToolFileAction | undefined;
  /** Lines added, shown as `+12`. */
  additions?: number | undefined;
  /** Lines removed, shown as `−3`. */
  deletions?: number | undefined;
}

/** The last segment of a path: `docs/plan.md` → `plan.md`. */
export function fileBaseName(path: string): string {
  const trimmed = path.replace(/[\\/]+$/, '');
  const at = Math.max(trimmed.lastIndexOf('/'), trimmed.lastIndexOf('\\'));
  return at >= 0 ? trimmed.slice(at + 1) : trimmed;
}

/** Every user-visible string in AiToolCall. */
export interface AiToolCallMessages {
  /** The state badge text per state. */
  states: Record<AiToolCallState, string>;
  /**
   * How long the call took. Default "0.4s" under a second, "12s" under a
   * minute, then "2m 05s".
   */
  duration: (ms: number) => string;
  /** Heading above the arguments. Default "Input". */
  input: string;
  /** Heading above the result. Default "Output". */
  output: string;
  /** Heading of the error text. Default "Error". */
  error: string;
  /** Names the tool in the details. Default "Tool". */
  tool: string;
  /** Shown in the details when the call has no input and no output yet. Default "No details yet." */
  empty: string;
  /** Announced politely when the state changes, e.g. "Search documents: Done". */
  stateChanged: (label: string, state: string) => string;
  /** Shows the rest of a long input or output. Default "Show all". */
  showMore: string;
  /** Tells how much is hidden, e.g. "Showing 4,000 of 52,113 characters". */
  truncated: (shown: number, total: number) => string;
  /** The state text of a call whose approval ended without a decision (`part.approvalOutcome`). */
  approvalOutcomes: Record<AiToolApprovalOutcome, string>;
  /** The verb before a file name on a file-edit chip: "Edited plan.md". */
  fileActions: Record<AiToolFileAction, string>;
  /** Read to screen readers for `+12`. Default "12 lines added". */
  linesAdded: (count: number) => string;
  /** Read to screen readers for `−3`. Default "3 lines removed". */
  linesRemoved: (count: number) => string;
}

export const AI_TOOL_CALL_MESSAGES: AiToolCallMessages = {
  states: {
    'pending-approval': 'Waiting for approval',
    'awaiting-result': 'Waiting for result',
    running: 'Running',
    succeeded: 'Done',
    failed: 'Failed',
    denied: 'Denied',
    cancelled: 'Cancelled',
  },
  duration: (ms) => {
    if (ms < 1000) return `${(Math.max(ms, 100) / 1000).toFixed(1)}s`;
    const s = Math.round(ms / 1000);
    if (s < 60) return `${s}s`;
    return `${Math.floor(s / 60)}m ${String(s % 60).padStart(2, '0')}s`;
  },
  input: 'Input',
  output: 'Output',
  error: 'Error',
  tool: 'Tool',
  empty: 'No details yet.',
  stateChanged: (label, state) => `${label}: ${state}`,
  showMore: 'Show all',
  truncated: (shown, total) =>
    `Showing ${shown.toLocaleString()} of ${total.toLocaleString()} characters`,
  approvalOutcomes: {
    expired: 'Approval expired',
    'timed-out': 'Approval timed out',
    failed: 'Approval failed',
  },
  fileActions: {
    created: 'Created',
    edited: 'Edited',
    deleted: 'Deleted',
    renamed: 'Renamed',
  },
  linesAdded: (n) => (n === 1 ? '1 line added' : `${n.toLocaleString()} lines added`),
  linesRemoved: (n) => (n === 1 ? '1 line removed' : `${n.toLocaleString()} lines removed`),
};

const STATE_ICON: Record<AiToolCallState, ReactNode> = {
  'pending-approval': <WarningGlyph />,
  'awaiting-result': <ClockGlyph />,
  running: <Spinner size="sm" />,
  succeeded: <CheckGlyph />,
  failed: <ErrorGlyph />,
  denied: <CloseGlyph />,
  cancelled: <DashGlyph />,
};

export interface AiToolCallProps extends Omit<HTMLAttributes<HTMLDivElement>, 'children' | 'part'> {
  /** The tool call to show, straight from the message model. */
  part: AiToolCallPart;
  /**
   * The humanized one-line summary, e.g. “Searched documents for “Q3 plan””.
   * Wins over `describeTool`.
   */
  summary?: ReactNode;
  /**
   * Builds the summary from the call, e.g. from its input. Return `undefined`
   * to fall back to the tool's label.
   */
  describeTool?: ((part: AiToolCallPart) => ReactNode | undefined) | undefined;
  /** Replaces the default wrench icon before the summary. Decorative. */
  icon?: ReactNode;
  /**
   * `card` (default) is the collapsible card with input and output. `chip` is
   * one line for dense places: icon, summary, state and duration, with no
   * details to open.
   */
  variant?: AiToolCallVariant | undefined;
  /**
   * Marks the call as a file edit: the summary becomes "Edited plan.md" with
   * the lines added and removed, under a pencil icon. Pass the edit, or a
   * function that reads it from the call (return `undefined` for other tools).
   */
  fileEdit?: AiToolFileEdit | ((part: AiToolCallPart) => AiToolFileEdit | undefined) | undefined;
  /**
   * Display names per tool name, e.g. `{ search_documents: 'Search documents' }`.
   * Unlisted tools get a humanized name.
   */
  toolLabels?: Readonly<Record<string, string>> | undefined;
  /** Opens the input/output details on first render. Default false. */
  defaultOpen?: boolean;
  /** Announces state changes ("Search documents: Done") in a polite live region. Default true. */
  announce?: boolean;
  /**
   * Longest input or output shown before "Show all", in characters. Large
   * results stay fast to render. Default 4000; `0` shows everything.
   */
  maxValueLength?: number;
  /** Replaces any of the English strings. */
  messages?: Partial<Omit<AiToolCallMessages, 'states' | 'approvalOutcomes' | 'fileActions'>> & {
    states?: Partial<Record<AiToolCallState, string>>;
    approvalOutcomes?: Partial<Record<AiToolApprovalOutcome, string>>;
    fileActions?: Partial<Record<AiToolFileAction, string>>;
  };
}

function ValueBlock({
  label,
  value,
  max,
  messages,
}: {
  label: string;
  value: unknown;
  max: number;
  messages: Pick<AiToolCallMessages, 'showMore' | 'truncated'>;
}) {
  // Formatting a large result is costly: only when the value changes.
  const formatted = useMemo(() => formatToolValue(value), [value]);
  const [all, setAll] = useState(false);
  const shown = useMemo(
    () =>
      all ? { text: formatted.text, truncated: false } : truncateToolText(formatted.text, max),
    [all, formatted.text, max],
  );
  return (
    <div className="mn-ai-tool-call__section" data-truncated={shown.truncated || undefined}>
      <p className="mn-ai-tool-call__section-label">{label}</p>
      <AiCodeBlock
        className="mn-ai-tool-call__code"
        code={shown.text}
        language={formatted.json ? 'json' : undefined}
        filename={label}
        defaultWrap
        showWrapToggle={false}
      />
      {shown.truncated ? (
        <p className="mn-ai-tool-call__truncated">
          <span>{messages.truncated(shown.text.length, formatted.text.length)}</span>
          <Button size="sm" variant="ghost" onClick={() => setAll(true)}>
            {messages.showMore}
          </Button>
        </p>
      ) : null}
    </div>
  );
}

const isEmptyObject = (v: unknown) =>
  !!v && typeof v === 'object' && !Array.isArray(v) && Object.keys(v).length === 0;

/**
 * One tool call of an assistant turn as a collapsible card: a humanized
 * summary, the state as an icon and text (waiting for approval, running,
 * done, failed, denied, cancelled), how long it took, and, on expand, the
 * pretty-printed input and output. A failed call shows its error without
 * expanding. Plugs into `AiMessageView`'s `renderPart`.
 */
export const AiToolCall = forwardRef<HTMLDivElement, AiToolCallProps>(function AiToolCall(
  {
    part,
    summary,
    describeTool,
    icon,
    variant = 'card',
    fileEdit: fileEditProp,
    toolLabels,
    defaultOpen = false,
    announce = true,
    maxValueLength = 4000,
    messages: messagesProp,
    className,
    ...rest
  },
  ref,
) {
  const messages: AiToolCallMessages = {
    ...AI_TOOL_CALL_MESSAGES,
    ...messagesProp,
    states: { ...AI_TOOL_CALL_MESSAGES.states, ...messagesProp?.states },
    approvalOutcomes: {
      ...AI_TOOL_CALL_MESSAGES.approvalOutcomes,
      ...messagesProp?.approvalOutcomes,
    },
    fileActions: { ...AI_TOOL_CALL_MESSAGES.fileActions, ...messagesProp?.fileActions },
  };
  const edit = typeof fileEditProp === 'function' ? fileEditProp(part) : fileEditProp;
  const [open, setOpen] = useState(defaultOpen);
  const label = toolLabel(part.name, toolLabels);
  const editTitle = edit ? (
    <span title={edit.path}>
      {messages.fileActions[edit.action ?? 'edited']}{' '}
      <bdi className="mn-ai-tool-call__file">{fileBaseName(edit.path)}</bdi>
    </span>
  ) : undefined;
  const title = summary ?? describeTool?.(part) ?? editTitle ?? label;
  const lines =
    edit && (edit.additions !== undefined || edit.deletions !== undefined) ? (
      <span className="mn-ai-tool-call__lines">
        {edit.additions !== undefined ? (
          <span className="mn-ai-tool-call__added">
            <span aria-hidden>+{edit.additions.toLocaleString()}</span>
            <span className="mn-visually-hidden">{messages.linesAdded(edit.additions)}</span>
          </span>
        ) : null}
        {edit.deletions !== undefined ? (
          <span className="mn-ai-tool-call__removed">
            <span aria-hidden>−{edit.deletions.toLocaleString()}</span>
            <span className="mn-visually-hidden">{messages.linesRemoved(edit.deletions)}</span>
          </span>
        ) : null}
      </span>
    ) : null;
  const leadingIcon = icon ?? (edit ? <PencilGlyph /> : <WrenchGlyph />);
  const stateIcon =
    part.approvalOutcome && part.state !== 'pending-approval' ? (
      <ClockGlyph />
    ) : (
      STATE_ICON[part.state]
    );
  const ms = toolCallDuration(part);
  // An approval nobody decided says so, instead of a bare "Cancelled".
  const stateText =
    part.approvalOutcome && part.state !== 'pending-approval'
      ? messages.approvalOutcomes[part.approvalOutcome]
      : messages.states[part.state];
  // While arguments stream, their raw text stands in for the parsed input.
  const streamingInput =
    part.inputText && (part.input === undefined || isEmptyObject(part.input))
      ? part.inputText
      : undefined;
  const inputValue = streamingInput ?? part.input;
  const hasInput = inputValue !== undefined && inputValue !== null;
  const hasOutput = part.output !== undefined;

  // Announce state changes after mount, never the initial state.
  const previous = useRef(part.state);
  const [announcement, setAnnouncement] = useState('');
  useEffect(() => {
    if (previous.current === part.state) return;
    previous.current = part.state;
    if (announce) setAnnouncement(messages.stateChanged(label, stateText));
    // eslint-disable-next-line react-hooks/exhaustive-deps -- only a state change announces.
  }, [part.state]);

  const status = announce ? (
    <span role="status" className="mn-visually-hidden">
      {announcement}
    </span>
  ) : null;

  if (variant === 'chip') {
    // A finished call shows its state as an icon; anything else also says it in words.
    const quiet = part.state === 'succeeded' && !part.approvalOutcome;
    return (
      <div
        ref={ref}
        {...rest}
        className={cx('mn-ai-tool-call', className)}
        data-variant="chip"
        data-state={part.state}
        data-approval-outcome={part.approvalOutcome}
        data-file-edit={edit ? '' : undefined}
      >
        <span className="mn-ai-tool-call__icon" aria-hidden>
          {leadingIcon}
        </span>
        <span className="mn-ai-tool-call__title" dir="auto">
          {title}
        </span>
        {lines}
        <span className="mn-ai-tool-call__chip-state" data-state={part.state}>
          <span className="mn-ai-tool-call__state-icon" aria-hidden>
            {stateIcon}
          </span>
          <span className={quiet ? 'mn-visually-hidden' : undefined}>{stateText}</span>
        </span>
        {ms !== null ? (
          <span className="mn-ai-tool-call__duration">{messages.duration(ms)}</span>
        ) : null}
        {status}
      </div>
    );
  }

  return (
    <div
      ref={ref}
      {...rest}
      className={cx('mn-ai-tool-call', className)}
      data-variant="card"
      data-state={part.state}
      data-approval-outcome={part.approvalOutcome}
      data-file-edit={edit ? '' : undefined}
      data-open={open || undefined}
    >
      <details
        className="mn-ai-tool-call__details"
        open={open}
        onToggle={(e: SyntheticEvent<HTMLDetailsElement>) => setOpen(e.currentTarget.open)}
      >
        <summary className="mn-ai-tool-call__summary">
          <ChevronRightGlyph className="mn-ai-tool-call__chevron" />
          <span className="mn-ai-tool-call__icon" aria-hidden>
            {leadingIcon}
          </span>
          <span className="mn-ai-tool-call__title" dir="auto">
            {title}
          </span>
          {lines}
          <span className="mn-ai-tool-call__meta">
            <span className="mn-ai-tool-call__state" data-state={part.state}>
              <span className="mn-ai-tool-call__state-icon" aria-hidden>
                {stateIcon}
              </span>
              {stateText}
            </span>
            {ms !== null ? (
              <span className="mn-ai-tool-call__duration">{messages.duration(ms)}</span>
            ) : null}
          </span>
        </summary>
        <div className="mn-ai-tool-call__body">
          <p className="mn-ai-tool-call__tool">
            {messages.tool}: <code className="mn-ai-tool-call__name">{part.name}</code>
          </p>
          {open && hasInput ? (
            <ValueBlock
              label={messages.input}
              value={inputValue}
              max={maxValueLength}
              messages={messages}
            />
          ) : null}
          {open && hasOutput ? (
            <ValueBlock
              label={messages.output}
              value={part.output}
              max={maxValueLength}
              messages={messages}
            />
          ) : null}
          {!hasInput && !hasOutput ? (
            <p className="mn-ai-tool-call__empty">{messages.empty}</p>
          ) : null}
        </div>
      </details>
      {part.state === 'failed' && part.error ? (
        <p className="mn-ai-tool-call__error" dir="auto">
          <span className="mn-visually-hidden">{messages.error}: </span>
          {part.error}
        </p>
      ) : null}
      {status}
    </div>
  );
});

export interface AiFileEditChipProps
  extends
    Omit<AiToolCallProps, 'part' | 'fileEdit' | 'variant' | 'summary' | 'describeTool'>,
    AiToolFileEdit {
  /** How the edit is going. Default `succeeded`. */
  state?: AiToolCallState | undefined;
}

/**
 * A one-line chip for a file the assistant changed: "Edited plan.md +12 −3".
 * For an edit that is a tool call, use `AiToolCall` with `variant="chip"` and
 * `fileEdit` instead, so its state follows the call.
 */
export const AiFileEditChip = forwardRef<HTMLDivElement, AiFileEditChipProps>(
  function AiFileEditChip(
    { path, action, additions, deletions, state = 'succeeded', announce = false, ...rest },
    ref,
  ) {
    const id = useId();
    return (
      <AiToolCall
        ref={ref}
        announce={announce}
        {...rest}
        variant="chip"
        part={{ type: 'tool-call', id, name: 'edit_file', input: undefined, state }}
        fileEdit={{ path, action, additions, deletions }}
      />
    );
  },
);
