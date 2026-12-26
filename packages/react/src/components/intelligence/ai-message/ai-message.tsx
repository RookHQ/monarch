'use client';

import {
  forwardRef,
  Fragment,
  memo,
  useEffect,
  useId,
  useRef,
  useState,
  type HTMLAttributes,
  type KeyboardEvent as ReactKeyboardEvent,
  type ReactNode,
  type SVGProps,
} from 'react';
import { cx } from '../../../internal/cx.js';
import { hourStyle } from '../../../internal/dates/zone.js';
import {
  CheckGlyph,
  ChevronRightGlyph,
  ClockGlyph,
  CloseGlyph,
  DashGlyph,
  ErrorGlyph,
  WarningGlyph,
  BotGlyph,
} from '../../../internal/icons.js';
import { isSafeUrl } from '../../../internal/sanitize.js';
import { Button } from '../../actions/button/index.js';
import { writeToClipboard } from '../../actions/copy-button/index.js';
import { Spinner } from '../../feedback/spinner/index.js';
import { Avatar } from '../../identity/avatar/index.js';
import {
  isStreaming,
  messageText,
  type AiAgentRef,
  type AiArtifactPart,
  type AiEditProposalPart,
  type AiErrorPart,
  type AiFilePart,
  type AiFinishReason,
  type AiMemoryAction,
  type AiMemoryPart,
  type AiMessage,
  type AiPart,
  type AiPlanPart,
  type AiPlanStepState,
  type AiQuestionAnswer,
  type AiReasoningPart,
  type AiSourcePart,
  type AiToolCallPart,
  type AiToolCallState,
} from '../ai-conversation/index.js';
import {
  AiActivityTrace,
  aiActivityFromParts,
  type AiActivityFromPartsOptions,
  type AiActivityTraceProps,
} from '../ai-activity-trace/index.js';
import { AiArtifactCard } from '../ai-artifact-card/index.js';
import { AiCitation, type AiCitationProps } from '../ai-citation/index.js';
import { AiPlan, type AiPlanProps, type AiPlanStep } from '../ai-plan/index.js';
import { AiQuestion, type AiQuestionProps } from '../ai-question/index.js';
import { AiReasoning, type AiReasoningProps } from '../ai-reasoning/index.js';
import { AiSourceList, type AiSourceListProps } from '../ai-source-list/index.js';
import {
  AiToolCall,
  AiToolCallGroup,
  type AiToolCallGroupProps,
  type AiToolCallProps,
} from '../ai-tool-call/index.js';
import { AiChainOfSteps, type AiStepState } from '../ai-chain-of-steps/index.js';
import { AiEditProposal, type AiEditHunk } from '../ai-edit-proposal/index.js';
import { AiErrorMessage, type AiErrorMessageProps } from '../ai-error-message/index.js';
import { AiGenerativeUi, type AiUiAction, type AiUiRegistry } from '../ai-generative-ui/index.js';
import {
  AiMessageActions,
  type AiFeedback,
  type AiMessageActionsMessages,
} from '../ai-message-actions/index.js';
import { AiMemoryChip } from '../ai-memory-chip/index.js';
import { AiMessageBranch } from '../ai-message-branch/index.js';
import {
  AiToolApproval,
  AiToolApprovalQueue,
  type AiToolApprovalDetail,
  type AiToolApprovalProps,
  type AiToolApprovalQueueMessages,
} from '../ai-tool-approval/index.js';

import { AiStreamingText, type AiStreamingTextProps } from '../ai-streaming-text/index.js';

function FileGlyph(props: SVGProps<SVGSVGElement>) {
  return (
    <svg
      width={16}
      height={16}
      viewBox="0 0 16 16"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.75}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden
      focusable={false}
      {...props}
    >
      <path d="M9 1.75H4.5a1.25 1.25 0 0 0-1.25 1.25v10a1.25 1.25 0 0 0 1.25 1.25h7a1.25 1.25 0 0 0 1.25-1.25V5.5L9 1.75z" />
      <path d="M9 1.75V5.5h3.75" />
    </svg>
  );
}

/** Every visible and assistive-technology string. English defaults. */
export interface AiMessageViewMessages {
  /** Visually hidden prefix identifying an assistant message to screen readers. */
  assistantSaid: string;
  /** Visually hidden prefix of the person's own message. */
  youSaid: string;
  /** Prefix of a system or tool message. */
  systemSaid: string;
  /** Name shown when the message has no `agent`. */
  assistant: string;
  /** Reasoning summary while it streams. */
  thinking: string;
  /** Reasoning summary once done, with a duration. */
  thoughtFor: (seconds: number) => string;
  /** Reasoning summary once done, without a duration. */
  thought: string;
  /** Summary of redacted reasoning. */
  reasoningHidden: string;
  /** Tool-call state text. */
  toolStates: Record<AiToolCallState, string>;
  /** Tool-call duration. */
  duration: (seconds: number) => string;
  /** Heading of the sources list. */
  sources: string;
  /** Accessible name of a plan's step list. */
  plan: string;
  /** Accessible name of an inline citation marker. */
  citation: (n: number) => string;
  /** Accessible name of the branch switcher group. */
  versions: string;
  previousVersion: string;
  nextVersion: string;
  /** Visible branch position, e.g. "2 / 3". */
  versionOf: (index: number, count: number) => string;
  /** Accessible name of the edit textarea. */
  editLabel: string;
  editHint: string;
  save: string;
  cancel: string;
  /** Labels of the action toolbar. */
  actions?: Partial<AiMessageActionsMessages> | undefined;
  /**
   * Shown under a reply that did not finish normally: cut short by the
   * output limit (`length`), stopped by a safety filter (`content-filter`)
   * or declined (`refusal`).
   */
  finishNotices: Record<AiFinishNoticeReason, string>;
  /** Prefix of a memory chip, by what happened to the memory. */
  memoryActions: Record<AiMemoryAction, string>;
  /** Stands in for the text of a forgotten memory that came without any. */
  memoryForgotten: string;
  /** Accessible name of a memory chip. */
  memoryLabel: string;
  /** Shown on a message written while offline that has not been sent yet. */
  queued: string;
  /** Removes a queued message before it is sent. */
  cancelQueued: string;
  /** Picks up a reply whose connection dropped, on an error that can be resumed. */
  resume: string;
}

