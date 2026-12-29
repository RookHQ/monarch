'use client';

import {
  forwardRef,
  useCallback,
  useEffect,
  useId,
  useRef,
  useState,
  type HTMLAttributes,
  type ReactNode,
  type Ref,
} from 'react';
import { cx } from '../../../internal/cx.js';
import { isApplePlatform } from '../../../internal/platform.js';
import {
  CheckGlyph,
  ClockGlyph,
  CloseGlyph,
  DashGlyph,
  ErrorGlyph,
  HelpGlyph,
  WarningGlyph,
} from '../../../internal/icons.js';
import { Button } from '../../actions/button/index.js';
import { Badge } from '../../data-display/badge/index.js';
import { Checkbox } from '../../forms/checkbox/index.js';
import { Field, FieldError, FieldLabel } from '../../forms/form-field/index.js';
import { RadioGroup } from '../../forms/radio-group/index.js';
import { Textarea } from '../../forms/text-field/index.js';
import type {
  AiToolApprovalOutcome,
  AiToolApprovalScope,
  AiToolCallPart,
} from '../ai-conversation/index.js';
import { formatToolValue, toolLabel } from '../ai-tool-call/index.js';

/** How much harm approving can do. `destructive` cannot be undone. */
export type AiToolRisk = 'low' | 'medium' | 'high' | 'destructive';

/** Every user-visible string in AiToolApproval. */
export interface AiToolApprovalMessages {
  /** Small label above the title. Default "Approval needed". */
  eyebrow: string;
  /** The risk badge text per risk. */
  risks: Record<AiToolRisk, string>;
  /**
   * The consequence line shown for `high` and `destructive` risk when no
   * `consequence` prop is given. Empty strings show nothing.
   */
  consequences: Record<AiToolRisk, string>;
  /** Heading of the arguments list. Default "Details". */
  arguments: string;
  /** Shown when the call has no arguments. Default "No arguments." */
  noArguments: string;
  /** Stands in for an argument that has no value. Default "—". */
  emptyValue: string;
  approve: string;
  deny: string;
  /** Opens the JSON editor. Default "Edit arguments". */
  editArguments: string;
  /** Closes the JSON editor and drops the edits. Default "Discard edits". */
  discardEdits: string;
  /** Label of the JSON editor. Default "Arguments (JSON)". */
  argumentsJson: string;
  /** Shown when the edited arguments are not valid JSON. */
  invalidJson: string;
  /** Opens the reason field. Default "Add a reason". */
  addReason: string;
  /** Label of the reason field. Default "Reason (optional)". */
  reason: string;
  /** Label of the always-allow checkbox. Default "Always allow this tool". */
  alwaysAllow: string;
  /** Shown once the call is approved. Default "Approved". */
  approved: string;
  /** Shown once the call is denied. Default "Denied". */
  denied: string;
  /** Shown when the reply stopped before anyone decided. Default "Cancelled". */
  cancelled: string;
  /** Announced assertively when the card appears. */
  announce: (title: string) => string;
  /** Shown once the deadline passed before anyone decided. Default "Expired". */
  expired: string;
  /** Asks for a new request once nobody decided in time. Default "Ask again". */
  askAgain: string;
  /** Shown when the service stopped waiting for a decision. Default "Timed out". */
  timedOut: string;
  /** Shown when the decision could not be carried out. Default "Couldn’t be completed". */
  failed: string;
  /** Explains each of those three outcomes under it. Empty strings show nothing. */
  outcomeDetails: Record<AiToolApprovalOutcome, string>;
  /** The visible countdown, e.g. "Expires in 0:42". `time` is already formatted. */
  expiresIn: (time: string) => string;
  /** Formats the time left. Default `m:ss`, or `h:mm:ss` from an hour up. */
  timeLeft: (seconds: number) => string;
  /**
   * Announced politely at a few moments only (one minute, 30 and 10 seconds
   * left), never every second. Default "Expires in 30 seconds".
   */
  expiresSoon: (seconds: number) => string;
  /** Label of the scope choice. Default "Allow". */
  scope: string;
  /** The scope choices. */
  scopes: Record<AiToolApprovalScope, string>;
  /** Help text of each scope choice. Empty strings show nothing. */
  scopeDescriptions: Record<AiToolApprovalScope, string>;
  /** Visible hint of the approve shortcut; `keys` is "Ctrl+Enter" or "⌘ Enter". */
  shortcutHint: (keys: string) => string;
}

