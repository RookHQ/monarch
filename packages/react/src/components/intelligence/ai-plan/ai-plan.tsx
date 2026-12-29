'use client';

import {
  forwardRef,
  useEffect,
  useId,
  useRef,
  useState,
  type HTMLAttributes,
  type KeyboardEvent,
  type ReactNode,
} from 'react';
import { cx } from '../../../internal/cx.js';
import {
  ClockGlyph,
  CloseGlyph,
  DashGlyph,
  ErrorGlyph,
  PlusGlyph,
  SuccessGlyph,
  WarningGlyph,
} from '../../../internal/icons.js';
import { Button, IconButton } from '../../actions/button/index.js';
import { Spinner } from '../../feedback/spinner/index.js';
import { Input } from '../../forms/text-field/index.js';
import {
  ReorderableList,
  type ReorderableListMessages,
} from '../../interaction/reorderable-list/index.js';
import type { AiPlanPart, AiPlanStepState } from '../ai-conversation/index.js';
import { AiChainOfSteps, type AiStepState } from '../ai-chain-of-steps/index.js';

/** One step of a plan, as in `AiPlanPart['steps']`. */
export type AiPlanStep = AiPlanPart['steps'][number];

/**
 * Where an approved plan stands: `running`, `waiting` for the person (a step
 * needs their go-ahead), `paused` or `stopped` by them, `done`, or `failed`
 * (it ended with a step that failed).
 */
export type AiPlanRunState = 'running' | 'waiting' | 'paused' | 'stopped' | 'done' | 'failed';

const ENDED: readonly AiPlanStepState[] = ['done', 'skipped', 'failed'];

/** The run state of an approved plan, from its steps and `runState`. */
export function planRunState(part: Pick<AiPlanPart, 'steps' | 'runState'>): AiPlanRunState {
  if (part.runState === 'stopped') return 'stopped';
  if (part.steps.length > 0 && part.steps.every((s) => ENDED.includes(s.state)))
    return part.steps.some((s) => s.state === 'failed') ? 'failed' : 'done';
  if (part.steps.some((s) => s.awaitingApproval && !ENDED.includes(s.state))) return 'waiting';
  return part.runState === 'paused' ? 'paused' : 'running';
}

function timeOf(iso: string | undefined): number | null {
  if (!iso) return null;
  const t = Date.parse(iso);
  return Number.isFinite(t) ? t : null;
}

/** Where the person is with the plan. */
export type AiPlanDecision = 'pending' | 'approved' | 'rejected';

/** Every visible and assistive-technology string. English defaults. */
export interface AiPlanMessages {
  /** Title above the steps while the plan waits for a decision. */
  title: string;
  /** Title once the plan is approved: it is no longer a proposal. Default "Plan". */
  approvedTitle: string;
  /** Title once the plan is rejected. Default "Rejected plan". */
  rejectedTitle: string;
  /** Human-in-the-loop explanation while the plan waits for a decision. */
  description: string;
  /** Extra hint while the plan can be edited. */
  editHint: string;
  /** Shown (and announced) once approved. */
  approvedNotice: string;
  /** Shown (and announced) once rejected. */
  rejectedNotice: string;
  /** Accessible name of a step’s text field. */
  stepLabel: (position: number) => string;
  /** Placeholder of an empty step. */
  stepPlaceholder: string;
  /** Name used for an empty step in reorder announcements. */
  untitledStep: (position: number) => string;
  /** Accessible name of a step’s remove button. */
  remove: (label: string) => string;
  /** Announced when a step is removed. */
  removed: (label: string) => string;
  addStep: string;
  approve: string;
  reject: string;
  /** Shown when Approve is unavailable because every step is empty. */
  emptyPlan: string;
  /** The state of the run, shown as text next to its icon. */
  runStates: Record<AiPlanRunState, string>;
  /** Where the run is, e.g. "Step 2 of 4". */
  progress: (position: number, count: number) => string;
  /** Formats an elapsed time or a duration. Default `m:ss`, or `h:mm:ss` from an hour up. */
  elapsed: (ms: number) => string;
  pause: string;
  resume: string;
  stop: string;
  /** Shown on a step that waits for the person. Default "Needs your go-ahead". */
  stepWaiting: string;
  /** Lets a waiting step run. Default "Continue". */
  approveStep: string;
  /** Leaves a waiting step out. Default "Skip this step". */
  rejectStep: string;
  /** Announced when a step starts waiting, e.g. "Waiting for you: Send the reminders". */
  waitingFor: (label: string) => string;
  /** Reorder handle and move button labels; see ReorderableList. */
  reorder?: Partial<ReorderableListMessages> | undefined;
}

