'use client';

import { forwardRef, useEffect, useId, useRef, useState, type HTMLAttributes } from 'react';
import { cx } from '../../../internal/cx.js';
import type { AiToolCallPart } from '../ai-conversation/index.js';
import { AiMessageBranch } from '../ai-message-branch/index.js';
import { toolLabel } from '../ai-tool-call/index.js';
import {
  AiToolApproval,
  type AiToolApprovalDetail,
  type AiToolApprovalProps,
} from './ai-tool-approval.js';

/** Every user-visible string in AiToolApprovalQueue. */
export interface AiToolApprovalQueueMessages {
  /** Accessible name of the queue. Default "Approvals". */
  label: string;
  /** The visible count, e.g. "3 approvals waiting". */
  waiting: (count: number) => string;
  /** The visible position, e.g. "1 of 3". */
  position: (index: number, count: number) => string;
  previous: string;
  next: string;
  /** Announced politely when another request comes into view, e.g. "Approval 2 of 3: Send email". */
  announcement: (index: number, count: number, title: string) => string;
  /** Accessible name of a request waiting behind, e.g. "Show approval 2 of 3: Send email". */
  show: (index: number, count: number, title: string) => string;
}

export const AI_TOOL_APPROVAL_QUEUE_MESSAGES: AiToolApprovalQueueMessages = {
  label: 'Approvals',
  waiting: (count) => (count === 1 ? '1 approval waiting' : `${count} approvals waiting`),
  position: (index, count) => `${index} of ${count}`,
  previous: 'Previous approval',
  next: 'Next approval',
  announcement: (index, count, title) => `Approval ${index} of ${count}: ${title}`,
  show: (index, count, title) => `Show approval ${index} of ${count}: ${title}`,
};

/** The AiToolApproval props a queue sets itself. */
type QueueOwned = 'part' | 'onApprove' | 'onDeny' | 'onExpire' | 'headerEnd';

export interface AiToolApprovalQueueProps extends Omit<HTMLAttributes<HTMLDivElement>, 'children'> {
  /**
   * The tool calls waiting for a decision, oldest first. Pass only the pending
   * ones: a call leaves the queue when it leaves this list.
   */
  parts: readonly AiToolCallPart[];
  /** Called when the person approves the call in view. */
  onApprove: (part: AiToolCallPart, input?: unknown, detail?: AiToolApprovalDetail) => void;
  /** Called when the person denies the call in view, with the reason typed, if any. */
  onDeny: (part: AiToolCallPart, reason?: string) => void;
  /** Called when the deadline of the call in view passes. */
  onExpire?: ((part: AiToolCallPart) => void) | undefined;
  /** Extra AiToolApproval props for every card, or per call. `risk` defaults to the call's own. */
  approvalProps?:
    | Partial<Omit<AiToolApprovalProps, QueueOwned>>
    | ((part: AiToolCallPart) => Partial<Omit<AiToolApprovalProps, QueueOwned>> | undefined)
    | undefined;
  /**
   * Shows the next two requests behind the card in view, each with its title,
   * so people see what else waits. Default true.
   */
  showWaiting?: boolean | undefined;
  /** The call in view, by position (0-based), when you control it. */
  index?: number | undefined;
  /** Called when the person moves to another call, or a decision brings the next one into view. */
  onIndexChange?: ((index: number) => void) | undefined;
  /** Replaces any of the English strings. */
  messages?: Partial<AiToolApprovalQueueMessages> | undefined;
}

/**
 * Several tool calls waiting for approval, shown one at a time with its
 * position ("1 of 3") and Previous and Next. Deciding one brings the next into
 * view; focus stays in the queue but never lands on Approve. With a single
 * call it is just the approval card.
 */
