import { useState } from 'react';
import { Button } from '@rookcom/monarch-react';
import {
  AiMessageView,
  AiToolApproval,
  AiToolApprovalQueue,
  AiToolCall,
  mockTransport,
  textDeltas,
  useAiConversation,
  type AiToolCallPart,
} from '@rookcom/monarch-react/ai';
import type { ComponentDocs } from '../../../internal/component-docs.js';
// The scenario of the primary example, shared with iOS and Android (CROSS-PLATFORM.md section 8).
import fixture from './ai-tool-approval.fixture.json';

const EMAIL: AiToolCallPart = {
  type: 'tool-call',
  id: fixture.data.call.id,
  name: fixture.data.call.name,
  input: {
    to: fixture.data.call.to,
    subject: fixture.data.call.subject,
    body: fixture.data.call.body,
  },
  state: 'pending-approval',
};

const DELETE: AiToolCallPart = {
  type: 'tool-call',
  id: 'delete-1',
  name: 'delete_records',
  input: { table: 'contacts', ids: [101, 102, 103, 104, 105, 106, 107, 108, 109, 110, 111, 112] },
  state: 'pending-approval',
};

const describeEmail = (part: AiToolCallPart) => {
  const to = (part.input as { to?: string[] } | null)?.to ?? [];
  return `Send email to ${to.length} ${to.length === 1 ? 'person' : 'people'}`;
};

const transport = mockTransport({
  delayMs: 40,
  reply: [
    ...textDeltas('I drafted the weekly update. It needs your approval before I send it. '),
    { type: 'part', part: EMAIL },
  ],
  toolReply: (response) =>
    response.approved
      ? [
          {
            type: 'tool-update',
            id: response.toolCallId,
            patch: {
              state: 'succeeded',
              output: { delivered: 3 },
              endedAt: new Date(Date.now() + 900).toISOString(),
            },
          },
          ...textDeltas('Sent. All three people received the weekly update.'),
          { type: 'done' },
        ]
      : [
          { type: 'tool-update', id: response.toolCallId, patch: { state: 'denied' } },
          ...textDeltas(
            response.reason
              ? `Understood, I did not send it (${response.reason}).`
              : 'Understood, I did not send it.',
          ),
          { type: 'done' },
        ],
});

const EVENT: AiToolCallPart = {
  type: 'tool-call',
  id: 'event-1',
  name: 'create_event',
  input: { title: 'Launch review', when: 'Thursday 15:00' },
  state: 'pending-approval',
  risk: 'low',
};

function DeadlineDemo() {
  // Read once in the browser, so the countdown starts when the example mounts.
  const [expiresAt] = useState(() => Date.now() + 90_000);
  return (
    <AiToolApproval
      part={EMAIL}
      describe={describeEmail}
      expiresAt={expiresAt}
      scopes={['once', 'session', 'always']}
      approveShortcut
      onApprove={() => {}}
      onDeny={() => {}}
    />
  );
}

function QueueDemo() {
  const [pending, setPending] = useState<AiToolCallPart[]>([
    EMAIL,
    EVENT,
    { ...DELETE, risk: 'destructive' },
  ]);
  const done = (part: AiToolCallPart) => setPending((list) => list.filter((p) => p.id !== part.id));
  return pending.length ? (
    <AiToolApprovalQueue parts={pending} onApprove={done} onDeny={done} />
  ) : (
    <Button
      size="sm"
      onClick={() => setPending([EMAIL, EVENT, { ...DELETE, risk: 'destructive' }])}
    >
      Show the approvals again
    </Button>
  );
}

