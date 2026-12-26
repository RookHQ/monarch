'use client';

import {
  forwardRef,
  useEffect,
  useRef,
  useState,
  type HTMLAttributes,
  type ReactNode,
  type SyntheticEvent,
} from 'react';
import { cx } from '../../../internal/cx.js';
import {
  BotGlyph,
  CheckGlyph,
  ChevronRightGlyph,
  ErrorGlyph,
  PencilGlyph,
  SearchGlyph,
  WrenchGlyph,
} from '../../../internal/icons.js';
import { Spinner } from '../../feedback/spinner/index.js';
import type { AiPart, AiToolCallPart } from '../ai-conversation/index.js';
import { formatReasoningDuration } from '../ai-reasoning/index.js';
import {
  fileBaseName,
  toolCallDuration,
  toolLabel,
  type AiToolFileAction,
} from '../ai-tool-call/index.js';

/** What kind of work one line of the trace is. */
export type AiActivityKind = 'reasoning' | 'step' | 'search' | 'edit' | 'tool';

/** Where one line of the trace stands. */
export type AiActivityState = 'running' | 'done' | 'failed';

interface AiActivityBase {
  /** Stable id, used as the React key. */
  id: string;
  /** Default `done`. */
  state?: AiActivityState | undefined;
  /** How long it took, once known. */
  durationMs?: number | undefined;
}

/** The model thought. `redacted` reasoning shows that it happened, not its text. */
export interface AiActivityReasoning extends AiActivityBase {
  kind: 'reasoning';
  text: string;
  redacted?: boolean | undefined;
}
/** A step in plain words, e.g. "Read the attached contract". */
export interface AiActivityStep extends AiActivityBase {
  kind: 'step';
  label: string;
  /** One more line: a result, a count, why it failed. */
  detail?: string | undefined;
}
/** A search: what was looked for and how many sources came back. */
export interface AiActivitySearch extends AiActivityBase {
  kind: 'search';
  query: string;
  sourceCount?: number | undefined;
}
/** A change to a file. */
export interface AiActivityEdit extends AiActivityBase {
  kind: 'edit';
  path: string;
  /** Default `edited`. */
  action?: AiToolFileAction | undefined;
  additions?: number | undefined;
  deletions?: number | undefined;
}
/** Any other tool call, shown by its plain-words name. */
export interface AiActivityTool extends AiActivityBase {
  kind: 'tool';
  /** The tool's name as the model called it, e.g. `send_email`. */
  name: string;
  /** Replaces the plain-words name, e.g. "Sent the summary to 3 people". */
  label?: string | undefined;
}

/** One line of an activity trace. `kind` says which fields it has. */
export type AiActivityItem =
  AiActivityReasoning | AiActivityStep | AiActivitySearch | AiActivityEdit | AiActivityTool;

/** Every visible and assistive-technology string. English defaults. */
export interface AiActivityTraceMessages {
  /** Visually hidden prefix that identifies the disclosure. Default "Assistant activity:". */
  prefix: string;
  /** Summary while work is going on and nothing names the current line. Default "Working…". */
  working: string;
  /** Summary once done, with the formatted duration: "Worked for 42s". */
  workedFor: (duration: string) => string;
  /** Summary once done when no duration is known. Default "Worked". */
  worked: string;
  /** Added to the summary when lines failed, e.g. "1 failed". */
  failedCount: (count: number) => string;
  /** Formats a duration in milliseconds, e.g. `42s` or `1m 5s`. */
  duration: (ms: number, locale?: string) => string;
  /** Accessible name of the list. Default "Activity". */
  list: string;
  /** A reasoning line while it runs, and once done. */
  thinking: string;
  thought: string;
  /** A reasoning line whose text is withheld. */
  reasoningHidden: string;
  /** A search line while it runs, and once done. */
  searching: (query: string) => string;
  searched: (query: string) => string;
  /** How many sources a search found, e.g. "8 sources". */
  sources: (count: number) => string;
  /** The verb before a file name: "Edited plan.md". */
  fileActions: Record<AiToolFileAction, string>;
  /** Read to screen readers for `+12` and `−3`. */
  linesAdded: (count: number) => string;
  linesRemoved: (count: number) => string;
  /** State words: shown for running and failed lines, read for all. */
  states: Record<AiActivityState, string>;
}