export const AI_PLAN_MESSAGES: Omit<AiPlanMessages, 'reorder'> = {
  title: 'Proposed plan',
  approvedTitle: 'Plan',
  rejectedTitle: 'Rejected plan',
  description: 'The assistant will take these steps after you approve. Nothing runs until then.',
  editHint: 'You can edit, reorder, add or remove steps first.',
  approvedNotice: 'Plan approved. The assistant is working through it.',
  rejectedNotice: 'Plan rejected. The assistant will not take these steps.',
  stepLabel: (p) => `Step ${p}`,
  stepPlaceholder: 'Describe this step',
  untitledStep: (p) => `step ${p}`,
  remove: (label) => `Remove ${label}`,
  removed: (label) => `Removed ${label}`,
  addStep: 'Add step',
  approve: 'Approve plan',
  reject: 'Reject',
  emptyPlan: 'Add at least one step to approve the plan.',
  runStates: {
    running: 'Working',
    waiting: 'Waiting for you',
    paused: 'Paused',
    stopped: 'Stopped',
    done: 'Finished',
    failed: 'Finished with a problem',
  },
  progress: (position, count) => `Step ${position} of ${count}`,
  elapsed: (ms) => {
    const total = Math.max(0, Math.floor(ms / 1000));
    const h = Math.floor(total / 3600);
    const m = Math.floor((total % 3600) / 60);
    const s = String(total % 60).padStart(2, '0');
    return h > 0 ? `${h}:${String(m).padStart(2, '0')}:${s}` : `${m}:${s}`;
  },
  pause: 'Pause',
  resume: 'Resume',
  stop: 'Stop',
  stepWaiting: 'Needs your go-ahead',
  approveStep: 'Continue',
  rejectStep: 'Skip this step',
  waitingFor: (label) => `Waiting for you: ${label}`,
};

export interface AiPlanProps extends Omit<
  HTMLAttributes<HTMLDivElement>,
  'children' | 'onChange' | 'part' | 'title'
> {
  /** The plan part the agent proposed. Its steps seed the editable draft. */
  part: AiPlanPart;
  /**
   * Whether the person can reorder, edit, add and remove steps before
   * deciding. Once approved or rejected the plan is always read-only.
   * Default true.
   */
  editable?: boolean | undefined;
  /**
   * The decision, when you control it (for example from the conversation
   * state). Without it the component tracks its own after Approve or Reject.
   */
  decision?: AiPlanDecision | undefined;
  /** Called with the draft steps after every edit. */
  onChange?: ((steps: AiPlanStep[]) => void) | undefined;
  /** Called with the approved steps (empty steps dropped, labels trimmed). */
  onApprove?: ((steps: AiPlanStep[]) => void) | undefined;
  /** Called when the person rejects the plan. */
  onReject?: (() => void) | undefined;
  /**
   * Whether the approved plan is running, paused or stopped, when you control
   * it. Default: `part.runState`. `waiting`, `done` and `failed` always come
   * from the steps.
   */
  runState?: 'running' | 'paused' | 'stopped' | undefined;
  /** Shows Pause while the approved plan runs. */
  onPause?: (() => void) | undefined;
  /** Shows Resume while it is paused. */
  onResume?: (() => void) | undefined;
  /** Shows Stop until the plan has ended. */
  onStop?: (() => void) | undefined;
  /**
   * Shows Continue on a step that waits for the person
   * (`awaitingApproval`): the per-step gate.
   */
  onApproveStep?: ((step: AiPlanStep) => void) | undefined;
  /** Shows "Skip this step" on a step that waits for the person. */
  onRejectStep?: ((step: AiPlanStep) => void) | undefined;
  /** Replaces the title ("Proposed plan", then "Plan" once approved). Used in every state. */
  title?: ReactNode | undefined;
  /** Replaces any of the English strings. `runStates` merges per state. */
  messages?:
    | (Partial<Omit<AiPlanMessages, 'runStates'>> & {
        runStates?: Partial<Record<AiPlanRunState, string>> | undefined;
      })
    | undefined;
}