function ConversationDemo() {
  const { messages, status, busy, send, reset, approveTool, denyTool } = useAiConversation({
    transport,
  });
  const [allowed, setAllowed] = useState<string[]>([]);
  return (
    <div style={{ display: 'grid', gap: 'var(--mn-space-3)' }}>
      <div style={{ display: 'flex', gap: 'var(--mn-space-2)', flexWrap: 'wrap' }}>
        <Button
          size="sm"
          variant="primary"
          loading={busy}
          disabled={status === 'awaiting-approval'}
          onClick={() => send('Send the weekly update to the team.')}
        >
          Ask the assistant
        </Button>
        {messages.length ? (
          <Button size="sm" onClick={() => reset()}>
            Start over
          </Button>
        ) : null}
      </div>
      {messages.map((message) => (
        <AiMessageView
          key={message.id}
          message={message}
          showActions={false}
          renderPart={(part) =>
            part.type !== 'tool-call' ? undefined : part.state === 'pending-approval' &&
              !allowed.includes(part.name) ? (
              <AiToolApproval
                part={part}
                describe={describeEmail}
                onApprove={(input) => approveTool(part.id, input)}
                onDeny={(reason) => denyTool(part.id, reason)}
                onAlwaysAllow={(name) => setAllowed((list) => [...list, name])}
              />
            ) : (
              <AiToolCall part={part} describeTool={describeEmail} />
            )
          }
        />
      ))}
      <p style={{ margin: 0, color: 'var(--mn-color-text-muted)' }}>Status: {status}</p>
    </div>
  );
}

function ExpiredDemo() {
  // Asking again puts a fresh request in the same place.
  const [part, setPart] = useState<AiToolCallPart>({ ...EMAIL, approvalOutcome: 'expired' });
  return (
    <AiToolApproval
      part={part}
      describe={describeEmail}
      onAskAgain={() => setPart({ ...EMAIL, id: 'email-again' })}
      onApprove={() => {}}
      onDeny={() => {}}
    />
  );
}