export const AI_TOOL_APPROVAL_MESSAGES: AiToolApprovalMessages = {
  eyebrow: 'Approval needed',
  risks: {
    low: 'Low risk',
    medium: 'Medium risk',
    high: 'High risk',
    destructive: 'Can’t be undone',
  },
  consequences: {
    low: '',
    medium: '',
    high: '',
    destructive: 'This can’t be undone once it runs.',
  },
  arguments: 'Details',
  noArguments: 'No arguments.',
  emptyValue: '—',
  approve: 'Approve',
  deny: 'Deny',
  editArguments: 'Edit arguments',
  discardEdits: 'Discard edits',
  argumentsJson: 'Arguments (JSON)',
  invalidJson: 'Fix the JSON before approving.',
  addReason: 'Add a reason',
  reason: 'Reason (optional)',
  alwaysAllow: 'Always allow this tool',
  approved: 'Approved',
  denied: 'Denied',
  cancelled: 'Cancelled',
  announce: (title) => `Approval needed: ${title}`,
  expired: 'Expired',
  askAgain: 'Ask again',
  timedOut: 'Timed out',
  failed: 'Couldn’t be completed',
  outcomeDetails: {
    expired: 'Nobody decided in time, so nothing ran. Ask again to get a new request.',
    'timed-out': 'The assistant stopped waiting for a decision, so nothing ran.',
    failed: 'The decision couldn’t be carried out. Nothing more will run from this request.',
  },
  expiresIn: (time) => `Expires in ${time}`,
  timeLeft: (seconds) => {
    const h = Math.floor(seconds / 3600);
    const m = Math.floor((seconds % 3600) / 60);
    const s = String(seconds % 60).padStart(2, '0');
    return h > 0 ? `${h}:${String(m).padStart(2, '0')}:${s}` : `${m}:${s}`;
  },
  expiresSoon: (seconds) =>
    seconds >= 60 ? 'Expires in 1 minute' : `Expires in ${seconds} seconds`,
  scope: 'Allow',
  scopes: {
    once: 'Just this once',
    session: 'For this session',
    always: 'Always',
  },
  scopeDescriptions: { once: '', session: '', always: '' },
  shortcutHint: (keys) => `${keys} to approve`,
};

/** Seconds left at which the countdown is announced. */
const ANNOUNCE_AT = [60, 30, 10] as const;

/** What AiToolApproval passes to `onApprove` besides the input. */
export interface AiToolApprovalDetail {
  /** How long the approval holds. Only set when `scopes` is used. */
  scope: AiToolApprovalScope;
}

function toTime(value: string | number | Date | undefined): number | null {
  if (value === undefined) return null;
  const t =
    value instanceof Date ? value.getTime() : typeof value === 'number' ? value : Date.parse(value);
  return Number.isFinite(t) ? t : null;
}

/** Whole seconds until `deadline` (0 once passed, `null` without one); ticks every second. */
function useSecondsLeft(deadline: number | null, running: boolean): number | null {
  const read = () =>
    deadline === null ? null : Math.max(0, Math.ceil((deadline - Date.now()) / 1000));
  // Empty until mounted: the server and the browser read different clocks.
  const [left, setLeft] = useState<number | null>(null);
  useEffect(() => {
    setLeft(read());
    if (deadline === null || !running) return;
    const id = setInterval(() => {
      const next = read();
      setLeft(next);
      if (next === 0) clearInterval(id);
    }, 1000);
    return () => clearInterval(id);
    // eslint-disable-next-line react-hooks/exhaustive-deps -- `read` only depends on the deadline.
  }, [deadline, running]);
  return left;
}