/** Finish reasons that get a notice under the reply. */
export type AiFinishNoticeReason = Extract<AiFinishReason, 'length' | 'content-filter' | 'refusal'>;

const DEFAULT_MESSAGES: Omit<AiMessageViewMessages, 'actions'> = {
  assistantSaid: 'Assistant said:',
  youSaid: 'You said:',
  systemSaid: 'System message:',
  assistant: 'Assistant',
  thinking: 'Thinking…',
  thoughtFor: (s) => `Thought for ${s}s`,
  thought: 'Thought',
  reasoningHidden: 'Reasoning hidden',
  toolStates: {
    'pending-approval': 'Waiting for approval',
    'awaiting-result': 'Waiting for result',
    running: 'Running',
    succeeded: 'Done',
    failed: 'Failed',
    denied: 'Denied',
    cancelled: 'Cancelled',
  },
  duration: (s) => `${s}s`,
  sources: 'Sources',
  plan: 'Plan',
  citation: (n) => `Source ${n}`,
  versions: 'Versions',
  previousVersion: 'Previous version',
  nextVersion: 'Next version',
  versionOf: (i, n) => `${i} / ${n}`,
  editLabel: 'Edit message',
  editHint: 'Enter to save, Shift+Enter for a new line, Escape to cancel.',
  save: 'Save',
  cancel: 'Cancel',
  finishNotices: {
    length: 'This answer was cut short because it reached the length limit.',
    'content-filter': 'This answer was stopped by a safety filter.',
    refusal: 'The assistant declined to answer this.',
  },
  memoryActions: {
    read: 'Used memory:',
    write: 'Remembered:',
    forget: 'Forgot:',
  },
  memoryForgotten: 'a saved memory',
  memoryLabel: 'Memory',
  queued: 'Queued. It will send when you are back online.',
  cancelQueued: 'Cancel',
  resume: 'Resume',
};

const NOTICE_REASONS: readonly string[] = ['length', 'content-filter', 'refusal'];
const isAiFinishNoticeReason = (r: AiFinishReason | undefined): r is AiFinishNoticeReason =>
  r !== undefined && NOTICE_REASONS.includes(r);

const PLAN_STEP_STATE: Record<AiPlanStepState, AiStepState> = {
  todo: 'pending',
  active: 'active',
  done: 'done',
  skipped: 'skipped',
  failed: 'failed',
};

export interface AiMessageViewProps extends Omit<
  HTMLAttributes<HTMLElement>,
  'children' | 'onCopy'