const RUN_ICONS: Record<Exclude<AiPlanRunState, 'running'>, ReactNode> = {
  waiting: <WarningGlyph />,
  paused: <ClockGlyph />,
  stopped: <DashGlyph />,
  done: <SuccessGlyph />,
  failed: <ErrorGlyph />,
};

const TO_STEP_STATE: Record<AiPlanStepState, AiStepState> = {
  todo: 'pending',
  active: 'active',
  done: 'done',
  skipped: 'skipped',
  failed: 'failed',
};

// Not valid step ids: those are generated with useId or come from the model.
const ADD = '\u0000add';
const ROOT = '\u0000root';

function clean(steps: readonly AiPlanStep[]): AiPlanStep[] {
  return steps.map((s) => ({ ...s, label: s.label.trim() })).filter((s) => s.label.length > 0);
}

/**
 * The plan an agent proposes before it acts, for a person to review. They can
 * reorder (drag, keyboard or move buttons), edit, add and remove steps, then
 * Approve or Reject. Once approved it becomes a read-only, live list of the
 * steps as the agent works through them. Plugs into `AiMessageView` through
 * `renderPart`.
 */
export const AiPlan = forwardRef<HTMLDivElement, AiPlanProps>(function AiPlan(
  {
    part,
    editable = true,
    decision: decisionProp,
    onChange,
    onApprove,
    onReject,
    runState: runStateProp,
    onPause,
    onResume,
    onStop,
    onApproveStep,
    onRejectStep,
    title,
    messages: messagesProp,
    className,
    ...rest
  },
  ref,
) {
  const m = {
    ...AI_PLAN_MESSAGES,
    ...messagesProp,
    runStates: { ...AI_PLAN_MESSAGES.runStates, ...messagesProp?.runStates },
  };
  const id = useId();
  const titleId = `${id}-title`;
  const descriptionId = `${id}-description`;
  const [draft, setDraft] = useState<AiPlanStep[]>(() => part.steps.slice());
  const [internalDecision, setInternalDecision] = useState<AiPlanDecision>('pending');
  const decision = decisionProp ?? internalDecision;
  const [live, setLive] = useState('');
  const emitted = useRef<readonly AiPlanStep[]>(part.steps);
  const inputs = useRef(new Map<string, HTMLInputElement>());
  const addButton = useRef<HTMLButtonElement | null>(null);
  const root = useRef<HTMLDivElement | null>(null);
  /** What to focus after the next render: a step id, the Add button or the root. */
  const focusNext = useRef<string | null>(null);
  const counter = useRef(0);

  // A new plan from the model (not our own echo through onChange) replaces the draft.
  useEffect(() => {
    if (part.steps !== emitted.current) {
      emitted.current = part.steps;
      setDraft(part.steps.slice());
    }
  }, [part.steps]);

  useEffect(() => {
    const target = focusNext.current;
    if (!target) return;
    focusNext.current = null;
    if (target === ADD) addButton.current?.focus();
    else if (target === ROOT) root.current?.focus();
    else inputs.current.get(target)?.focus();
  });

  // Announce a decision change after the first render only.
  const lastDecision = useRef(decision);
  useEffect(() => {
    if (lastDecision.current === decision) return;
    lastDecision.current = decision;
    if (decision === 'approved') setLive(m.approvedNotice);
    else if (decision === 'rejected') setLive(m.rejectedNotice);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [decision]);

  const update = (next: AiPlanStep[]) => {
    setDraft(next);
    emitted.current = next;
    onChange?.(next);
  };

  const labelOf = (step: AiPlanStep, index: number) =>
    step.label.trim() || m.untitledStep(index + 1);

  const addAfter = (index: number) => {
    counter.current += 1;
    const step: AiPlanStep = { id: `${id}-new-${counter.current}`, label: '', state: 'todo' };
    const next = draft.slice();
    next.splice(index + 1, 0, step);
    focusNext.current = step.id;
    update(next);
  };

  const remove = (index: number) => {
    const step = draft[index];
    if (!step) return;
    const next = draft.filter((_, i) => i !== index);
    const neighbour = next[Math.max(0, index - 1)];
    focusNext.current = neighbour ? neighbour.id : ADD;
    setLive(m.removed(labelOf(step, index)));
    update(next);
  };

  const onStepKeyDown = (e: KeyboardEvent<HTMLInputElement>, index: number) => {
    if (e.key === 'Enter' && !e.nativeEvent.isComposing) {
      e.preventDefault();
      addAfter(index);
    } else if (e.key === 'Backspace' && e.currentTarget.value === '' && draft.length > 1) {
      e.preventDefault();
      remove(index);
    }
  };

  // The approved plan runs in this same card.
  const run = planRunState({
    steps: part.steps,
    ...((runStateProp ?? part.runState) ? { runState: runStateProp ?? part.runState } : {}),
  });
  const approved = decision === 'approved';
  const ticking = approved && (run === 'running' || run === 'waiting');
  const hasTimes = part.steps.some((s) => s.startedAt);
  // Read after mount, then every second while something runs: the server has another clock.
  const [now, setNow] = useState<number | null>(null);
  useEffect(() => {
    if (!approved || !hasTimes) return;
    setNow(Date.now());
    if (!ticking) return;
    const timer = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(timer);
  }, [approved, hasTimes, ticking]);

  const waitingStep = part.steps.find((s) => s.awaitingApproval && !ENDED.includes(s.state));
  // Say that the run needs the person, was paused or stopped. Never on first render.
  const lastRun = useRef(run);
  const lastWaiting = useRef(waitingStep?.id);
  useEffect(() => {
    const changed = lastRun.current !== run || lastWaiting.current !== waitingStep?.id;
    lastRun.current = run;
    lastWaiting.current = waitingStep?.id;
    if (!changed || !approved) return;
    if (run === 'waiting' && waitingStep) setLive(m.waitingFor(waitingStep.label));
    else if (run === 'paused' || run === 'stopped') setLive(m.runStates[run]);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [run, waitingStep?.id, approved]);

  const position = Math.min(
    part.steps.length,
    part.steps.filter((s) => ENDED.includes(s.state)).length + 1,
  );
  const firstStart = part.steps.reduce<number | null>((min, s) => {
    const t = timeOf(s.startedAt);
    return t !== null && (min === null || t < min) ? t : min;
  }, null);
  const lastEnd = part.steps.reduce<number | null>((max, s) => {
    const t = timeOf(s.endedAt);
    return t !== null && (max === null || t > max) ? t : max;
  }, null);
  const ended = run === 'done' || run === 'failed' || run === 'stopped';
  const totalMs =
    firstStart === null
      ? null
      : ended
        ? (lastEnd ?? firstStart) - firstStart
        : now === null
          ? null
          : now - firstStart;

  /** Under a running or finished step: its time, its detail and, when it waits, the gate. */
  const stepDetail = (step: AiPlanStep): ReactNode => {
    const started = timeOf(step.startedAt);
    const finished = timeOf(step.endedAt);
    const ms =
      started === null
        ? null
        : finished !== null
          ? finished - started
          : step.state === 'active' && now !== null
            ? now - started
            : null;
    const gate = approved && step.awaitingApproval && !ENDED.includes(step.state) && !ended;
    if (ms === null && !step.detail && !gate) return undefined;
    return (
      <span className="mn-ai-plan__progress">
        {ms !== null ? (
          <span className="mn-ai-plan__time" role="timer" aria-live="off">
            {m.elapsed(ms)}
          </span>
        ) : null}
        {step.detail ? <span className="mn-ai-plan__detail">{step.detail}</span> : null}
        {gate ? (
          <span className="mn-ai-plan__gate">
            <span className="mn-ai-plan__gate-text">
              <WarningGlyph className="mn-ai-plan__gate-icon" />
              {m.stepWaiting}
            </span>
            {onRejectStep ? (
              <Button size="sm" variant="secondary" onClick={() => onRejectStep(step)}>
                {m.rejectStep}
              </Button>
            ) : null}
            {onApproveStep ? (
              <Button size="sm" variant="primary" onClick={() => onApproveStep(step)}>
                {m.approveStep}
              </Button>
            ) : null}
          </span>
        ) : null}
      </span>
    );
  };

  const approvable = clean(draft);
  const shownTitle =
    title ?? (approved ? m.approvedTitle : decision === 'rejected' ? m.rejectedTitle : m.title);
  const listLabel = typeof shownTitle === 'string' ? shownTitle : m.title;
  const readOnly = decision !== 'pending' || !editable;
  const showDecisionButtons = decision === 'pending' && (onApprove || onReject || !decisionProp);

  return (
    <div
      ref={(node) => {
        root.current = node;
        if (typeof ref === 'function') ref(node);
        else if (ref) ref.current = node;
      }}
      // Focus lands here when the decision buttons disappear.
      tabIndex={decision === 'pending' ? undefined : -1}
      role="group"
      aria-labelledby={titleId}
      aria-describedby={descriptionId}
      {...rest}
      className={cx('mn-ai-plan', className)}
      data-decision={decision}
      data-run={approved ? run : undefined}
      data-editable={!readOnly || undefined}
    >
      <div className="mn-ai-plan__header">
        <p id={titleId} className="mn-ai-plan__title">
          {shownTitle}
        </p>
        {/* Once it runs, the status line says this; screen readers still get the sentence. */}
        <p
          id={descriptionId}
          className={approved ? 'mn-visually-hidden' : 'mn-ai-plan__description'}
        >
          {decision === 'approved'
            ? m.approvedNotice
            : decision === 'rejected'
              ? m.rejectedNotice
              : readOnly
                ? m.description
                : `${m.description} ${m.editHint}`}
        </p>
      </div>

      {readOnly ? (
        <AiChainOfSteps
          className="mn-ai-plan__steps"
          steps={(decision === 'pending' ? draft : clean(draft)).map((s) => {
            // Progress comes from the live part; the draft only holds what was approved.
            const liveStep = approved ? (part.steps.find((p) => p.id === s.id) ?? s) : s;
            const detail = approved ? stepDetail(liveStep) : undefined;
            return {
              id: s.id,
              label: s.label,
              state: TO_STEP_STATE[liveStep.state],
              ...(detail !== undefined ? { detail } : {}),
            };
          })}
          collapsible={false}
          announce={decision === 'approved'}
          messages={{ label: listLabel }}
        />
      ) : (
        <>
          <ReorderableList
            className="mn-ai-plan__list"
            items={draft}
            onReorder={(next) => update(next)}
            getKey={(s) => s.id}
            getLabel={(s) => labelOf(s, draft.indexOf(s))}
            moveButtons
            aria-label={listLabel}
            {...(m.reorder ? { messages: m.reorder } : {})}
            renderItem={(step, { index }) => (
              <span className="mn-ai-plan__step">
                <span className="mn-ai-plan__number" aria-hidden>
                  {index + 1}.
                </span>
                <Input
                  ref={(node) => {
                    if (node) inputs.current.set(step.id, node);
                    else inputs.current.delete(step.id);
                  }}
                  size="sm"
                  className="mn-ai-plan__input"
                  dir="auto"
                  value={step.label}
                  placeholder={m.stepPlaceholder}
                  aria-label={m.stepLabel(index + 1)}
                  onChange={(e) => {
                    const value = e.currentTarget.value;
                    update(draft.map((s) => (s.id === step.id ? { ...s, label: value } : s)));
                  }}
                  onKeyDown={(e) => onStepKeyDown(e, index)}
                />
                <IconButton
                  size="sm"
                  className="mn-ai-plan__remove"
                  label={m.remove(labelOf(step, index))}
                  icon={<CloseGlyph />}
                  onClick={() => remove(index)}
                />
              </span>
            )}
          />
          <div className="mn-ai-plan__add">
            <Button
              ref={addButton}
              size="sm"
              variant="ghost"
              leadingIcon={<PlusGlyph />}
              onClick={() => addAfter(draft.length - 1)}
            >
              {m.addStep}
            </Button>
          </div>
        </>
      )}

      {approved ? (
        <div className="mn-ai-plan__run" data-run={run}>
          <p className="mn-ai-plan__run-status">
            <span className="mn-ai-plan__run-icon" aria-hidden>
              {run === 'running' ? <Spinner size="sm" /> : RUN_ICONS[run]}
            </span>
            <span className="mn-ai-plan__run-state">{m.runStates[run]}</span>
            {part.steps.length > 0 && !ended ? (
              <span className="mn-ai-plan__run-position">
                {m.progress(position, part.steps.length)}
              </span>
            ) : null}
            {totalMs !== null ? (
              <span className="mn-ai-plan__run-time" role="timer" aria-live="off">
                {m.elapsed(totalMs)}
              </span>
            ) : null}
          </p>
          {!ended && (onPause || onResume || onStop) ? (
            <div className="mn-ai-plan__run-actions">
              {run === 'paused' && onResume ? (
                <Button size="sm" variant="secondary" onClick={onResume}>
                  {m.resume}
                </Button>
              ) : run !== 'paused' && onPause ? (
                <Button size="sm" variant="ghost" onClick={onPause}>
                  {m.pause}
                </Button>
              ) : null}
              {onStop ? (
                <Button size="sm" variant="secondary" onClick={onStop}>
                  {m.stop}
                </Button>
              ) : null}
            </div>
          ) : null}
        </div>
      ) : null}

      {showDecisionButtons ? (
        <div className="mn-ai-plan__footer">
          {approvable.length === 0 ? <p className="mn-ai-plan__empty">{m.emptyPlan}</p> : null}
          <div className="mn-ai-plan__actions">
            <Button
              size="sm"
              variant="secondary"
              onClick={() => {
                focusNext.current = ROOT;
                if (decisionProp === undefined) setInternalDecision('rejected');
                onReject?.();
              }}
            >
              {m.reject}
            </Button>
            <Button
              size="sm"
              variant="primary"
              disabled={approvable.length === 0}
              onClick={() => {
                focusNext.current = ROOT;
                if (decisionProp === undefined) setInternalDecision('approved');
                onApprove?.(approvable);
              }}
            >
              {m.approve}
            </Button>
          </div>
        </div>
      ) : null}

      <span className="mn-visually-hidden" role="status" aria-live="polite" aria-atomic="true">
        {live}
      </span>
    </div>
  );
});
