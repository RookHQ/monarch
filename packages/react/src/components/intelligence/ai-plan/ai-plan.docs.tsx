import { useEffect, useState } from 'react';
import {
  AiMessageView,
  AiPlan,
  type AiMessage,
  type AiPlanDecision,
  type AiPlanPart,
  type AiPlanStep,
} from '@rookcom/monarch-react/ai';
import type { ComponentDocs } from '../../../internal/component-docs.js';
// The scenario of the primary example, shared with iOS and Android (CROSS-PLATFORM.md section 8).
import fixture from './ai-plan.fixture.json';

const PLAN: AiPlanPart = {
  type: 'plan',
  steps: fixture.data.steps.map((step) => ({ ...step, state: 'todo' as const })),
};

function message(plan: AiPlanPart): AiMessage {
  return {
    id: 'm1',
    role: 'assistant',
    createdAt: '2026-03-02T10:15:00.000Z',
    agent: { name: 'Assistant' },
    parts: [{ type: 'text', text: 'Here is how I would approach it:', state: 'done' }, plan],
  };
}

/** Approve, then watch the steps run (simulated with a timer). */
function InMessageDemo() {
  const [plan, setPlan] = useState(PLAN);
  const [decision, setDecision] = useState<AiPlanDecision>('pending');

  useEffect(() => {
    if (decision !== 'approved') return;
    const next = plan.steps.findIndex((s) => s.state !== 'done');
    if (next < 0) return;
    const t = setTimeout(() => {
      setPlan({
        type: 'plan',
        steps: plan.steps.map((s, i) => ({
          ...s,
          state:
            i < next ? 'done' : i === next ? (s.state === 'active' ? 'done' : 'active') : s.state,
        })),
      });
    }, 1000);
    return () => clearTimeout(t);
  }, [decision, plan]);

  return (
    <AiMessageView
      message={message(plan)}
      showActions={false}
      renderPart={(part) =>
        part.type === 'plan' ? (
          <AiPlan
            part={part}
            decision={decision}
            onChange={(steps) => setPlan({ type: 'plan', steps })}
            onApprove={(steps: AiPlanStep[]) => {
              setPlan({ type: 'plan', steps });
              setDecision('approved');
            }}
            onReject={() => setDecision('rejected')}
          />
        ) : undefined
      }
    />
  );
}