const RISK_TONE = {
  low: 'neutral',
  medium: 'warning',
  high: 'warning',
  destructive: 'danger',
} as const;

/** One thing the assistant points to when it explains why it asks. */
export interface AiToolApprovalEvidence {
  id: string;
  /** What it says, e.g. a line of the message. */
  text: ReactNode;
  /** Where it is from, e.g. "Support, Tuesday". */
  source?: ReactNode;
}

export interface AiToolApprovalProps extends Omit<
  HTMLAttributes<HTMLDivElement>,
  'title' | 'part'
> {
  /** The tool call waiting for a decision (`state: 'pending-approval'`). */
  part: AiToolCallPart;
  /**
   * Called when the person approves. `input` is set only when they edited the
   * arguments, so `approveTool(part.id, input)` passes it straight on. With
   * `scopes`, `detail.scope` says how long the approval holds.
   */
  onApprove: (input?: unknown, detail?: AiToolApprovalDetail) => void;
  /** Called when the person denies, with the reason they typed, if any. */
  onDeny: (reason?: string) => void;
  /**
   * Shows "Always allow this tool". When ticked, it is called with the tool
   * name just before `onApprove`. Never offered for `destructive` risk.
   */
  onAlwaysAllow?: ((toolName: string) => void) | undefined;
  /**
   * How much harm approving can do. `destructive` uses the danger tone, shows
   * the consequence line and puts focus on Deny, never on Approve. Default `medium`.
   */
  risk?: AiToolRisk;
  /**
   * The title in plain words, e.g. "Send email to 3 people" or
   * "Delete 12 records". Default: the tool's label.
   */
  describe?: ((part: AiToolCallPart) => ReactNode | undefined) | undefined;
  /** What happens if this is approved. Default: `messages.consequences[risk]`. */
  consequence?: ReactNode;
  /**
   * Why the assistant asks, in a sentence, under the title: "Three people
   * asked about late refunds this week. I can’t see payments yet."
   */
  description?: ReactNode;
  /**
   * What the reason rests on, as a short list under the description, e.g. the
   * messages it read. Keep it to two or three.
   */
  evidence?: readonly AiToolApprovalEvidence[] | undefined;
  /** Display names per tool name; unlisted tools get a humanized name. */
  toolLabels?: Readonly<Record<string, string>> | undefined;
  /** Labels for argument keys, e.g. `{ to: 'Recipients' }`. Unlisted keys are humanized. */
  argumentLabels?: Readonly<Record<string, string>> | undefined;
  /** Offers "Edit arguments". Default true. */
  editable?: boolean;
  /**
   * Shows the arguments section. Pass false for a plain confirmation that
   * only asks the question in `describe`; the JSON editor goes with it.
   * Default true.
   */
  showArguments?: boolean;
  /** Offers "Add a reason" for a denial. Default true. */
  allowReason?: boolean;
  /** Shows the risk badge. Default true. */
  showRisk?: boolean;
  /**
   * Until when the person can decide: an ISO 8601 string, epoch milliseconds
   * or a Date. Default: `part.approvalExpiresAt`. The card counts down to it,
   * then becomes `expired` and can no longer be approved.
   */
  expiresAt?: string | number | Date | undefined;
  /** Called once when the countdown reaches zero, e.g. `conversation.expireTool(part.id)`. */
  onExpire?: (() => void) | undefined;
  /**
   * Shows "Ask again" once the request expired, timed out or failed, so there
   * is always one way forward. Send a new request (a new `part.id`) from it.
   */
  onAskAgain?: ((part: AiToolCallPart) => void) | undefined;
  /**
   * How the approval ended when nobody decided. Default:
   * `part.approvalOutcome`. The card shows it and offers no buttons.
   */
  outcome?: AiToolApprovalOutcome | undefined;
  /**
   * Offers a choice of how long the approval holds, in this order, e.g.
   * `['once', 'session', 'always']`; it replaces the "Always allow"
   * checkbox. The first is selected. Never offered for `destructive` risk,
   * which is always `once`.
   */
  scopes?: readonly AiToolApprovalScope[] | undefined;
  /**
   * Lets Ctrl+Enter (⌘ Enter on a Mac) approve while focus is in the card,
   * and shows the hint. Only for `low` and `medium` risk: `high` and
   * `destructive` calls never have an approve shortcut. Default false.
   */
  approveShortcut?: boolean;
  /** Extra content at the end of the header, e.g. a queue position. */
  headerEnd?: ReactNode;
  /**
   * Moves focus into the card when it appears: to Deny for `high` and
   * `destructive`, to Approve otherwise. Default false (focus is never taken
   * unless you ask).
   */
  focusOnMount?: boolean;
  /** Replaces any of the English strings. The per-risk, per-outcome and per-scope maps merge per key. */
  messages?: Partial<
    Omit<
      AiToolApprovalMessages,
      'risks' | 'consequences' | 'outcomeDetails' | 'scopes' | 'scopeDescriptions'
    >
  > & {
    risks?: Partial<Record<AiToolRisk, string>>;
    consequences?: Partial<Record<AiToolRisk, string>>;
    outcomeDetails?: Partial<Record<AiToolApprovalOutcome, string>>;
    scopes?: Partial<Record<AiToolApprovalScope, string>>;
    scopeDescriptions?: Partial<Record<AiToolApprovalScope, string>>;
  };
}