> {
  /** The message to render. */
  message: AiMessage;
  /** Agent shown when `message.agent` is not set (e.g. `useAiConversation().agent`). */
  agent?: AiAgentRef | undefined;
  /**
   * Renders a part yourself. Return `undefined` to keep the default rendering
   * and `null` to render nothing. Every part type has a default: a plan
   * renders as a read-only step list (use this for an AiPlan to approve); artifact, ui and edit-proposal parts render
   * once `onOpenArtifact`, `uiRegistry` or `getEditHunks` gives them what
   * they need. Keep the function stable (module level or `useCallback`), so
   * finished messages are not re-rendered while a reply streams.
   */
  renderPart?:
    ((part: AiPart, index: number, message: AiMessage) => ReactNode | undefined) | undefined;
  /** Renders `artifact` parts as an AiArtifactCard that calls this when opened. */
  onOpenArtifact?: ((part: AiArtifactPart, message: AiMessage) => void) | undefined;
  /**
   * Renders `ui` parts with AiGenerativeUi from this allow-list of components.
   * Without it a `ui` part renders nothing: model output never picks a
   * component the product did not list.
   */
  uiRegistry?: AiUiRegistry | undefined;
  /**
   * Receives actions from generated components (their `emit` prop), e.g. to
   * send one back as a tool result: `conversation.submitToolResult(action.toolCallId, { output: action })`.
   */
  onUiAction?: ((action: AiUiAction, message: AiMessage) => void) | undefined;
  /**
   * Renders `edit-proposal` parts as a read-only AiEditProposal. The part's
   * `diff` has no fixed shape, so this turns it into hunks; return `undefined`
   * to render nothing. Use `renderPart` for accept and reject controls.
   */
  getEditHunks?:
    ((part: AiEditProposalPart, message: AiMessage) => AiEditHunk[] | undefined) | undefined;
  /**
   * Whether streamed text announces itself to screen readers. Default true;
   * `AiThread` passes false because it owns one announcer for the thread.
   */
  announce?: boolean | undefined;
  /** Shows the time the message was created. Default true. */
  showTimestamp?: boolean | undefined;
  /** BCP 47 locale for the timestamp and file sizes. */
  locale?: string | undefined;
  /** IANA time zone for the timestamp; pass it for identical server rendering. */
  timeZone?: string | undefined;
  /** Shows the action toolbar (hidden while the message streams). Default true. */
  showActions?: boolean | undefined;
  /** Toolbar visibility; see `AiMessageActions`. Default `hover`. */
  actionsVisibility?: 'hover' | 'always' | undefined;
  /**
   * Replaces the built-in Copy (which writes the message's text to the
   * clipboard). Pass `false` to hide Copy.
   */
  onCopy?: ((text: string, message: AiMessage) => void | Promise<void>) | false | undefined;
  /** Shows Regenerate on assistant messages. */
  onRegenerate?: ((message: AiMessage) => void) | undefined;
  /** Shows Edit on the person's messages; usually sets `editing`. */
  onEdit?: ((message: AiMessage) => void) | undefined;
  /** Shows thumbs on assistant messages; pressed state comes from `message.feedback`. */
  onFeedback?: ((feedback: AiFeedback | undefined, message: AiMessage) => void) | undefined;
  /** Shows Share. */
  onShare?: ((message: AiMessage) => void) | undefined;
  /** Shows Read aloud on assistant messages (where speech synthesis exists). */
  onReadAloud?: ((speaking: boolean, message: AiMessage) => void) | undefined;
  /** Extra toolbar controls. */
  moreActions?: ReactNode | undefined;
  /** Switches between alternatives when `message.branch` is set; receives the 0-based index. */
  onBranch?: ((index: number, message: AiMessage) => void) | undefined;
  /** Called by Try again on an error part that is retryable. */
  onRetry?: ((message: AiMessage) => void) | undefined;
  /**
   * Shows Resume on an error part marked `resumable` (the connection dropped
   * mid-reply and the service still has the run), e.g. `conversation.resumeRun`.
   */
  onResume?: ((message: AiMessage) => void) | undefined;
  /**
   * Shows Cancel on a message that is still queued (`message.queued`, written
   * while offline), e.g. `conversation.cancelQueued`.
   */
  onCancelQueued?: ((message: AiMessage) => void) | undefined;
  /** Shows Forget on the chip of a memory the reply saved; called with the memory's id. */
  onForgetMemory?: ((memoryId: string, message: AiMessage) => void) | undefined;
  /** Shows Edit on the chip of a memory the reply saved; called with the id and the new text. */
  onEditMemory?: ((memoryId: string, text: string, message: AiMessage) => void) | undefined;
  /**
   * With this or `onDenyTool`, a tool call waiting for approval renders as
   * AiToolApproval with Approve and Deny (e.g. `conversation.approveTool`).
   * `input` is set when the person edited the arguments; `detail.scope` when
   * `toolApprovalProps.scopes` offers a choice of how long the approval holds.
   */
  onApproveTool?:
    | ((
        toolCallId: string,
        input: unknown,
        message: AiMessage,
        detail?: AiToolApprovalDetail,
      ) => void)
    | undefined;
  /** Called by Deny on a tool call waiting for approval, with the reason typed, if any. */
  onDenyTool?:
    ((toolCallId: string, reason: string | undefined, message: AiMessage) => void) | undefined;
  /**
   * Offers "Always allow this tool" on the approval card; called with the
   * tool name. Remember it and approve later calls through
   * `useAiConversation({ toolPolicy })`.
   */
  onAlwaysAllowTool?: ((toolName: string) => void) | undefined;
  /**
   * Called when the deadline of a tool call waiting for approval passes
   * (`part.approvalExpiresAt`), e.g. `conversation.expireTool`.
   */
  onExpireTool?: ((toolCallId: string, message: AiMessage) => void) | undefined;
  /**
   * How several tool calls waiting for approval in one reply are shown:
   * `stacked` (default) one card each, or `queue` one at a time with its
   * position ("1 of 3") in an AiToolApprovalQueue.
   */
  approvalsVariant?: AiMessageApprovalsVariant | undefined;
  /** Strings of the approval queue. */
  approvalQueueMessages?: Partial<AiToolApprovalQueueMessages> | undefined;
  /** Extra AiToolApproval props: `describe`, `toolLabels`, `argumentLabels`, `scopes`, `messages`… */
  toolApprovalProps?:
    | Partial<
        Omit<AiToolApprovalProps, 'part' | 'onApprove' | 'onDeny' | 'onAlwaysAllow' | 'onExpire'>
      >
    | undefined;
  /**
   * Extra AiErrorMessage props for error parts: `detailsPlacement="description"`
   * to show the service's own message as the description, `messages` to
   * replace the title and description per kind, `onEditPrompt`,
   * `onNewConversation`… A function gets the part, to decide per error.
   */
  errorMessageProps?:
    | AiMessageErrorProps
    | ((part: AiErrorPart, message: AiMessage) => AiMessageErrorProps | undefined)
    | undefined;
  /**
   * How reasoning, tool calls, sources, citations and plans are drawn.
   * `rich` (default) uses the full components: AiReasoning, AiToolCall (a
   * plain-words name, state, duration and the input and output on expand),
   * AiSourceList, the AiCitation card and, with `onApprovePlan` or
   * `onRejectPlan`, AiPlan. `compact` keeps the one-line rows.
   */
  partsVariant?: AiMessagePartsVariant | undefined;
  /** Extra AiToolCall props for `rich` tool calls: `toolLabels`, `describeTool`, `icon`, `messages`… */
  toolCallProps?: Partial<Omit<AiToolCallProps, 'part'>> | undefined;
  /**
   * Extra AiStreamingText props for the answer text: `smooth` (and
   * `smoothRate`, `smoothFade`) to even out bursty chunks, `caret`,
   * `headingLevelOffset`, `renderCode`…
   */
  streamingTextProps?:
    | Partial<Omit<AiStreamingTextProps, 'text' | 'streaming' | 'announce' | 'announceComplete'>>
    | undefined;
  /**
   * `parts` (default) shows reasoning and tool calls where they happened.
   * `trace` gathers all of a reply's reasoning and tool calls into one
   * AiActivityTrace line ("Worked for 42s", expandable) where the first of
   * them stood. `rich` only; a call waiting for approval keeps its own card.
   */
  activityVariant?: AiMessageActivityVariant | undefined;
  /** For `trace`: turns tool calls into typed lines (`classifyTool`) and names tools. */
  activityOptions?: AiActivityFromPartsOptions | undefined;
  /** Extra AiActivityTrace props: `defaultOpen`, `durationMs`, `messages`… */
  activityTraceProps?: Partial<Omit<AiActivityTraceProps, 'items'>> | undefined;
  /**
   * From how many tool calls in a row they fold into one AiToolCallGroup line
   * ("Ran 4 steps", expandable). Default 3; `0` never groups. `rich` only. A
   * call waiting for approval is never folded away.
   */
  toolGroupMin?: number | undefined;
  /** Extra AiToolCallGroup props: `defaultOpen`, `itemVariant`, `messages`… */
  toolGroupProps?: Partial<Omit<AiToolCallGroupProps, 'parts' | 'toolCallProps'>> | undefined;
  /** Extra AiReasoning props for `rich` reasoning: `defaultOpen`, `messages`… */
  reasoningProps?: Partial<Omit<AiReasoningProps, 'part'>> | undefined;
  /** Extra AiSourceList props for `rich` sources: `collapseAfter`, `numbered`, `messages`… */
  sourceListProps?: Partial<Omit<AiSourceListProps, 'sources' | 'onOpen'>> | undefined;
  /** Extra AiCitation props for `rich` citations: `openDelay`, `messages`… */
  citationProps?:
    Partial<Omit<AiCitationProps, 'index' | 'source' | 'quote' | 'onOpen'>> | undefined;
  /**
   * Makes source titles and the citation card open the source in the product
   * (e.g. in AiSourcePreview) instead of linking to its URL. `rich` only.
   */
  onOpenSource?: ((source: AiSourcePart, message: AiMessage) => void) | undefined;
  /**
   * With this or `onRejectPlan`, a plan part renders as AiPlan with Approve
   * and Reject (`rich` only). Called with the steps as the person left them.
   */
  onApprovePlan?: ((steps: AiPlanStep[], part: AiPlanPart, message: AiMessage) => void) | undefined;
  /** Called by Reject on a plan. */
  onRejectPlan?: ((part: AiPlanPart, message: AiMessage) => void) | undefined;
  /**
   * Extra AiPlan props: `editable`, `title`, `messages`, and the controls of a
   * running plan (`onPause`, `onResume`, `onStop`, `onApproveStep`,
   * `onRejectStep`). A function gets the plan part, to act on that plan.
   */
  planProps?:
    | AiMessagePlanProps
    | ((part: AiPlanPart, message: AiMessage) => AiMessagePlanProps | undefined)
    | undefined;
  /**
   * Lets the person answer a `question` part the assistant asked, e.g.
   * `conversation.answerQuestion`. Without it a question is shown read-only.
   */
  onAnswerQuestion?:
    ((questionId: string, answers: AiQuestionAnswer[], message: AiMessage) => void) | undefined;
  /** Called when the person skipped every question of a part, e.g. `conversation.skipQuestion`. */
  onSkipQuestion?: ((questionId: string, message: AiMessage) => void) | undefined;
  /** Extra AiQuestion props: `title`, `focusOnMount`, `messages`… */
  questionProps?: Partial<Omit<AiQuestionProps, 'part' | 'onAnswer' | 'onSkip'>> | undefined;
  /** Shows an inline editor in place of the person's message. */
  editing?: boolean | undefined;
  /** Saves an edit (Enter or Save). */
  onEditSubmit?: ((text: string, message: AiMessage) => void) | undefined;
  /** Cancels an edit (Escape or Cancel). */
  onEditCancel?: ((message: AiMessage) => void) | undefined;
  /** Strings, for localisation. `toolStates`, `finishNotices` and `memoryActions` merge per key. */
  messages?:
    | (Partial<Omit<AiMessageViewMessages, 'toolStates' | 'finishNotices' | 'memoryActions'>> & {
        toolStates?: Partial<Record<AiToolCallState, string>> | undefined;
        finishNotices?: Partial<Record<AiFinishNoticeReason, string>> | undefined;
        memoryActions?: Partial<Record<AiMemoryAction, string>> | undefined;
      })
    | undefined;
}

