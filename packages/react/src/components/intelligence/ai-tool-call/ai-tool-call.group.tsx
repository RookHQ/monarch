'use client';

import {
  forwardRef,
  useEffect,
  useId,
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
  ErrorGlyph,
  WarningGlyph,
} from '../../../internal/icons.js';
import { Spinner } from '../../feedback/spinner/index.js';
import type { AiToolCallPart } from '../ai-conversation/index.js';
import {
  AI_TOOL_CALL_MESSAGES,
  AiToolCall,
  toolCallDuration,
  toolLabel,
  type AiToolCallProps,
  type AiToolCallVariant,
} from './ai-tool-call.js';

/** Where a group of tool calls stands as a whole. */
export type AiToolCallGroupState = 'running' | 'waiting' | 'failed' | 'done';

/** Every user-visible string in AiToolCallGroup. */
export interface AiToolCallGroupMessages {
  /** Summary once every step ended, e.g. "Ran 4 steps". */
  ran: (count: number) => string;
  /** Summary while steps run, e.g. "Running step 2 of 4: Search documents". */
  running: (position: number, count: number, current: string) => string;
  /** Summary while a step waits for the person. Default "Waiting for you". */
  waiting: string;
  /** Added to the summary when steps failed, e.g. "1 failed". */
  failed: (count: number) => string;
  /** Accessible name of the list of steps. Default "Steps". */
  steps: string;
  /** Formats the total time. Default: as AiToolCall. */
  duration: (ms: number) => string;
}

export const AI_TOOL_CALL_GROUP_MESSAGES: AiToolCallGroupMessages = {
  ran: (count) => (count === 1 ? 'Ran 1 step' : `Ran ${count} steps`),
  running: (position, count, current) => `Running step ${position} of ${count}: ${current}`,
  waiting: 'Waiting for you',
  failed: (count) => `${count} failed`,
  steps: 'Steps',
  duration: AI_TOOL_CALL_MESSAGES.duration,
};

/** The state of a run of tool calls as a whole. */
export function toolCallGroupState(parts: readonly AiToolCallPart[]): AiToolCallGroupState {
  if (parts.some((p) => p.state === 'pending-approval')) return 'waiting';
  if (parts.some((p) => p.state === 'running' || p.state === 'awaiting-result')) return 'running';
  if (parts.some((p) => p.state === 'failed')) return 'failed';
  return 'done';
}

const GROUP_ICON: Record<AiToolCallGroupState, ReactNode> = {
  running: <Spinner size="sm" />,
  waiting: <WarningGlyph />,
  failed: <ErrorGlyph />,
  done: <CheckGlyph />,
};

export interface AiToolCallGroupProps extends Omit<HTMLAttributes<HTMLDivElement>, 'children'> {
  /** The tool calls that ran one after another, oldest first. */
  parts: readonly AiToolCallPart[];
  /** Replaces the summary line ("Ran 4 steps"). */
  summary?: ReactNode;
  /** Shows the steps on first render. Default false. */
  defaultOpen?: boolean | undefined;
  /** How each step is drawn once expanded. Default `card`. */
  itemVariant?: AiToolCallVariant | undefined;
  /** Extra AiToolCall props for every step, or per call: `toolLabels`, `describeTool`, `fileEdit`… */
  toolCallProps?:
    | Partial<Omit<AiToolCallProps, 'part'>>
    | ((part: AiToolCallPart) => Partial<Omit<AiToolCallProps, 'part'>> | undefined)
    | undefined;
  /** Announces the summary politely when the group finishes. Default true. */
  announce?: boolean | undefined;
  /** Replaces any of the English strings. */
  messages?: Partial<AiToolCallGroupMessages> | undefined;
}

/**
 * Several tool calls that ran in a row, folded into one line: "Ran 4 steps",
 * with the state as an icon and text and the total time. While they run it
 * names the current step; expanding shows each call as an AiToolCall. Use it
 * so a reply that took many steps stays short.
 */
export const AiToolCallGroup = forwardRef<HTMLDivElement, AiToolCallGroupProps>(
  function AiToolCallGroup(
    {
      parts,
      summary,
      defaultOpen = false,
      itemVariant = 'card',
      toolCallProps,
      announce = true,
      messages: messagesProp,
      className,
      ...rest
    },
    ref,
  ) {
    const m = { ...AI_TOOL_CALL_GROUP_MESSAGES, ...messagesProp };
    const listId = useId();
    const [open, setOpen] = useState(defaultOpen);
    const propsOf = (part: AiToolCallPart) =>
      typeof toolCallProps === 'function' ? toolCallProps(part) : toolCallProps;

    const count = parts.length;
    const state = toolCallGroupState(parts);
    const failed = parts.filter((p) => p.state === 'failed').length;
    const currentAt = parts.findIndex(
      (p) => p.state === 'running' || p.state === 'awaiting-result',
    );
    const current = currentAt >= 0 ? parts[currentAt] : undefined;
    const total = parts.reduce((sum, p) => sum + (toolCallDuration(p) ?? 0), 0);

    const text =
      state === 'waiting'
        ? m.waiting
        : state === 'running' && current
          ? m.running(currentAt + 1, count, toolLabel(current.name, propsOf(current)?.toolLabels))
          : m.ran(count);

    // Say the outcome once, when the last step ends. Never the steps one by one.
    const last = useRef(state);
    const [announcement, setAnnouncement] = useState('');
    useEffect(() => {
      if (last.current === state) return;
      const was = last.current;
      last.current = state;
      if (!announce || was !== 'running') return;
      if (state === 'done') setAnnouncement(m.ran(count));
      else if (state === 'failed') setAnnouncement(`${m.ran(count)}, ${m.failed(failed)}`);
      // eslint-disable-next-line react-hooks/exhaustive-deps -- only a state change announces.
    }, [state]);

    return (
      <div
        ref={ref}
        {...rest}
        className={cx('mn-ai-tool-call-group', className)}
        data-state={state}
        data-open={open || undefined}
      >
        <details
          className="mn-ai-tool-call-group__details"
          open={open}
          onToggle={(e: SyntheticEvent<HTMLDetailsElement>) => setOpen(e.currentTarget.open)}
        >
          <summary className="mn-ai-tool-call-group__summary">
            <ChevronRightGlyph className="mn-ai-tool-call-group__chevron" />
            <span className="mn-ai-tool-call-group__icon" aria-hidden>
              {GROUP_ICON[state]}
            </span>
            <span className="mn-ai-tool-call-group__title" dir="auto">
              {summary ?? text}
            </span>
            <span className="mn-ai-tool-call-group__meta">
              {failed > 0 ? (
                <span className="mn-ai-tool-call-group__failed">{m.failed(failed)}</span>
              ) : null}
              {total > 0 && state !== 'running' ? (
                <span className="mn-ai-tool-call-group__duration">{m.duration(total)}</span>
              ) : null}
            </span>
          </summary>
          {open ? (
            <ul id={listId} className="mn-ai-tool-call-group__list" aria-label={m.steps}>
              {parts.map((part) => (
                <li key={part.id} className="mn-ai-tool-call-group__item">
                  <AiToolCall
                    // The group speaks for its steps.
                    announce={false}
                    variant={itemVariant}
                    {...propsOf(part)}
                    part={part}
                  />
                </li>
              ))}
            </ul>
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