export const AI_ACTIVITY_TRACE_MESSAGES: AiActivityTraceMessages = {
  prefix: 'Assistant activity:',
  working: 'Working…',
  workedFor: (d) => `Worked for ${d}`,
  worked: 'Worked',
  failedCount: (n) => `${n} failed`,
  duration: formatReasoningDuration,
  list: 'Activity',
  thinking: 'Thinking',
  thought: 'Thought',
  reasoningHidden: 'Reasoning hidden',
  searching: (q) => `Searching for “${q}”`,
  searched: (q) => `Searched for “${q}”`,
  sources: (n) => (n === 1 ? '1 source' : `${n.toLocaleString()} sources`),
  fileActions: { created: 'Created', edited: 'Edited', deleted: 'Deleted', renamed: 'Renamed' },
  linesAdded: (n) => (n === 1 ? '1 line added' : `${n.toLocaleString()} lines added`),
  linesRemoved: (n) => (n === 1 ? '1 line removed' : `${n.toLocaleString()} lines removed`),
  states: { running: 'In progress', done: 'Done', failed: 'Failed' },
};

const KIND_ICON: Record<AiActivityKind, ReactNode> = {
  reasoning: <BotGlyph />,
  step: <CheckGlyph />,
  search: <SearchGlyph />,
  edit: <PencilGlyph />,
  tool: <WrenchGlyph />,
};

/** Options of `aiActivityFromParts`. */
export interface AiActivityFromPartsOptions {
  /**
   * Turns a tool call into a typed line: return a `search` or `edit` item (or
   * any other) for the tools you know, `undefined` for the rest, which become
   * `tool` lines.
   */
  classifyTool?: ((part: AiToolCallPart) => AiActivityItem | undefined) | undefined;
  /** Display names per tool name. */
  toolLabels?: Readonly<Record<string, string>> | undefined;
}

function toolState(part: AiToolCallPart): AiActivityState {
  if (part.state === 'failed') return 'failed';
  return part.state === 'running' || part.state === 'awaiting-result' ? 'running' : 'done';
}

/**
 * The reasoning, tool calls and plan steps of a message as activity lines, in
 * order. Text, sources and everything else are left out; a tool call waiting
 * for approval is left out too, because it needs its own card.
 */
export function aiActivityFromParts(
  parts: readonly AiPart[],
  options: AiActivityFromPartsOptions = {},
): AiActivityItem[] {
  const items: AiActivityItem[] = [];
  parts.forEach((part, index) => {
    if (part.type === 'reasoning') {
      items.push({
        kind: 'reasoning',
        id: `reasoning-${index}`,
        text: part.text,
        state: part.state === 'streaming' ? 'running' : 'done',
        ...(part.redacted ? { redacted: true } : {}),
        ...(part.durationMs !== undefined ? { durationMs: part.durationMs } : {}),
      });
    } else if (part.type === 'tool-call') {
      if (part.state === 'pending-approval') return;
      const typed = options.classifyTool?.(part);
      if (typed) {
        items.push(typed);
        return;
      }
      const ms = toolCallDuration(part);
      items.push({
        kind: 'tool',
        id: part.id,
        name: part.name,
        state: toolState(part),
        ...(options.toolLabels?.[part.name] ? { label: options.toolLabels[part.name] } : {}),
        ...(ms !== null ? { durationMs: ms } : {}),
      });
    } else if (part.type === 'plan') {
      for (const step of part.steps) {
        if (step.state === 'todo' || step.state === 'skipped') continue;
        const started = step.startedAt ? Date.parse(step.startedAt) : NaN;
        const ended = step.endedAt ? Date.parse(step.endedAt) : NaN;
        items.push({
          kind: 'step',
          id: `plan-${part.id ?? index}-${step.id}`,
          label: step.label,
          state: step.state === 'failed' ? 'failed' : step.state === 'active' ? 'running' : 'done',
          ...(step.detail ? { detail: step.detail } : {}),
          ...(Number.isFinite(started) && Number.isFinite(ended) && ended >= started
            ? { durationMs: ended - started }
            : {}),
        });
      }
    }
  });
  return items;
}