/** The AiErrorMessage props AiMessageView passes through; it sets `code` and `details` from the part. */
export type AiMessageErrorProps = Partial<Omit<AiErrorMessageProps, 'code' | 'details'>>;

/** Where AiMessageView shows a reply's reasoning and tool calls: in place, or in one trace. */
export type AiMessageActivityVariant = 'parts' | 'trace';

/** The AiPlan props AiMessageView passes through. */
export type AiMessagePlanProps = Partial<Omit<AiPlanProps, 'part' | 'onApprove' | 'onReject'>>;

/** How AiMessageView shows several tool calls waiting for approval. */
export type AiMessageApprovalsVariant = 'stacked' | 'queue';

/** How AiMessageView draws reasoning, tool calls, sources, citations and plans. */
export type AiMessagePartsVariant = 'rich' | 'compact';

const TOOL_ICON: Record<AiToolCallState, ReactNode> = {
  'pending-approval': <WarningGlyph />,
  'awaiting-result': <ClockGlyph />,
  running: <Spinner size="sm" />,
  succeeded: <CheckGlyph />,
  failed: <ErrorGlyph />,
  denied: <CloseGlyph />,
  cancelled: <DashGlyph />,
};

function seconds(ms: number) {
  return Math.max(1, Math.round(ms / 1000));
}

function toolDuration(part: AiToolCallPart): number | null {
  if (!part.startedAt || !part.endedAt) return null;
  const ms = Date.parse(part.endedAt) - Date.parse(part.startedAt);
  return Number.isFinite(ms) && ms >= 0 ? ms : null;
}

function formatSize(bytes: number, locale?: string) {
  const units = ['byte', 'kilobyte', 'megabyte', 'gigabyte'] as const;
  let value = bytes;
  let unit = 0;
  while (value >= 1024 && unit < units.length - 1) {
    value /= 1024;
    unit++;
  }
  return new Intl.NumberFormat(locale, {
    style: 'unit',
    unit: units[unit],
    unitDisplay: 'short',
    maximumFractionDigits: unit === 0 ? 0 : 1,
  }).format(value);
}

function formatTime(iso: string, locale?: string, timeZone?: string) {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return null;
  // 24-hour clocks pad the hour ("09:30"); 12-hour clocks do not ("9:30 AM").
  return new Intl.DateTimeFormat(locale, {
    hour: hourStyle(locale),
    minute: '2-digit',
    ...(timeZone ? { timeZone } : {}),
  }).format(d);
}

const LINK_REL = 'noopener noreferrer nofollow';

function Reasoning({
  part,
  m,
}: {
  part: AiReasoningPart;
  m: Omit<AiMessageViewMessages, 'actions'>;
}) {
  const live = part.state === 'streaming';
  const label = part.redacted
    ? m.reasoningHidden
    : live
      ? m.thinking
      : part.durationMs !== undefined
        ? m.thoughtFor(seconds(part.durationMs))
        : m.thought;
  if (part.redacted || !part.text) {
    return (
      <div
        className="mn-ai-message__reasoning"
        data-state={part.state}
        data-redacted={part.redacted || undefined}
      >
        <span className="mn-ai-message__reasoning-summary" data-static="">
          <BotGlyph className="mn-ai-message__reasoning-icon" />
          {label}
        </span>
      </div>
    );
  }
  return (
    <details className="mn-ai-message__reasoning" data-state={part.state}>
      <summary className="mn-ai-message__reasoning-summary">
        <ChevronRightGlyph className="mn-ai-message__reasoning-chevron" />
        {label}
      </summary>
      <div className="mn-ai-message__reasoning-text" dir="auto">
        {part.text}
      </div>
    </details>
  );
}