function humanizeKey(key: string): string {
  const words = key
    .replace(/([a-z0-9])([A-Z])/g, '$1 $2')
    .replace(/[_\-.]+/g, ' ')
    .trim()
    .toLowerCase();
  return words ? words.charAt(0).toUpperCase() + words.slice(1) : key;
}

function readable(value: unknown, empty: string): string {
  if (value === null || value === undefined) return empty;
  if (typeof value === 'string') return value;
  if (typeof value === 'number' || typeof value === 'boolean' || typeof value === 'bigint')
    return String(value);
  if (
    Array.isArray(value) &&
    value.every((v) => v === null || ['string', 'number', 'boolean'].includes(typeof v))
  )
    return value.map((v) => String(v)).join(', ');
  return formatToolValue(value).text;
}

function textOf(node: ReactNode): string {
  if (node === null || node === undefined || typeof node === 'boolean') return '';
  if (typeof node === 'string' || typeof node === 'number') return String(node);
  if (Array.isArray(node)) return node.map(textOf).join('');
  return '';
}

/** True on Apple platforms, read after mount so server and client render the same first. */
function usePlatformIsMac(): boolean {
  const [mac, setMac] = useState(false);
  useEffect(() => {
    setMac(isApplePlatform());
  }, []);
  return mac;
}

function setRefs<T>(value: T, ...refs: (Ref<T> | undefined)[]) {
  for (const r of refs) {
    if (typeof r === 'function') r(value);
    else if (r) (r as { current: T }).current = value;
  }
}

/**
 * The approval gate for a tool call the assistant wants to run ("Send email
 * to 3 people", "Delete 12 records"): what it will do, its arguments as
 * readable key/value pairs, the risk, and Approve / Deny. People can edit the
 * arguments as JSON before approving, give a reason when denying and, when
 * offered, always allow the tool. Destructive calls use the danger tone, state
 * the consequence and never put focus on Approve. Announced assertively when
 * it appears.
 */