export interface AiActivityTraceProps extends Omit<HTMLAttributes<HTMLDivElement>, 'children'> {
  /** What the assistant did, oldest first. */
  items: readonly AiActivityItem[];
  /**
   * How long the whole thing took, for the summary. Default: the sum of the
   * items' `durationMs`.
   */
  durationMs?: number | undefined;
  /** Whether the list starts open. Default false. */
  defaultOpen?: boolean | undefined;
  /** Called when the person opens or closes the list. */
  onOpenChange?: ((open: boolean) => void) | undefined;
  /**
   * Announces the summary politely once the work ends ("Worked for 42s").
   * Turn it off when the surrounding thread announces. Default true.
   */
  announce?: boolean | undefined;
  /** Display names per tool name, for `tool` lines without a `label`. */
  toolLabels?: Readonly<Record<string, string>> | undefined;
  /** BCP 47 locale for durations. */
  locale?: string | undefined;
  /** Replaces any of the English strings. `fileActions` and `states` merge per key. */
  messages?:
    | (Partial<Omit<AiActivityTraceMessages, 'fileActions' | 'states'>> & {
        fileActions?: Partial<Record<AiToolFileAction, string>> | undefined;
        states?: Partial<Record<AiActivityState, string>> | undefined;
      })
    | undefined;
}

/**
 * Everything the assistant did for one answer, in one disclosure: its
 * reasoning, the steps it took, what it searched for (with how many sources
 * came back) and the files it changed. Closed, it is one line: the current
 * step while it works, then "Worked for 42s". Open, it is the list, each line
 * with an icon for its kind and its state in words.
 */