function ToolRow({ part, m }: { part: AiToolCallPart; m: Omit<AiMessageViewMessages, 'actions'> }) {
  const ms = toolDuration(part);
  return (
    <div className="mn-ai-message__tool" data-state={part.state}>
      <span className="mn-ai-message__tool-icon" aria-hidden>
        {TOOL_ICON[part.state]}
      </span>
      <code className="mn-ai-message__tool-name">{part.name}</code>
      <span className="mn-ai-message__tool-state">{m.toolStates[part.state]}</span>
      {ms !== null ? (
        <span className="mn-ai-message__tool-duration">{m.duration(seconds(ms))}</span>
      ) : null}
      {part.state === 'failed' && part.error ? (
        <span className="mn-ai-message__tool-error" dir="auto">
          {part.error}
        </span>
      ) : null}
    </div>
  );
}

/** Error parts already announced, so a remount (virtualised thread) does not announce again. */
const announcedErrors = new WeakSet<AiErrorPart>();

function ErrorPart({
  part,
  onRetry,
  onResume,
  resumeLabel,
  extra,
}: {
  part: AiErrorPart;
  extra?: AiMessageErrorProps | undefined;
  onRetry?: () => void;
  onResume?: () => void;
  resumeLabel: string;
}) {
  const [first] = useState(() => !announcedErrors.has(part));
  useEffect(() => {
    announcedErrors.add(part);
  }, [part]);
  return (
    <AiErrorMessage
      {...extra}
      className={cx('mn-ai-message__error', extra?.className)}
      code={part.code}
      details={part.message}
      announce={first && extra?.announce !== false}
      {...(part.retryAfterMs ? { retryAfter: Math.ceil(part.retryAfterMs / 1000) } : {})}
      {...(onRetry ? { onRetry } : {})}
      {...(onResume
        ? {
            actions: (
              <>
                <Button size="sm" className="mn-ai-message__resume" onClick={onResume}>
                  {resumeLabel}
                </Button>
                {extra?.actions}
              </>
            ),
          }
        : {})}
    />
  );
}

function MemoryPart({
  part,
  m,
  onForget,
  onEdit,
}: {
  part: AiMemoryPart;
  m: Omit<AiMessageViewMessages, 'actions'>;
  onForget?: ((id: string) => void) | undefined;
  onEdit?: ((id: string, text: string) => void) | undefined;
}) {
  // Only a memory that was just saved can still be changed from here.
  const saved = part.action === 'write';
  return (
    <AiMemoryChip
      className="mn-ai-message__memory"
      data-action={part.action}
      memory={{ id: part.id, text: part.text || m.memoryForgotten }}
      messages={{ prefix: m.memoryActions[part.action], label: m.memoryLabel }}
      {...(part.scope ? { meta: part.scope } : {})}
      {...(saved && onForget ? { onForget } : {})}
      {...(saved && onEdit ? { onEdit } : {})}
    />
  );
}

function FileChip({ part, locale }: { part: AiFilePart; locale?: string | undefined }) {
  const content = (
    <>
      <FileGlyph className="mn-ai-message__file-icon" />
      <span className="mn-ai-message__file-name">{part.name}</span>
      {part.size !== undefined ? (
        <span className="mn-ai-message__file-size">{formatSize(part.size, locale)}</span>
      ) : null}
    </>
  );
  return part.url && isSafeUrl(part.url) ? (
    <a className="mn-ai-message__file" href={part.url} target="_blank" rel={LINK_REL}>
      {content}
    </a>
  ) : (
    <span className="mn-ai-message__file">{content}</span>
  );
}

function Sources({
  sources,
  idBase,
  heading,
}: {
  sources: AiSourcePart[];
  idBase: string;
  heading: string;
}) {
  const headingId = `${idBase}-sources`;
  return (
    <div className="mn-ai-message__sources">
      <p id={headingId} className="mn-ai-message__sources-heading">
        {heading}
      </p>
      <ol className="mn-ai-message__sources-list" aria-labelledby={headingId}>
        {sources.map((s) => (
          <li key={s.id} id={`${idBase}-source-${s.id}`} className="mn-ai-message__source">
            {s.url && isSafeUrl(s.url) ? (
              <a href={s.url} target="_blank" rel={LINK_REL} className="mn-ai-message__source-link">
                {s.title}
              </a>
            ) : (
              <span className="mn-ai-message__source-title">{s.title}</span>
            )}
            {s.product ? <span className="mn-ai-message__source-meta">{s.product}</span> : null}
          </li>
        ))}
      </ol>
    </div>
  );
}

/**
 * One chat message. Renders the message's parts in order (streaming text,
 * reasoning, tool calls, sources, files, plans, artifacts, generative UI,
 * edit proposals and errors) with the layout for its
 * role: the person's messages as an end-aligned bubble, the assistant's at
 * full width under its avatar and name. Adds the action toolbar, a branch
 * switcher, a timestamp and an inline editor for the person's messages.
 *
 * Memoised: a message whose props are the same objects as last time is not
 * rendered again, so a reply streaming at the end of a thread does not
 * re-render the finished messages above it. Pass stable callbacks.
 */