export default {
  id: 'ai-tool-approval',
  title: 'AiToolApproval',
  summary: 'The approve/deny gate for a tool call the assistant wants to run.',
  sections: {
    purpose: {
      summary:
        'Keeps a person in the loop before the assistant acts on their behalf: it says what will happen (“Send email to 3 people”, “Delete 12 records”), shows the arguments in readable form, states the risk and lets the person approve, edit the arguments, or deny with a reason.',
      useWhen: [
        'A `tool-call` part arrives with `state: "pending-approval"` and `useAiConversation` reports `awaiting-approval`.',
        'Any action that sends, spends, shares or deletes on the person’s behalf.',
      ],
      avoidWhen: [
        'Read-only tools (search, look-up): let them run and show AiToolCall.',
        'Actions the person started themselves outside the assistant: use ConfirmDialog.',
      ],
    },
    designPrinciples: {
      items: [
        'Say the consequence in plain words; the JSON is there to check, not to read first.',
        'Never make approving the easy accident: there is no default button, Enter in a field never approves, and for high and destructive risk focus starts on Deny.',
        'Destructive actions look different (danger tone, a consequence line) and cannot be always-allowed.',
        'Editing arguments is explicit: the approved input is only sent when the person changed it, and invalid JSON blocks approval with an inline error.',
      ],
    },
    apiReference: {
      source: 'typescript',
      notes: [
        'Native `<div>` attributes pass through and the ref is forwarded to the root.',
        'Wire it to the conversation: `onApprove={(input) => approveTool(part.id, input)}` and `onDeny={(reason) => denyTool(part.id, reason)}`. With a transport that has `respondToTool`, the reply continues on its own.',
        '`onApprove()` is called with no argument unless the person edited the arguments; `onDeny()` with no argument unless they typed a reason.',
        '`onAlwaysAllow(toolName)` runs just before `onApprove` when the checkbox is ticked. Storing the allow-list is the app’s job.',
        'For a plain Yes or No, pass `showArguments={false}`, `allowReason={false}` and `showRisk={false}`, put the question in `describe` and the button words in `messages` (`approve`, `deny`; an empty `eyebrow` renders nothing). `editable={false}` alone hides only “Edit arguments”. Keep the arguments visible for anything that sends, spends, shares or deletes.',
        '`expiresAt` (or `part.approvalExpiresAt`) is a deadline; `outcome` (or `part.approvalOutcome`) is `expired`, `timed-out` or `failed`. `useAiConversation().expireTool(id)` marks the call and tells the service; `approveTool(id, input, { scope })` records the scope, and `session` approves later calls of the same tool in that conversation without asking (never a destructive one).',
        'After a decision the card shows “Approved”, “Denied” or “Cancelled” and ignores further clicks. A new `part.id` resets it.',
      ],
    },
    typedProperties: { source: 'typescript' },
    variants: {
      items: [
        {
          prop: 'risk',
          values: ['low', 'medium', 'high', 'destructive'],
          description:
            'Sets the badge text and tone, the border colour and the focus target. `destructive` adds the consequence line, makes Approve a danger button and hides “Always allow”. Exposed as `data-risk`.',
        },
      ],
    },
    states: {
      items: [
        {
          name: 'Pending',
          attribute: 'data-state="pending"',
          description: 'Waiting for a decision; all actions shown.',
        },
        {
          name: 'Editing arguments',
          attribute: 'aria-expanded on Edit arguments',
          description:
            'A labelled JSON editor with the current arguments appears above the actions.',
        },
        {
          name: 'Invalid JSON',
          attribute: 'aria-invalid on the editor',
          description: 'Approve is refused, the error is shown and focus returns to the editor.',
        },
        {
          name: 'Approved',
          attribute: 'data-state="approved"',
          description: 'Buttons removed, “Approved” shown, focus kept on the card.',
        },
        {
          name: 'Denied',
          attribute: 'data-state="denied"',
          description: 'Buttons removed, “Denied” shown.',
        },
        {
          name: 'Cancelled',
          attribute: 'data-state="cancelled"',
          description: 'The reply was stopped before anyone decided.',
        },
        {
          name: 'Counting down',
          attribute:
            'role="timer" inside .mn-ai-tool-approval__expiry (data-urgent in the last 10 seconds)',
          description:
            'With `expiresAt` or `part.approvalExpiresAt`: “Expires in 0:42”, updated every second.',
        },
        {
          name: 'Expired',
          attribute: 'data-state="expired"',
          description:
            'The deadline passed: buttons removed, “Expired” and why shown, `onExpire` called once. It can no longer be approved.',
        },
        {
          name: 'Timed out',
          attribute: 'data-state="timed-out"',
          description: 'The service stopped waiting (`outcome` or `part.approvalOutcome`).',
        },
        {
          name: 'Failed',
          attribute: 'data-state="failed"',
          description:
            'The decision could not be carried out; the part’s `error` is shown under the outcome.',
        },
      ],
    },
    interaction: {
      items: [
        'Approve calls `onApprove` once; Deny calls `onDeny` once. The card then shows the outcome until the part changes.',
        'Edit arguments opens a JSON editor with the current arguments; Discard edits restores them.',
        'Add a reason opens an optional text field whose content is sent with Deny.',
        'Always allow this tool is offered only with `onAlwaysAllow` and never for destructive risk.',
        '`scopes` replaces that checkbox with a choice (“Just this once”, “For this session”, “Always”); `onApprove(input, { scope })` carries it and `always` also calls `onAlwaysAllow`. A destructive call offers no choice: it is always this once.',
        'A deadline counts down in the card. When it passes, the card expires on its own and calls `onExpire` (`conversation.expireTool(part.id)` tells the service nothing ran).',
        'AiToolApprovalQueue shows several waiting calls one at a time with “1 of 3”, Previous and Next; deciding one brings the next into view.',
      ],
    },
    keyboard: {
      items: [
        {
          keys: 'Tab / Shift+Tab',
          action: 'Moves through Edit arguments, Add a reason, the checkbox, Deny and Approve.',
        },
        { keys: 'Enter / Space', action: 'Activates the focused button or toggles the checkbox.' },
        { keys: 'Enter (in a field)', action: 'Adds a new line; it never approves.' },
        {
          keys: 'Ctrl+Enter / ⌘ Enter (with approveShortcut)',
          action:
            'Approves while focus is in the card, for low and medium risk only. High and destructive calls have no approve shortcut.',
        },
        { keys: 'Arrow keys (scope choice)', action: 'Move between the scope options.' },
      ],
      notes: [
        'Focus is only moved when `focusOnMount` is set: to Deny for high and destructive risk, to Approve otherwise.',
        'Opening the JSON editor or the reason field moves focus into it.',
      ],
    },
    accessibility: {
      role: 'group',
      name: 'The title (`describe(part)` or the tool label), via aria-labelledby',
      items: [
        'Announced assertively once when it appears (“Approval needed: Send email to 3 people”) through a hidden `role="alert"` filled after mount.',
        'The consequence line is the group’s accessible description.',
        'Arguments are a `<dl>` of humanized keys and readable values (arrays joined with commas).',
        'The JSON editor is a labelled textarea in a Field; its error is linked with aria-describedby.',
        'Risk is words beside the title, never colour alone.',
        'Requests waiting behind the one in view are buttons named with their place and title (“Show approval 2 of 3: Create event”).',
        'The countdown is a `role="timer"` with `aria-live="off"`: it is not read every second. A polite status says the time left at one minute, 30 and 10 seconds, and once that the request expired.',
        'The scope choice is a native radio group named “Allow”.',
        'The queue is a group named by its count; a change of request is announced politely with its position and title (“Approval 2 of 3: Create event”), and focus stays on the queue, never on Approve.',
        'The shortcut hint is visible text, so the shortcut is discoverable without a tooltip.',
      ],
    },
    responsive: {
      items: [
        'Header, badge and actions wrap; argument rows stack label over value below 480px. No horizontal scroll at 390px.',
        'Buttons and the checkbox meet the 44px touch target on coarse pointers (from Button and Checkbox).',
      ],
    },
    theme: {
      items: [
        'Neutral card on `--mn-color-bg-surface`. Risk is a coloured icon and words, with no tinted box: `--mn-color-warning-strong` by default, `--mn-color-ai-strong` for low risk, `--mn-color-danger-strong` for destructive.',
        'The title, details and buttons share one edge; the icon belongs to the small label above the title.',
        'Forced colours: CanvasText borders and icons.',
      ],
    },
    examples: {
      items: [
        {
          title: 'Send an email',
          stack: true,
          render: () => (
            <AiToolApproval
              part={EMAIL}
              describe={describeEmail}
              onApprove={() => {}}
              onDeny={() => {}}
              onAlwaysAllow={() => {}}
            />
          ),
        },
        {
          title: 'A plain Yes or No',
          stack: true,
          render: () => (
            <AiToolApproval
              part={EMAIL}
              describe={() => 'Send the weekly update to 3 people?'}
              showArguments={false}
              allowReason={false}
              showRisk={false}
              messages={{ eyebrow: '', approve: 'Yes', deny: 'No' }}
              onApprove={() => {}}
              onDeny={() => {}}
            />
          ),
        },
        {
          title: 'With a deadline and a scope choice',
          stack: true,
          render: () => <DeadlineDemo />,
        },
        {
          title: 'Several approvals, one at a time',
          stack: true,
          render: () => <QueueDemo />,
        },
        {
          title: 'Asking to connect a service',
          stack: true,
          render: () => (
            <AiToolApproval
              part={{
                type: 'tool-call',
                id: 'connect-1',
                name: 'connect_calendar',
                input: {},
                state: 'pending-approval',
              }}
              describe={() => 'Let the assistant read your calendar'}
              description="Three people asked for a time this week. The assistant can’t see when you are free."
              evidence={[
                { id: 'a', text: 'Can we move our review to Thursday?', source: 'Ines, Monday' },
                { id: 'b', text: 'Any gap before the board call?', source: 'Tomás, Tuesday' },
              ]}
              risk="low"
              showArguments={false}
              allowReason={false}
              showRisk={false}
              messages={{ eyebrow: '', approve: 'Connect calendar', deny: 'Not now' }}
              onApprove={() => {}}
              onDeny={() => {}}
            />
          ),
        },
        {
          title: 'Expired, with one way forward',
          stack: true,
          render: () => <ExpiredDemo />,
        },
        {
          title: 'In a conversation (approve continues the reply)',
          stack: true,
          render: () => <ConversationDemo />,
        },
        {
          title: 'Destructive',
          stack: true,
          render: () => (
            <AiToolApproval
              part={DELETE}
              risk="destructive"
              describe={() => 'Delete 12 records'}
              consequence="12 contacts will be deleted for everyone. This can’t be undone."
              argumentLabels={{ ids: 'Record ids' }}
              onApprove={() => {}}
              onDeny={() => {}}
            />
          ),
        },
        {
          title: 'Low risk, read-only arguments',
          stack: true,
          render: () => (
            <AiToolApproval
              part={{
                type: 'tool-call',
                id: 'cal-1',
                name: 'create_calendar_hold',
                input: { title: 'Design review', start: '2026-03-04 10:00', minutes: 30 },
                state: 'pending-approval',
              }}
              risk="low"
              editable={false}
              onAlwaysAllow={() => {}}
              onApprove={() => {}}
              onDeny={() => {}}
            />
          ),
        },
      ],
    },
    doDont: {
      do: [
        'Write `describe` so the title states the effect with numbers (“Delete 12 records”).',
        'Use `destructive` for anything that cannot be undone, and pass a specific `consequence`.',
        'Persist always-allow choices per tool and per person, and let people revoke them.',
      ],
      dont: [
        'Do not auto-approve destructive tools, even with an allow-list.',
        'Do not put Approve first in focus order or focus it for risky actions.',
        'Do not hide the arguments: people must be able to check what will be sent.',
      ],
    },
    related: {
      items: [
        { id: 'ai-tool-call', reason: 'Shows the call once it is approved, running or done.' },
        { id: 'ai-conversation', reason: 'Provides `approveTool` and `denyTool`.' },
        { id: 'confirm-dialog', reason: 'Confirmation for actions the person started themselves.' },
        { id: 'ai-tool-result-card', reason: 'Preview of what the approved action produced.' },
      ],
    },
    dependencies: {
      packages: ['react'],
      components: [
        'button',
        'badge',
        'checkbox',
        'form-field',
        'radio-group',
        'text-field',
        'ai-message-branch',
        'ai-tool-call',
      ],
    },
    testing: {
      unit: [
        'Readable arguments, risk badge, group name and assertive announcement.',
        'Approve without and with edited arguments; invalid JSON blocks approval and refocuses the editor.',
        'Deny with and without a reason; state resets for a new call id.',
        'Always allow runs before approve and is hidden for destructive risk.',
        'A plain confirmation: `showArguments={false}`, `allowReason={false}` and `showRisk={false}` leave the question with two buttons; an empty eyebrow renders nothing; every string, including the empty-value stand-in, can be replaced.',
        'Destructive: danger button, consequence as description, focus on Deny; focusOnMount to Approve for low risk; no focus taken by default.',
        'Focus stays on the card after deciding; outcome for non-pending parts.',
        'Expiry with fake timers: the visible clock, the three polite notices, `onExpire` once, the expired state with no Approve; timed-out and failed outcomes.',
        '`onAskAgain` shows Ask again only for expired, timed-out and failed; the reason and its evidence are shown and the reason is part of the description.',
        'Scope choice replaces the checkbox, passes `{ scope }`, calls `onAlwaysAllow` for `always`, and is not offered for destructive risk.',
        'The approve shortcut approves for medium risk, is absent for high and destructive, and does nothing without the prop.',
        'AiToolApprovalQueue: one request at a time, position, Previous and Next, the next request after a decision with focus kept on the queue, the requests waiting behind it (`showWaiting`), SSR.',
        'End to end with useAiConversation and mockTransport: approve continues the reply to idle.',
      ],
      axe: true,
      ssr: true,
    },
  },
} satisfies ComponentDocs;