export default {
  id: 'ai-plan',
  title: 'AiPlan',
  summary:
    'An agent’s proposed plan that a person edits, then approves or rejects, before it acts.',
  sections: {
    purpose: {
      summary:
        'Puts a person in the loop before an agent acts: it shows the steps the agent proposes, lets them reorder, edit, add or remove steps, and nothing runs until they approve. After approval it shows the same steps live as the agent works.',
      useWhen: [
        'A message has an `AiPlanPart` and the agent waits for approval before doing several things.',
        'Through `AiMessageView renderPart` for `part.type === "plan"` (AiMessageView has no default for plans).',
      ],
      avoidWhen: [
        'Approving one tool call: use AiToolApproval.',
        'Showing progress with nothing to approve: use AiChainOfSteps.',
        'A person’s own task list: use OnboardingChecklist or ReorderableList.',
      ],
    },
    designPrinciples: {
      items: [
        'Human in the loop: the copy says plainly that nothing runs until the person approves.',
        'The person can change the plan, not only accept or refuse it.',
        'Reordering never depends on dragging: keyboard pick-up and move buttons do the same.',
        'Once decided, the plan is read-only and becomes a live progress list, so the record of what was approved stays visible.',
      ],
    },
    apiReference: {
      source: 'typescript',
      notes: [
        'The ref goes to the root `<div>` (role `group`); native `<div>` attributes pass through.',
        'The draft starts from `part.steps`. A new `part.steps` array from the model replaces the draft; the array you pass back after `onChange` is recognised and does not reset it.',
        '`onApprove` receives the steps with labels trimmed and empty steps dropped.',
        'Without `decision` the component remembers Approve or Reject itself; pass `decision` to drive it from conversation state.',
      ],
    },
    typedProperties: { source: 'typescript' },
    variants: {
      items: [
        {
          prop: 'editable',
          values: ['true', 'false'],
          description:
            'True (default): reorder, edit, add and remove before deciding. False: the proposed steps are read-only, with Approve and Reject only.',
        },
      ],
    },
    states: {
      items: [
        {
          name: 'Running',
          attribute: 'data-run="running"',
          description:
            'Approved and working: the run bar says “Working”, the position (“Step 2 of 4”) and the time so far; each step shows its own time and detail.',
        },
        {
          name: 'Waiting for you',
          attribute: 'data-run="waiting"',
          description:
            'A step has `awaitingApproval`: the bar turns to the warning tone and says “Waiting for you”; the step shows “Needs your go-ahead” with Continue and Skip this step.',
        },
        {
          name: 'Paused / Stopped',
          attribute: 'data-run="paused" | "stopped"',
          description:
            'From `runState` (or `part.runState`). Paused offers Resume; a stopped plan has no controls.',
        },
        {
          name: 'Finished',
          attribute: 'data-run="done" | "failed"',
          description:
            'Every step ended; the bar shows the total time. `failed` when a step failed.',
        },
        {
          name: 'Pending',
          attribute: 'data-decision="pending"',
          description: 'Waiting for the person. With `editable`, also `data-editable`.',
        },
        {
          name: 'Approved',
          attribute: 'data-decision="approved"',
          description:
            '"Plan approved." and a read-only AiChainOfSteps showing each step’s live state (`todo` shows as not started).',
        },
        {
          name: 'Rejected',
          attribute: 'data-decision="rejected"',
          description: '"Plan rejected." with the steps muted.',
        },
        {
          name: 'Empty',
          description:
            'Every step was removed or left blank: Approve is disabled and a line says to add a step.',
        },
      ],
    },
    interaction: {
      items: [
        'After Approve the same card shows the run: nothing is replaced, so the person watches the plan they approved. `onPause`, `onResume` and `onStop` add the controls; `onApproveStep` and `onRejectStep` add the gate of a step that waits.',
        'Send the plan again with the same `id` as its steps move on (`state`, `startedAt`, `endedAt`, `detail`, `awaitingApproval`, and `runState` on the part): the reducer replaces it in place.',
        'Edit a step by typing in its field; every edit calls `onChange` with the draft.',
        'Reorder by dragging the handle, by keyboard on the handle, or with the move up / down buttons.',
        'Add step appends an empty step and focuses it; Enter in a step inserts a new one after it.',
        'Remove (×) deletes a step and moves focus to the previous step, or to Add step when none are left; Backspace in an empty field does the same.',
        'Approve calls `onApprove(steps)`; Reject calls `onReject()`. Both move focus to the plan, since the buttons disappear.',
      ],
    },
    keyboard: {
      items: [
        {
          keys: 'Tab',
          action:
            'Moves through handles, step fields, move and remove buttons, Add step, Reject and Approve.',
        },
        { keys: 'Enter (in a step)', action: 'Inserts a new step after it and focuses it.' },
        {
          keys: 'Backspace (in an empty step)',
          action: 'Removes it and focuses the previous step.',
        },
        { keys: 'Space / Enter (on a handle)', action: 'Picks the step up or drops it.' },
        { keys: 'Arrow Up / Down (while picked up)', action: 'Moves the step.' },
        { keys: 'Escape (while picked up)', action: 'Cancels the move.' },
      ],
    },
    accessibility: {
      role: 'group',
      name: 'The title, default "Proposed plan" and "Plan" once approved; described by the human-in-the-loop copy',
      items: [
        'The run state is always an icon and words (“Working”, “Waiting for you”, “Paused”), never colour alone. Clocks are `role="timer"` with `aria-live="off"`: they are not read every second.',
        'When a step starts waiting it is announced politely once (“Waiting for you: Send the summary”); so are Paused and Stopped. Step starts and failures are announced by the step list.',
        'Step fields and step labels have `dir="auto"`: a plan written in a right-to-left language reads correctly in a left-to-right interface.',
        'Step fields are named "Step 1", "Step 2" …; remove buttons "Remove <step>"; handles "Reorder <step>".',
        'Moves, removals and the decision are announced politely; the reorder announcements come from ReorderableList.',
        'Focus never gets lost: it follows added and removed steps and lands on the plan after a decision.',
        'After approval each step’s state is read as text ("In progress", "Done") by AiChainOfSteps, never by colour alone.',
      ],
    },
    responsive: {
      items: [
        'Step rows shrink their field first; handle, move and remove buttons keep their size.',
        'Below 480px the padding tightens and Reject / Approve share the row equally.',
        'RTL: logical properties throughout.',
      ],
    },
    theme: {
      items: [
        'Card border in `--mn-color-ai-border` on `--mn-color-bg-surface`; rejected plans use `--mn-color-bg-subtle`.',
        'Buttons, fields and the reorder list use their own tokens. Forced colours use Canvas / CanvasText.',
      ],
    },
    examples: {
      items: [
        {
          title: 'Editable proposal',
          stack: true,
          render: () => <AiPlan part={PLAN} />,
        },
        {
          title: 'Read-only proposal',
          stack: true,
          render: () => <AiPlan part={PLAN} editable={false} />,
        },
        {
          title: 'Approved and running',
          stack: true,
          render: () => (
            <AiPlan
              decision="approved"
              part={{
                type: 'plan',
                steps: [
                  {
                    id: 's1',
                    label: 'Collect last quarter’s figures',
                    state: 'done',
                    startedAt: new Date(Date.now() - 41_000).toISOString(),
                    endedAt: new Date(Date.now() - 29_000).toISOString(),
                    detail: '14 rows from the finance sheet',
                  },
                  { id: 's2', label: 'Compare them with the forecast', state: 'active' },
                  { id: 's3', label: 'Draft a one-page summary', state: 'todo' },
                ],
              }}
              onPause={() => {}}
              onStop={() => {}}
            />
          ),
        },
        {
          title: 'Waiting for a go-ahead',
          stack: true,
          render: () => (
            <AiPlan
              decision="approved"
              part={{
                type: 'plan',
                steps: [
                  {
                    id: 's1',
                    label: 'Collect last quarter’s figures',
                    state: 'done',
                    startedAt: new Date(Date.now() - 41_000).toISOString(),
                    endedAt: new Date(Date.now() - 29_000).toISOString(),
                  },
                  {
                    id: 's2',
                    label: 'Compare them with the forecast',
                    state: 'done',
                    startedAt: new Date(Date.now() - 29_000).toISOString(),
                    endedAt: new Date(Date.now() - 1_000).toISOString(),
                  },
                  {
                    id: 's3',
                    label: 'Send the summary to the team',
                    state: 'todo',
                    awaitingApproval: true,
                  },
                ],
              }}
              onApproveStep={() => {}}
              onRejectStep={() => {}}
              onStop={() => {}}
            />
          ),
        },
        {
          title: 'Plugged into AiMessageView with renderPart',
          stack: true,
          render: () => <InMessageDemo />,
        },
      ],
    },
    doDont: {
      do: [
        'Send the approved steps (from `onApprove`) back to the agent, not the original proposal.',
        'Keep updating `part.steps[].state` after approval so the list shows progress.',
      ],
      dont: [
        'Do not start acting before `onApprove`.',
        'Do not use it for a single action; AiToolApproval states the consequence of one call more clearly.',
      ],
    },
    related: {
      items: [
        { id: 'ai-chain-of-steps', reason: 'The read-only, live view it becomes once approved.' },
        { id: 'ai-tool-approval', reason: 'Approving one tool call.' },
        {
          id: 'ai-message',
          reason: 'Renders a message’s parts; plans plug in through `renderPart`.',
        },
        { id: 'reorderable-list', reason: 'Provides the drag, keyboard and button reordering.' },
      ],
    },
    dependencies: {
      packages: ['react'],
      components: ['ai-chain-of-steps', 'button', 'reorderable-list', 'spinner', 'text-field'],
    },
    testing: {
      unit: [
        'An approved plan runs in the same card: run state, position, total and per-step times (fake timers, clocks not live), step detail, Pause, Resume and Stop; a stopped or finished plan has no controls.',
        'A step with `awaitingApproval` puts the run in “Waiting for you”, is announced once, and offers Continue and Skip this step; `planRunState` for every state.',
        'Step fields and step labels have `dir="auto"`.',
        'Renders a named group described by the human-in-the-loop copy, with one named field per step; ref and props forwarding.',
        'Inline edits report the draft through `onChange`.',
        'Reorders with move buttons and the keyboard handle.',
        'Adds a step with the button and with Enter, focusing it; removes with the button and Backspace, announcing it and moving focus.',
        'Approve passes cleaned steps, becomes a read-only list and takes focus; Reject; Approve disabled for an empty plan.',
        'Read-only when not editable; controlled decision shows live step states.',
        'A new plan from the model replaces the draft; its own echo does not. Translated strings.',
      ],
      axe: true,
      ssr: true,
    },
  },
} satisfies ComponentDocs;