export const AiMessageView = memo(
  forwardRef<HTMLElement, AiMessageViewProps>(function AiMessageView(
    {
      message,
      agent: agentProp,
      renderPart,
      onOpenArtifact,
      uiRegistry,
      onUiAction,
      getEditHunks,
      announce = true,
      showTimestamp = true,
      locale,
      timeZone,
      showActions = true,
      actionsVisibility = 'hover',
      onCopy,
      onRegenerate,
      onEdit,
      onFeedback,
      onShare,
      onReadAloud,
      moreActions,
      onBranch,
      onRetry,
      onResume,
      onCancelQueued,
      onForgetMemory,
      onEditMemory,
      onApproveTool,
      onDenyTool,
      onAlwaysAllowTool,
      onExpireTool,
      approvalsVariant = 'stacked',
      approvalQueueMessages,
      toolApprovalProps,
      errorMessageProps,
      partsVariant = 'rich',
      toolCallProps,
      toolGroupMin = 3,
      toolGroupProps,
      streamingTextProps,
      activityVariant = 'parts',
      activityOptions,
      activityTraceProps,
      reasoningProps,
      sourceListProps,
      citationProps,
      onOpenSource,
      onApprovePlan,
      onRejectPlan,
      planProps,
      onAnswerQuestion,
      onSkipQuestion,
      questionProps,
      editing = false,
      onEditSubmit,
      onEditCancel,
      messages: messagesProp,
      className,
      ...rest
    },
    ref,
  ) {
    const m: Omit<AiMessageViewMessages, 'actions'> & {
      actions?: Partial<AiMessageActionsMessages> | undefined;
    } = {
      ...DEFAULT_MESSAGES,
      ...messagesProp,
      toolStates: { ...DEFAULT_MESSAGES.toolStates, ...messagesProp?.toolStates },
      finishNotices: { ...DEFAULT_MESSAGES.finishNotices, ...messagesProp?.finishNotices },
      memoryActions: { ...DEFAULT_MESSAGES.memoryActions, ...messagesProp?.memoryActions },
    };
    const idBase = useId();
    const role = message.role;
    const isUser = role === 'user';
    const isAssistant = role === 'assistant';
    const streaming = isStreaming(message);
    const text = messageText(message);
    const agent = message.agent ?? agentProp;
    const name = agent?.name ?? m.assistant;
    const time = showTimestamp ? formatTime(message.createdAt, locale, timeZone) : null;
    const prefix = isUser ? m.youSaid : isAssistant ? m.assistantSaid : m.systemSaid;

    // The reply as a whole is finished: no text streams and no tool call is still going.
    const replyDone =
      !streaming &&
      !message.parts.some(
        (p) =>
          p.type === 'tool-call' &&
          (p.state === 'running' ||
            p.state === 'pending-approval' ||
            p.state === 'awaiting-result'),
      );
    let lastText = -1;
    message.parts.forEach((p, i) => {
      if (p.type === 'text') lastText = i;
    });
    const approvals = Boolean(onApproveTool || onDenyTool);
    const pendingCalls = message.parts.filter(
      (p): p is AiToolCallPart => p.type === 'tool-call' && p.state === 'pending-approval',
    );
    const queueApprovals = approvals && approvalsVariant === 'queue' && pendingCalls.length > 1;

    const sources = message.parts.filter((p): p is AiSourcePart => p.type === 'source');
    const sourceIndex = new Map(sources.map((s, i) => [s.id, i + 1]));
    let sourcesShown = false;
    const rich = partsVariant === 'rich';
    const openSource = onOpenSource
      ? (source: AiSourcePart) => onOpenSource(source, message)
      : undefined;
    const planDecisions = Boolean(onApprovePlan || onRejectPlan);

    const renderDefault = (part: AiPart, index: number): ReactNode => {
      switch (part.type) {
        case 'text':
          return (
            <AiStreamingText
              key={index}
              dir="auto"
              {...streamingTextProps}
              className={cx('mn-ai-message__text', streamingTextProps?.className)}
              text={part.text}
              streaming={part.state === 'streaming'}
              announce={announce}
              announceComplete={index === lastText && replyDone}
            />
          );
        case 'reasoning':
          if (rich)
            return (
              <AiReasoning
                key={index}
                locale={locale}
                {...reasoningProps}
                className={cx('mn-ai-message__thinking', reasoningProps?.className)}
                part={part}
                messages={{
                  thinking: m.thinking,
                  thought: m.thought,
                  reasoningHidden: m.reasoningHidden,
                  // A product's own "Thought for Ns" wording keeps working.
                  ...(messagesProp?.thoughtFor
                    ? {
                        duration: (ms: number) => String(seconds(ms)),
                        thoughtFor: (d: string) => m.thoughtFor(Number(d)),
                      }
                    : {}),
                  ...reasoningProps?.messages,
                }}
              />
            );
          return <Reasoning key={index} part={part} m={m} />;
        case 'tool-call':
          if (part.state === 'pending-approval' && queueApprovals) {
            // One queue stands where the first waiting call is; the rest are inside it.
            if (pendingCalls[0] !== part) return null;
            return (
              <AiToolApprovalQueue
                key="approval-queue"
                className="mn-ai-message__approval-queue"
                parts={pendingCalls}
                approvalProps={{
                  ...toolApprovalProps,
                  className: cx('mn-ai-message__approval', toolApprovalProps?.className),
                  onAlwaysAllow: onAlwaysAllowTool,
                }}
                onApprove={(call, input, detail) =>
                  onApproveTool?.(call.id, input, message, detail)
                }
                onDeny={(call, reason) => onDenyTool?.(call.id, reason, message)}
                onExpire={(call) => onExpireTool?.(call.id, message)}
                messages={approvalQueueMessages}
              />
            );
          }
          if (part.state === 'pending-approval' && approvals)
            return (
              <AiToolApproval
                key={part.id}
                {...toolApprovalProps}
                className={cx('mn-ai-message__approval', toolApprovalProps?.className)}
                part={part}
                {...(part.risk ? { risk: part.risk } : {})}
                onApprove={(input, detail) =>
                  detail
                    ? onApproveTool?.(part.id, input, message, detail)
                    : onApproveTool?.(part.id, input, message)
                }
                onDeny={(reason) => onDenyTool?.(part.id, reason, message)}
                onExpire={() => onExpireTool?.(part.id, message)}
                onAlwaysAllow={onAlwaysAllowTool}
              />
            );
          if (rich)
            return (
              <AiToolCall
                key={part.id}
                announce={announce}
                toolLabels={toolApprovalProps?.toolLabels}
                {...toolCallProps}
                className={cx('mn-ai-message__tool-call', toolCallProps?.className)}
                part={part}
                messages={{
                  ...toolCallProps?.messages,
                  states: { ...m.toolStates, ...toolCallProps?.messages?.states },
                }}
              />
            );
          return <ToolRow key={part.id} part={part} m={m} />;
        case 'source':
          if (sourcesShown) return null;
          sourcesShown = true;
          if (rich)
            return (
              <AiSourceList
                key="sources"
                {...sourceListProps}
                className={cx('mn-ai-message__source-list', sourceListProps?.className)}
                sources={sources}
                onOpen={openSource}
                messages={{ heading: m.sources, ...sourceListProps?.messages }}
              />
            );
          return <Sources key="sources" sources={sources} idBase={idBase} heading={m.sources} />;
        case 'citation': {
          const n = sourceIndex.get(part.sourceId);
          if (n === undefined) return null;
          if (rich) {
            const source = sources[n - 1];
            if (!source) return null;
            return (
              <AiCitation
                key={part.id}
                {...citationProps}
                className={cx('mn-ai-message__cite', citationProps?.className)}
                index={n}
                source={source}
                quote={part.quote}
                onOpen={openSource}
              />
            );
          }
          return (
            <a
              key={part.id}
              className="mn-ai-message__citation"
              href={`#${idBase}-source-${part.sourceId}`}
              aria-label={m.citation(n)}
            >
              {n}
            </a>
          );
        }
        case 'file':
          return <FileChip key={index} part={part} locale={locale} />;
        case 'error':
          return (
            <ErrorPart
              key={index}
              part={part}
              resumeLabel={m.resume}
              extra={
                typeof errorMessageProps === 'function'
                  ? errorMessageProps(part, message)
                  : errorMessageProps
              }
              {...(part.retryable && onRetry ? { onRetry: () => onRetry(message) } : {})}
              {...(part.resumable && onResume ? { onResume: () => onResume(message) } : {})}
            />
          );
        case 'memory':
          return (
            <MemoryPart
              key={`memory-${part.action}-${part.id}`}
              part={part}
              m={m}
              onForget={onForgetMemory ? (id) => onForgetMemory(id, message) : undefined}
              onEdit={onEditMemory ? (id, text) => onEditMemory(id, text, message) : undefined}
            />
          );
        case 'plan':
          if (rich && planDecisions) {
            // A plan whose steps already moved was approved before this render (history).
            const plan = typeof planProps === 'function' ? planProps(part, message) : planProps;
            const decision =
              plan?.decision ??
              part.decision ??
              (part.steps.some((s) => s.state !== 'todo') ? 'approved' : undefined);
            return (
              <AiPlan
                key={part.id ?? index}
                {...plan}
                className={cx('mn-ai-message__plan-card', plan?.className)}
                part={part}
                {...(decision ? { decision } : {})}
                onApprove={(steps) => onApprovePlan?.(steps, part, message)}
                onReject={() => onRejectPlan?.(part, message)}
              />
            );
          }
          // Progress, not a request: without plan handlers the steps are read-only.
          return (
            <AiChainOfSteps
              key={index}
              className="mn-ai-message__plan"
              steps={part.steps.map((step) => ({
                id: step.id,
                label: step.label,
                state: PLAN_STEP_STATE[step.state],
              }))}
              collapsible={false}
              announce={false}
              messages={{ label: m.plan }}
            />
          );
        case 'question':
          return (
            <AiQuestion
              key={part.id}
              readOnly={!onAnswerQuestion}
              {...questionProps}
              className={cx('mn-ai-message__question', questionProps?.className)}
              part={part}
              onAnswer={(answers) => onAnswerQuestion?.(part.id, answers, message)}
              {...(onSkipQuestion ? { onSkip: () => onSkipQuestion(part.id, message) } : {})}
            />
          );
        case 'artifact':
          return onOpenArtifact ? (
            <AiArtifactCard
              key={index}
              className="mn-ai-message__artifact"
              part={part}
              onOpen={(opened) => onOpenArtifact(opened, message)}
            />
          ) : null;
        case 'ui':
          return uiRegistry ? (
            <AiGenerativeUi
              key={index}
              className="mn-ai-message__ui"
              part={part}
              registry={uiRegistry}
              {...(onUiAction
                ? { onAction: (action: AiUiAction) => onUiAction(action, message) }
                : {})}
            />
          ) : null;
        case 'edit-proposal': {
          const hunks = getEditHunks?.(part, message);
          return hunks ? (
            <AiEditProposal
              key={index}
              className="mn-ai-message__edit-proposal"
              part={part}
              hunks={hunks}
            />
          ) : null;
        }
        default:
          return null;
      }
    };

    const customs = message.parts.map((part, index) =>
      renderPart ? renderPart(part, index, message) : undefined,
    );
    // One trace for all of the reply's reasoning and tool calls, where the first of them stood.
    const traced: number[] = [];
    if (rich && activityVariant === 'trace')
      message.parts.forEach((part, index) => {
        if (customs[index] !== undefined) return;
        if (
          part.type === 'reasoning' ||
          (part.type === 'tool-call' && part.state !== 'pending-approval')
        )
          traced.push(index);
      });
    const inTrace = new Set(traced);
    // Runs of tool calls fold into one line; a call that needs a decision stays out.
    const foldable = (part: AiPart, index: number): part is AiToolCallPart =>
      rich &&
      toolGroupMin > 0 &&
      !inTrace.has(index) &&
      part.type === 'tool-call' &&
      customs[index] === undefined &&
      !(part.state === 'pending-approval' && approvals);
    const groupAt = new Map<number, AiToolCallPart[]>();
    const folded = new Set<number>();
    for (let i = 0; i < message.parts.length; i++) {
      const run: AiToolCallPart[] = [];
      let j = i;
      for (; j < message.parts.length; j++) {
        const p = message.parts[j] as AiPart;
        if (!foldable(p, j)) break;
        run.push(p);
      }
      if (run.length >= Math.max(2, toolGroupMin)) {
        groupAt.set(i, run);
        for (let k = i + 1; k < j; k++) folded.add(k);
      }
      if (j > i) i = j - 1;
    }

    const content = message.parts.map((part, index) => {
      const custom = customs[index];
      if (custom !== undefined) return <Fragment key={`custom-${index}`}>{custom}</Fragment>;
      if (inTrace.has(index)) {
        if (traced[0] !== index) return null;
        return (
          <AiActivityTrace
            key="activity"
            announce={announce}
            locale={locale}
            toolLabels={toolApprovalProps?.toolLabels}
            {...activityTraceProps}
            className={cx('mn-ai-message__activity', activityTraceProps?.className)}
            items={aiActivityFromParts(
              traced.map((i) => message.parts[i] as AiPart),
              { toolLabels: toolApprovalProps?.toolLabels, ...activityOptions },
            )}
          />
        );
      }
      if (folded.has(index)) return null;
      const run = groupAt.get(index);
      if (run)
        return (
          <AiToolCallGroup
            key={`tools-${run[0]?.id}`}
            announce={announce}
            {...toolGroupProps}
            className={cx('mn-ai-message__tool-group', toolGroupProps?.className)}
            parts={run}
            toolCallProps={{
              toolLabels: toolApprovalProps?.toolLabels,
              ...toolCallProps,
              messages: {
                ...toolCallProps?.messages,
                states: { ...m.toolStates, ...toolCallProps?.messages?.states },
              },
            }}
          />
        );
      return renderDefault(part, index);
    });

    // A citation belongs to the last text before it, even with other parts in
    // between: the markers join that text's last line.
    const cites = new Map<number, ReactNode[]>();
    const moved = new Set<number>();
    let citedText = -1;
    message.parts.forEach((part, i) => {
      if (part.type === 'text' && customs[i] === undefined) citedText = i;
      else if (part.type === 'citation' && content[i] !== null && citedText >= 0) {
        cites.set(citedText, [...(cites.get(citedText) ?? []), content[i]]);
        moved.add(i);
      }
    });
    const flow = content.flatMap((node, i) => {
      if (moved.has(i)) return [];
      const markers = cites.get(i);
      if (!markers) return [node];
      return [
        <div key={`cited-${i}`} className="mn-ai-message__cited">
          {node}
          {markers}
        </div>,
      ];
    });

    const branch = message.branch && message.branch.count > 1 ? message.branch : undefined;

    const copyHandler =
      onCopy === false
        ? undefined
        : (value: string) => (onCopy ? onCopy(value, message) : writeToClipboard(value));

    const queued = isUser && message.queued === true;
    const toolbar =
      showActions && !editing && !streaming && !queued ? (
        <AiMessageActions
          className="mn-ai-message__actions"
          visibility={actionsVisibility}
          messageText={text}
          onCopy={text ? copyHandler : undefined}
          onRegenerate={isAssistant && onRegenerate ? () => onRegenerate(message) : undefined}
          onEdit={isUser && onEdit ? () => onEdit(message) : undefined}
          feedback={message.feedback}
          onFeedback={isAssistant && onFeedback ? (f) => onFeedback(f, message) : undefined}
          onShare={onShare ? () => onShare(message) : undefined}
          onReadAloud={isAssistant && onReadAloud ? (s) => onReadAloud(s, message) : undefined}
          more={moreActions}
          messages={m.actions}
        />
      ) : null;

    const switcher = branch ? (
      <AiMessageBranch
        index={branch.index}
        count={branch.count}
        onChange={(index) => onBranch?.(index, message)}
        messages={{
          label: m.versions,
          previous: m.previousVersion,
          next: m.nextVersion,
          position: m.versionOf,
        }}
      />
    ) : null;

    const timestamp = time ? (
      <time className="mn-ai-message__time" dateTime={message.createdAt}>
        {time}
      </time>
    ) : null;

    return (
      <article
        ref={ref}
        {...rest}
        className={cx('mn-ai-message', className)}
        data-role={role}
        data-streaming={streaming || undefined}
        data-editing={editing || undefined}
        data-queued={queued || undefined}
        // AiStreamingText keeps its own live region outside its busy content, so
        // the article is only marked busy when that region is off (the thread
        // announces instead); otherwise aria-busy would silence it.
        aria-busy={(streaming && !announce) || undefined}
      >
        {isAssistant ? (
          <header className="mn-ai-message__header">
            <span className="mn-ai-message__avatar">
              <Avatar
                name={name}
                src={agent?.avatar ?? null}
                size="sm"
                decorative
                fallback="icon"
                icon={<BotGlyph />}
              />
            </span>
            <span className="mn-ai-message__name">{name}</span>
            {agent?.role ? <span className="mn-ai-message__agent-role">{agent.role}</span> : null}
            {timestamp}
          </header>
        ) : null}
        {isUser && editing ? (
          <EditForm
            initial={text}
            m={m}
            onSubmit={(value) => onEditSubmit?.(value, message)}
            onCancel={() => onEditCancel?.(message)}
          />
        ) : (
          <div className="mn-ai-message__body">
            <span className="mn-visually-hidden">{prefix} </span>
            {flow}
            {isAssistant && replyDone && isAiFinishNoticeReason(message.finishReason) ? (
              <p className="mn-ai-message__finish" data-reason={message.finishReason}>
                <WarningGlyph className="mn-ai-message__finish-icon" aria-hidden />
                {m.finishNotices[message.finishReason]}
              </p>
            ) : null}
          </div>
        )}
        {queued ? (
          <p className="mn-ai-message__queued">
            <ClockGlyph className="mn-ai-message__queued-icon" aria-hidden />
            <span className="mn-ai-message__queued-text">{m.queued}</span>
            {onCancelQueued ? (
              <Button
                size="sm"
                variant="ghost"
                className="mn-ai-message__queued-cancel"
                onClick={() => onCancelQueued(message)}
              >
                {m.cancelQueued}
              </Button>
            ) : null}
          </p>
        ) : null}
        {(!isAssistant && timestamp) || switcher || toolbar ? (
          <div className="mn-ai-message__footer">
            {!isAssistant ? timestamp : null}
            {switcher}
            {toolbar}
          </div>
        ) : null}
      </article>
    );
  }),
);