export const AiActivityTrace = forwardRef<HTMLDivElement, AiActivityTraceProps>(
  function AiActivityTrace(
    {
      items,
      durationMs,
      defaultOpen = false,
      onOpenChange,
      announce = true,
      toolLabels,
      locale,
      messages: messagesProp,
      className,
      ...rest
    },
    ref,
  ) {
    const m: AiActivityTraceMessages = {
      ...AI_ACTIVITY_TRACE_MESSAGES,
      ...messagesProp,
      fileActions: { ...AI_ACTIVITY_TRACE_MESSAGES.fileActions, ...messagesProp?.fileActions },
      states: { ...AI_ACTIVITY_TRACE_MESSAGES.states, ...messagesProp?.states },
    };
    const [open, setOpen] = useState(defaultOpen);

    const stateOf = (item: AiActivityItem): AiActivityState => item.state ?? 'done';
    const running = items.filter((i) => stateOf(i) === 'running');
    const failed = items.filter((i) => stateOf(i) === 'failed').length;
    const working = running.length > 0;
    const total =
      durationMs ??
      (items.some((i) => i.durationMs !== undefined)
        ? items.reduce((sum, i) => sum + (i.durationMs ?? 0), 0)
        : undefined);

    /** One line in plain words, without its state. */
    const lineText = (item: AiActivityItem): string => {
      const live = stateOf(item) === 'running';
      switch (item.kind) {
        case 'reasoning':
          return item.redacted ? m.reasoningHidden : live ? m.thinking : m.thought;
        case 'step':
          return item.label;
        case 'search':
          return live ? m.searching(item.query) : m.searched(item.query);
        case 'edit':
          return `${m.fileActions[item.action ?? 'edited']} ${fileBaseName(item.path)}`;
        case 'tool':
          return item.label ?? toolLabel(item.name, toolLabels);
      }
    };

    const current = running[running.length - 1];
    const doneText = total !== undefined ? m.workedFor(m.duration(total, locale)) : m.worked;
    const summary = working ? (current ? `${lineText(current)}…` : m.working) : doneText;

    // Say the outcome once, when the work ends. Never line by line.
    const wasWorking = useRef(working);
    const [announcement, setAnnouncement] = useState('');
    useEffect(() => {
      if (wasWorking.current && !working && announce)
        setAnnouncement(failed ? `${doneText}, ${m.failedCount(failed)}` : doneText);
      wasWorking.current = working;
      // eslint-disable-next-line react-hooks/exhaustive-deps -- only the end of the work announces.
    }, [working]);

    return (
      <div
        ref={ref}
        {...rest}
        className={cx('mn-ai-activity-trace', className)}
        data-state={working ? 'running' : failed ? 'failed' : 'done'}
        data-open={open || undefined}
      >
        <details
          className="mn-ai-activity-trace__details"
          open={open}
          onToggle={(e: SyntheticEvent<HTMLDetailsElement>) => {
            const next = e.currentTarget.open;
            if (next === open) return;
            setOpen(next);
            onOpenChange?.(next);
          }}
        >
          <summary className="mn-ai-activity-trace__summary">
            <ChevronRightGlyph className="mn-ai-activity-trace__chevron" />
            <span className="mn-ai-activity-trace__summary-icon" aria-hidden>
              {working ? <Spinner size="sm" /> : failed ? <ErrorGlyph /> : <BotGlyph />}
            </span>
            <span className="mn-visually-hidden">{m.prefix} </span>
            <span className="mn-ai-activity-trace__label" dir="auto">
              {summary}
            </span>
            {failed && !working ? (
              <span className="mn-ai-activity-trace__failed">{m.failedCount(failed)}</span>
            ) : null}
          </summary>
          {open ? (
            <ol className="mn-ai-activity-trace__list" aria-label={m.list}>
              {items.map((item) => {
                const state = stateOf(item);
                return (
                  <li
                    key={item.id}
                    className="mn-ai-activity-trace__item"
                    data-kind={item.kind}
                    data-state={state}
                  >
                    <span className="mn-ai-activity-trace__icon" aria-hidden>
                      {state === 'running' ? (
                        <Spinner size="sm" />
                      ) : state === 'failed' ? (
                        <ErrorGlyph />
                      ) : (
                        KIND_ICON[item.kind]
                      )}
                    </span>
                    <span className="mn-ai-activity-trace__body">
                      <span className="mn-ai-activity-trace__line">
                        <span className="mn-ai-activity-trace__text" dir="auto">
                          {item.kind === 'edit' ? (
                            <span title={item.path}>{lineText(item)}</span>
                          ) : (
                            lineText(item)
                          )}
                        </span>
                        {item.kind === 'search' && item.sourceCount !== undefined ? (
                          <span className="mn-ai-activity-trace__meta">
                            {m.sources(item.sourceCount)}
                          </span>
                        ) : null}
                        {item.kind === 'edit' && item.additions !== undefined ? (
                          <span className="mn-ai-activity-trace__added">
                            <span aria-hidden>+{item.additions.toLocaleString()}</span>
                            <span className="mn-visually-hidden">
                              {m.linesAdded(item.additions)}
                            </span>
                          </span>
                        ) : null}
                        {item.kind === 'edit' && item.deletions !== undefined ? (
                          <span className="mn-ai-activity-trace__removed">
                            <span aria-hidden>−{item.deletions.toLocaleString()}</span>
                            <span className="mn-visually-hidden">
                              {m.linesRemoved(item.deletions)}
                            </span>
                          </span>
                        ) : null}
                        {state === 'done' ? (
                          <span className="mn-visually-hidden">, {m.states.done}</span>
                        ) : (
                          <span className="mn-ai-activity-trace__state">{m.states[state]}</span>
                        )}
                        {item.durationMs !== undefined && state !== 'running' ? (
                          <span className="mn-ai-activity-trace__meta">
                            {m.duration(item.durationMs, locale)}
                          </span>
                        ) : null}
                      </span>
                      {item.kind === 'reasoning' && !item.redacted && item.text ? (
                        <span className="mn-ai-activity-trace__detail" dir="auto">
                          {item.text}
                        </span>
                      ) : null}
                      {item.kind === 'step' && item.detail ? (
                        <span className="mn-ai-activity-trace__detail" dir="auto">
                          {item.detail}
                        </span>
                      ) : null}
                    </span>
                  </li>
                );
              })}
            </ol>
          ) : null}
        </details>
        {announce ? (
          <span role="status" className="mn-visually-hidden">
            {announcement}
          </span>
        ) : null}
      </div>
    );
  },
);