export const AiToolApprovalQueue = forwardRef<HTMLDivElement, AiToolApprovalQueueProps>(
  function AiToolApprovalQueue(
    {
      parts,
      onApprove,
      onDeny,
      onExpire,
      approvalProps,
      showWaiting = true,
      index: indexProp,
      onIndexChange,
      messages: messagesProp,
      className,
      ...rest
    },
    ref,
  ) {
    const m = { ...AI_TOOL_APPROVAL_QUEUE_MESSAGES, ...messagesProp };
    const labelId = useId();
    const rootRef = useRef<HTMLDivElement | null>(null);
    const [indexState, setIndexState] = useState(0);
    const count = parts.length;
    const index = Math.min(Math.max(0, indexProp ?? indexState), Math.max(0, count - 1));
    const part = parts[index];
    const [announcement, setAnnouncement] = useState('');

    const [moved, setMoved] = useState(false);
    const go = (next: number) => {
      if (indexProp === undefined) setIndexState(next);
      onIndexChange?.(next);
    };

    // When the call in view changes (moved, or the one before it was decided),
    // say which one is showing and keep focus in the queue if it was there.
    const shownId = useRef(part?.id);
    const hadFocus = useRef(false);
    useEffect(() => {
      if (shownId.current === part?.id) return;
      shownId.current = part?.id;
      if (!part) return;
      setMoved(true);
      const extra = typeof approvalProps === 'function' ? approvalProps(part) : approvalProps;
      const title = toolLabel(part.name, extra?.toolLabels);
      if (count > 1) setAnnouncement(m.announcement(index + 1, count, title));
      if (hadFocus.current) rootRef.current?.focus();
      hadFocus.current = false;
      // eslint-disable-next-line react-hooks/exhaustive-deps -- only when the call in view changes.
    }, [part?.id]);

    const rememberFocus = () => {
      hadFocus.current =
        typeof document !== 'undefined' &&
        Boolean(rootRef.current?.contains(document.activeElement));
    };

    if (!part) return null;
    const extra = typeof approvalProps === 'function' ? approvalProps(part) : approvalProps;
    const waiting = showWaiting
      ? parts
          .map((p, i) => ({ part: p, i }))
          .filter(({ i }) => i > index)
          .slice(0, 2)
      : [];

    return (
      <div
        ref={(node) => {
          rootRef.current = node;
          if (typeof ref === 'function') ref(node);
          else if (ref) ref.current = node;
        }}
        role="group"
        aria-labelledby={labelId}
        // Focus lands here when a decided card gives way to the next one.
        tabIndex={-1}
        {...rest}
        className={cx('mn-ai-tool-approval-queue', className)}
        data-count={count}
        data-moved={moved || undefined}
      >
        <div className="mn-ai-tool-approval-queue__bar" hidden={count < 2}>
          <p id={labelId} className="mn-ai-tool-approval-queue__label">
            <span className="mn-visually-hidden">{m.label}: </span>
            {m.waiting(count)}
          </p>
          <AiMessageBranch
            className="mn-ai-tool-approval-queue__position"
            index={index}
            count={count}
            onChange={go}
            messages={{
              label: m.label,
              previous: m.previous,
              next: m.next,
              position: m.position,
              // The queue announces the position together with the request's title.
              announcement: () => '',
            }}
          />
        </div>
        <div className="mn-ai-tool-approval-queue__stack">
          <AiToolApproval
            // One card per call: local edits never leak from one request to the next.
            key={part.id}
            {...(part.risk ? { risk: part.risk } : {})}
            {...extra}
            part={part}
            onApprove={(input, detail) => {
              rememberFocus();
              onApprove(part, input, detail);
            }}
            onDeny={(reason) => {
              rememberFocus();
              onDeny(part, reason);
            }}
            onExpire={() => onExpire?.(part)}
          />
          {waiting.map(({ part: next, i }) => {
            const props = typeof approvalProps === 'function' ? approvalProps(next) : approvalProps;
            const title = props?.describe?.(next) ?? toolLabel(next.name, props?.toolLabels);
            return (
              <button
                key={next.id}
                type="button"
                className="mn-ai-tool-approval-queue__waiting"
                aria-label={m.show(
                  i + 1,
                  count,
                  typeof title === 'string' ? title : toolLabel(next.name, props?.toolLabels),
                )}
                onClick={() => {
                  // This button goes behind or away: focus follows to the queue.
                  hadFocus.current = true;
                  go(i);
                }}
              >
                <span className="mn-ai-tool-approval-queue__waiting-title">{title}</span>
              </button>
            );
          })}
        </div>
        <span role="status" className="mn-visually-hidden">
          {announcement}
        </span>
      </div>
    );
  },
);