function EditForm({
  initial,
  m,
  onSubmit,
  onCancel,
}: {
  initial: string;
  m: Omit<AiMessageViewMessages, 'actions'>;
  onSubmit: (text: string) => void;
  onCancel: () => void;
}) {
  const [value, setValue] = useState(initial);
  const ref = useRef<HTMLTextAreaElement>(null);
  const hintId = useId();
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    el.focus();
    el.setSelectionRange(el.value.length, el.value.length);
  }, []);
  const save = () => {
    const next = value.trim();
    if (next) onSubmit(next);
  };
  const onKeyDown = (e: ReactKeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Escape') {
      e.preventDefault();
      // Keep Escape from also stopping a reply in the surrounding thread.
      e.stopPropagation();
      onCancel();
    } else if (e.key === 'Enter' && !e.shiftKey && !e.nativeEvent.isComposing) {
      e.preventDefault();
      save();
    }
  };
  return (
    <div className="mn-ai-message__edit">
      <textarea
        ref={ref}
        className="mn-ai-message__edit-input"
        dir="auto"
        aria-label={m.editLabel}
        aria-describedby={hintId}
        value={value}
        rows={Math.min(8, Math.max(2, value.split('\n').length))}
        onChange={(e) => setValue(e.target.value)}
        onKeyDown={onKeyDown}
      />
      <p id={hintId} className="mn-ai-message__edit-hint">
        {m.editHint}
      </p>
      <div className="mn-ai-message__edit-actions">
        <Button size="sm" onClick={onCancel}>
          {m.cancel}
        </Button>
        <Button size="sm" variant="primary" disabled={!value.trim()} onClick={save}>
          {m.save}
        </Button>
      </div>
    </div>
  );
}