export const AiToolApproval = forwardRef<HTMLDivElement, AiToolApprovalProps>(
  function AiToolApproval(
    {
      part,
      onApprove,
      onDeny,
      onAlwaysAllow,
      risk = 'medium',
      describe,
      consequence,
      description,
      evidence,
      toolLabels,
      argumentLabels,
      editable: editableProp = true,
      showArguments = true,
      allowReason = true,
      showRisk = true,
      expiresAt,
      onExpire,
      onAskAgain,
      outcome: outcomeProp,
      scopes,
      approveShortcut = false,
      headerEnd,
      onKeyDown,
      focusOnMount = false,
      messages: messagesProp,
      className,
      ...rest
    },
    ref,
  ) {
    const messages: AiToolApprovalMessages = {
      ...AI_TOOL_APPROVAL_MESSAGES,
      ...messagesProp,
      risks: { ...AI_TOOL_APPROVAL_MESSAGES.risks, ...messagesProp?.risks },
      consequences: { ...AI_TOOL_APPROVAL_MESSAGES.consequences, ...messagesProp?.consequences },
      outcomeDetails: {
        ...AI_TOOL_APPROVAL_MESSAGES.outcomeDetails,
        ...messagesProp?.outcomeDetails,
      },
      scopes: { ...AI_TOOL_APPROVAL_MESSAGES.scopes, ...messagesProp?.scopes },
      scopeDescriptions: {
        ...AI_TOOL_APPROVAL_MESSAGES.scopeDescriptions,
        ...messagesProp?.scopeDescriptions,
      },
    };
    const id = useId();
    const titleId = `${id}-title`;
    const consequenceId = `${id}-consequence`;
    const descriptionId = `${id}-description`;
    const rootRef = useRef<HTMLDivElement | null>(null);
    const denyRef = useRef<HTMLButtonElement>(null);
    const approveRef = useRef<HTMLButtonElement>(null);
    const jsonRef = useRef<HTMLTextAreaElement>(null);

    const label = toolLabel(part.name, toolLabels);
    const title = describe?.(part) ?? label;
    const titleText = textOf(title) || label;
    const cautious = risk === 'high' || risk === 'destructive';
    // Without the arguments on screen there is nothing to edit.
    const editable = editableProp && showArguments;
    const consequenceText = consequence ?? (messages.consequences[risk] || null);
    const pending = part.state === 'pending-approval';
    const [decision, setDecision] = useState<'approved' | 'denied' | 'expired' | null>(null);
    const ended = outcomeProp ?? part.approvalOutcome;
    const resolved = !pending || decision !== null || ended !== undefined;
    const outcome: 'approved' | 'denied' | 'cancelled' | AiToolApprovalOutcome =
      ended ??
      decision ??
      (part.state === 'denied' ? 'denied' : part.state === 'cancelled' ? 'cancelled' : 'approved');

    const unanswered =
      resolved && (outcome === 'expired' || outcome === 'timed-out' || outcome === 'failed')
        ? outcome
        : null;

    // The deadline: a visible countdown, announced at a few moments only.
    const deadline = toTime(expiresAt ?? part.approvalExpiresAt);
    const left = useSecondsLeft(deadline, !resolved);
    const [soon, setSoon] = useState('');
    const announcedAt = useRef<number | null>(null);
    useEffect(() => {
      if (left === null || resolved) return;
      if (left === 0) {
        rememberFocus();
        setDecision('expired');
        onExpire?.();
        return;
      }
      const mark = ANNOUNCE_AT.find((s) => left <= s && left > s - 5);
      if (mark !== undefined && announcedAt.current !== mark) {
        announcedAt.current = mark;
        setSoon(messages.expiresSoon(mark));
      }
      // eslint-disable-next-line react-hooks/exhaustive-deps -- driven by the clock only.
    }, [left, resolved]);

    const offerScopes =
      scopes !== undefined && scopes.length > 0 && risk !== 'destructive' ? scopes : null;
    const [scope, setScope] = useState<AiToolApprovalScope>(offerScopes?.[0] ?? 'once');
    // A shortcut never approves a call that can do real harm.
    const shortcut = approveShortcut && (risk === 'low' || risk === 'medium');
    const mac = usePlatformIsMac();

    const original = formatToolValue(part.input ?? {}).text;
    const [editing, setEditing] = useState(false);
    const [json, setJson] = useState(original);
    const [jsonError, setJsonError] = useState(false);
    const [reasonOpen, setReasonOpen] = useState(false);
    const [reason, setReason] = useState('');
    const [always, setAlways] = useState(false);
    const offerAlways = Boolean(onAlwaysAllow) && risk !== 'destructive' && !offerScopes;

    // A new call resets the local decision.
    useEffect(() => {
      setDecision(null);
      setEditing(false);
      setJson(formatToolValue(part.input ?? {}).text);
      setJsonError(false);
      setReasonOpen(false);
      setReason('');
      setAlways(false);
      setScope(offerScopes?.[0] ?? 'once');
      setSoon('');
      announcedAt.current = null;
      // eslint-disable-next-line react-hooks/exhaustive-deps -- reset per call id only.
    }, [part.id]);

    // Announce assertively once the card is on screen (an alert present at
    // mount is not reliably read).
    const [announcement, setAnnouncement] = useState('');
    useEffect(() => {
      if (pending) setAnnouncement(messages.announce(titleText));
      // eslint-disable-next-line react-hooks/exhaustive-deps -- once per call.
    }, [part.id]);

    useEffect(() => {
      if (!focusOnMount || !pending) return;
      (cautious ? denyRef.current : approveRef.current)?.focus();
      // eslint-disable-next-line react-hooks/exhaustive-deps -- only when the card appears.
    }, [part.id]);

    // When the buttons go away, keep focus in the card instead of dropping it on the body.
    const refocus = useRef(false);
    const rememberFocus = () => {
      refocus.current =
        typeof document !== 'undefined' &&
        Boolean(rootRef.current?.contains(document.activeElement));
    };
    useEffect(() => {
      if (resolved && refocus.current) {
        refocus.current = false;
        rootRef.current?.focus();
      }
    }, [resolved]);

    const jsonOpened = useRef(false);
    useEffect(() => {
      if (editing && jsonOpened.current) jsonRef.current?.focus();
      jsonOpened.current = false;
    }, [editing]);
    const reasonRef = useRef<HTMLTextAreaElement>(null);
    useEffect(() => {
      if (reasonOpen) reasonRef.current?.focus();
    }, [reasonOpen]);

    const approve = useCallback(() => {
      if (resolved) return;
      let input: unknown;
      if (editing && json.trim() !== original.trim()) {
        try {
          input = JSON.parse(json);
        } catch {
          setJsonError(true);
          jsonRef.current?.focus();
          return;
        }
      }
      if ((always && offerAlways) || (offerScopes && scope === 'always'))
        onAlwaysAllow?.(part.name);
      rememberFocus();
      setDecision('approved');
      if (offerScopes) onApprove(input, { scope });
      else if (input !== undefined) onApprove(input);
      else onApprove();
    }, [
      resolved,
      editing,
      json,
      original,
      always,
      offerAlways,
      offerScopes,
      scope,
      onAlwaysAllow,
      onApprove,
      part.name,
    ]);

    const deny = useCallback(() => {
      if (resolved) return;
      const why = reason.trim();
      rememberFocus();
      setDecision('denied');
      if (why) onDeny(why);
      else onDeny();
    }, [resolved, reason, onDeny]);

    const args =
      part.input && typeof part.input === 'object' && !Array.isArray(part.input)
        ? Object.entries(part.input as Record<string, unknown>)
        : null;

    return (
      // The key handler is a shortcut for the Approve button inside, which stays the real control.
      // eslint-disable-next-line jsx-a11y/no-noninteractive-element-interactions
      <div
        ref={(node) => setRefs(node, ref, rootRef)}
        role="group"
        aria-labelledby={titleId}
        aria-describedby={
          cx(
            description ? descriptionId : null,
            consequenceText && !resolved ? consequenceId : null,
          ) || undefined
        }
        tabIndex={resolved ? -1 : undefined}
        {...rest}
        onKeyDown={(e) => {
          onKeyDown?.(e);
          if (
            shortcut &&
            !e.defaultPrevented &&
            e.key === 'Enter' &&
            (e.metaKey || e.ctrlKey) &&
            !e.nativeEvent.isComposing
          ) {
            e.preventDefault();
            approve();
          }
        }}
        className={cx('mn-ai-tool-approval', className)}
        data-risk={risk}
        data-state={resolved ? outcome : 'pending'}
      >
        <div
          className="mn-ai-tool-approval__header"
          data-eyebrow={resolved || messages.eyebrow ? '' : undefined}
        >
          {resolved ? null : (
            <span className="mn-ai-tool-approval__icon" aria-hidden>
              {risk === 'low' ? <HelpGlyph /> : <WarningGlyph />}
            </span>
          )}
          <div className="mn-ai-tool-approval__heading">
            {/* Once it is over, how it ended takes the place of "Approval needed". */}
            {resolved ? (
              <p className="mn-ai-tool-approval__outcome" data-outcome={outcome}>
                <span className="mn-ai-tool-approval__outcome-icon" aria-hidden>
                  {outcome === 'approved' ? (
                    <CheckGlyph />
                  ) : outcome === 'denied' ? (
                    <CloseGlyph />
                  ) : outcome === 'expired' || outcome === 'timed-out' ? (
                    <ClockGlyph />
                  ) : outcome === 'failed' ? (
                    <ErrorGlyph />
                  ) : (
                    <DashGlyph />
                  )}
                </span>
                {outcome === 'timed-out' ? messages.timedOut : messages[outcome]}
              </p>
            ) : messages.eyebrow ? (
              <p className="mn-ai-tool-approval__eyebrow">{messages.eyebrow}</p>
            ) : null}
            <p id={titleId} className="mn-ai-tool-approval__title">
              {title}
            </p>
          </div>
          {showRisk && !resolved && messages.risks[risk] ? (
            <Badge className="mn-ai-tool-approval__risk" tone={RISK_TONE[risk]} size="sm">
              {messages.risks[risk]}
            </Badge>
          ) : null}
          {headerEnd}
        </div>

        {deadline !== null && !resolved && left !== null ? (
          <p className="mn-ai-tool-approval__expiry" data-urgent={left <= 10 || undefined}>
            <ClockGlyph className="mn-ai-tool-approval__expiry-icon" />
            {/* A timer is not live: reading every second would drown everything else. */}
            <span role="timer" aria-live="off">
              {messages.expiresIn(messages.timeLeft(left))}
            </span>
          </p>
        ) : null}

        {description ? (
          <p id={descriptionId} className="mn-ai-tool-approval__description" dir="auto">
            {description}
          </p>
        ) : null}
        {evidence?.length ? (
          <ul className="mn-ai-tool-approval__evidence">
            {evidence.map((item) => (
              <li key={item.id} className="mn-ai-tool-approval__evidence-item">
                <span className="mn-ai-tool-approval__evidence-text" dir="auto">
                  {item.text}
                </span>
                {item.source ? (
                  <span className="mn-ai-tool-approval__evidence-source">{item.source}</span>
                ) : null}
              </li>
            ))}
          </ul>
        ) : null}

        {consequenceText && !resolved ? (
          <p id={consequenceId} className="mn-ai-tool-approval__consequence">
            <WarningGlyph className="mn-ai-tool-approval__consequence-icon" />
            <span>{consequenceText}</span>
          </p>
        ) : null}

        {showArguments ? (
          <div className="mn-ai-tool-approval__args">
            <p className="mn-ai-tool-approval__args-label">{messages.arguments}</p>
            {args && args.length ? (
              <dl className="mn-ai-tool-approval__list">
                {args.map(([key, value]) => (
                  <div key={key} className="mn-ai-tool-approval__row">
                    <dt className="mn-ai-tool-approval__key">
                      {argumentLabels?.[key] ?? humanizeKey(key)}
                    </dt>
                    <dd className="mn-ai-tool-approval__value" dir="auto">
                      {readable(value, messages.emptyValue)}
                    </dd>
                  </div>
                ))}
              </dl>
            ) : args || part.input === undefined || part.input === null ? (
              <p className="mn-ai-tool-approval__empty">{messages.noArguments}</p>
            ) : (
              <pre className="mn-ai-tool-approval__raw" dir="auto">
                {readable(part.input, messages.emptyValue)}
              </pre>
            )}
          </div>
        ) : null}

        {resolved ? (
          unanswered ? (
            <div className="mn-ai-tool-approval__result">
              <div className="mn-ai-tool-approval__outcome-text">
                {messages.outcomeDetails[unanswered] ? (
                  <p className="mn-ai-tool-approval__outcome-detail">
                    {messages.outcomeDetails[unanswered]}
                  </p>
                ) : null}
                {unanswered === 'failed' && part.error ? (
                  <p className="mn-ai-tool-approval__outcome-detail" dir="auto">
                    {part.error}
                  </p>
                ) : null}
              </div>
              {onAskAgain ? (
                <Button
                  size="sm"
                  variant="secondary"
                  className="mn-ai-tool-approval__ask-again"
                  onClick={() => onAskAgain(part)}
                >
                  {messages.askAgain}
                </Button>
              ) : null}
            </div>
          ) : null
        ) : (
          <>
            {editing ? (
              <Field className="mn-ai-tool-approval__editor" invalid={jsonError}>
                <FieldLabel>{messages.argumentsJson}</FieldLabel>
                <Textarea
                  ref={jsonRef}
                  className="mn-ai-tool-approval__json"
                  value={json}
                  rows={Math.min(12, Math.max(3, json.split('\n').length))}
                  spellCheck={false}
                  onChange={(e) => {
                    setJson(e.target.value);
                    if (jsonError) setJsonError(false);
                  }}
                />
                {jsonError ? <FieldError>{messages.invalidJson}</FieldError> : null}
              </Field>
            ) : null}

            {reasonOpen ? (
              <Field className="mn-ai-tool-approval__reason">
                <FieldLabel>{messages.reason}</FieldLabel>
                <Textarea
                  ref={reasonRef}
                  rows={2}
                  value={reason}
                  onChange={(e) => setReason(e.target.value)}
                />
              </Field>
            ) : null}

            {offerAlways ? (
              <Checkbox
                className="mn-ai-tool-approval__always"
                label={messages.alwaysAllow}
                checked={always}
                onCheckedChange={(v) => setAlways(v === true)}
              />
            ) : null}

            {offerScopes && offerScopes.length > 1 ? (
              <RadioGroup
                className="mn-ai-tool-approval__scope"
                label={messages.scope}
                orientation="horizontal"
                value={scope}
                onValueChange={(v) => setScope(v as AiToolApprovalScope)}
                options={offerScopes.map((s) => ({
                  value: s,
                  label: messages.scopes[s],
                  ...(messages.scopeDescriptions[s]
                    ? { description: messages.scopeDescriptions[s] }
                    : {}),
                }))}
              />
            ) : null}

            <div className="mn-ai-tool-approval__actions">
              <div className="mn-ai-tool-approval__secondary">
                {editable ? (
                  <Button
                    size="sm"
                    variant="ghost"
                    aria-expanded={editing}
                    onClick={() => {
                      if (editing) {
                        setJson(original);
                        setJsonError(false);
                      } else jsonOpened.current = true;
                      setEditing(!editing);
                    }}
                  >
                    {editing ? messages.discardEdits : messages.editArguments}
                  </Button>
                ) : null}
                {allowReason && !reasonOpen ? (
                  <Button size="sm" variant="ghost" onClick={() => setReasonOpen(true)}>
                    {messages.addReason}
                  </Button>
                ) : null}
              </div>
              <div className="mn-ai-tool-approval__primary">
                <Button ref={denyRef} size="sm" variant="secondary" onClick={deny}>
                  {messages.deny}
                </Button>
                <Button
                  ref={approveRef}
                  size="sm"
                  variant={risk === 'destructive' ? 'danger' : 'primary'}
                  onClick={approve}
                >
                  {messages.approve}
                </Button>
              </div>
            </div>
            {shortcut ? (
              <p className="mn-ai-tool-approval__shortcut">
                {messages.shortcutHint(mac ? '⌘ Enter' : 'Ctrl+Enter')}
              </p>
            ) : null}
          </>
        )}
        <span role="alert" className="mn-visually-hidden">
          {pending && !resolved ? announcement : ''}
        </span>
        <span role="status" className="mn-visually-hidden">
          {decision === 'expired'
            ? `${messages.expired}. ${messages.outcomeDetails.expired}`
            : !resolved
              ? soon
              : ''}
        </span>
      </div>
    );
  },
);
