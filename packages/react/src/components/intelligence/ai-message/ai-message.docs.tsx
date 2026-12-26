import { useState } from 'react';
import { AiMessageView, type AiMessage } from '@rookcom/monarch-react/ai';
import type { ComponentDocs } from '../../../internal/component-docs.js';
// The scenario of the primary example, shared with iOS and Android (CROSS-PLATFORM.md section 8).
import fixture from './ai-message.fixture.json';

const AT = fixture.data.createdAt;

const QUESTION: AiMessage = {
  id: 'q1',
  role: 'user',
  createdAt: AT,
  parts: [
    { type: 'text', text: 'Summarise the meeting notes and list the next steps.', state: 'done' },
  ],
};

const ANSWER: AiMessage = {
  id: 'a1',
  role: 'assistant',
  createdAt: AT,
  agent: fixture.data.agent,
  branch: fixture.data.branch,
  parts: [
    {
      type: 'reasoning',
      text: fixture.data.reasoning.text,
      state: 'done',
      durationMs: fixture.data.reasoning.durationMs,
    },
    {
      type: 'tool-call',
      id: fixture.data.tool.id,
      name: fixture.data.tool.name,
      input: { query: fixture.data.tool.query },
      state: 'succeeded',
      startedAt: fixture.data.tool.startedAt,
      endedAt: fixture.data.tool.endedAt,
    },
    { type: 'text', text: fixture.data.answer, state: 'done' },
    { type: 'source', ...fixture.data.source, kind: 'doc' },
    { type: 'citation', ...fixture.data.citation },
    { type: 'file', ...fixture.data.file },
  ],
};

function EditDemo() {
  const [message, setMessage] = useState(QUESTION);
  const [editing, setEditing] = useState(false);
  return (
    <AiMessageView
      message={message}
      timeZone="Europe/London"
      actionsVisibility="always"
      onEdit={() => setEditing(true)}
      editing={editing}
      onEditCancel={() => setEditing(false)}
      onEditSubmit={(text) => {
        setEditing(false);
        setMessage({ ...message, parts: [{ type: 'text', text, state: 'done' }] });
      }}
    />
  );
}

function AnswerDemo() {
  const [message, setMessage] = useState(ANSWER);
  return (
    <AiMessageView
      message={message}
      timeZone="Europe/London"
      actionsVisibility="always"
      locale={fixture.data.locale}
      onRegenerate={() => {}}
      onFeedback={(feedback) => setMessage({ ...message, feedback })}
      onBranch={(index) => setMessage({ ...message, branch: { index, count: 2 } })}
    />
  );
}

export default {
  id: 'ai-message',
  title: 'AiMessageView',
  summary:
    'One chat message: streaming text, reasoning, tool calls, sources, files and errors in order.',
  sections: {
    purpose: {
      summary:
        'Renders one `AiMessage` with its parts in the order the model produced them, the layout for its role, an action toolbar, a branch switcher and inline editing for the person’s messages. AiThread uses it for every row.',
      useWhen: [
        'You render a conversation yourself, or a single message outside AiThread.',
        'You need the default part rendering and want to override only some parts with `renderPart`.',
      ],
      avoidWhen: [
        'People talk to people: use MessageRow.',
        'You only show answer text: use AiStreamingText.',
      ],
    },
    designPrinciples: {
      items: [
        'Parts render in model order; nothing is regrouped except sources, which form one numbered list at the first source.',
        'The person’s message is an end-aligned bubble; the assistant’s is full width under its avatar, marked with the Bot glyph (never sparkles).',
        'Model output is untrusted: links pass `isSafeUrl` and get `rel="noopener noreferrer nofollow"`; no raw HTML.',
        'Every part type has a default, and the default is the full component: AiReasoning, AiToolCall (a plain-words name, never the raw tool id as the title), AiSourceList and the AiCitation card. A plan is a read-only step list, or an AiPlan with Approve and Reject once `onApprovePlan` or `onRejectPlan` is given. Artifact, generative UI and edit-proposal parts render once `onOpenArtifact`, `uiRegistry` or `getEditHunks` is given. `renderPart` replaces any of them.',
        '`partsVariant="compact"` keeps the one-line rows for dense surfaces (a side panel, a log).',
        '`activityVariant="trace"` goes further: all of a reply’s reasoning and tool calls become one AiActivityTrace line (“Worked for 42s”) where the first of them stood, with typed lines for searches and file edits (`activityOptions.classifyTool`). A call waiting for approval keeps its own card.',
        'Three or more tool calls in a row fold into one AiToolCallGroup line (“Ran 4 steps”) that expands to the calls, so a reply that took many steps stays short. `toolGroupMin` changes the threshold (`0` never groups); a call waiting for approval is never folded away.',
      ],
    },
    apiReference: {
      source: 'typescript',
      notes: [
        'The ref goes to the `<article>`.',
        'Callbacks receive the message as their last argument, so one set of props can serve a whole thread.',
        '`onCopy` defaults to writing the message text to the clipboard; `onCopy={false}` hides Copy.',
        'A `memory` part renders as an AiMemoryChip that says what happened: "Remembered:" for `write`, "Used memory:" for `read` and "Forgot:" for `forget` (`messages.memoryActions`), with the `scope` after the text. `onForgetMemory` and `onEditMemory` add Forget and Edit to memories the reply just saved; reads and forgets have no controls.',
        'A message with `queued: true` (written while offline) shows a dashed bubble and "Queued. It will send when you are back online." in place of its toolbar; `onCancelQueued` adds Cancel.',
        'An error part with `resumable: true` shows Resume beside Try again when `onResume` is given. `useAiMessageWiring` wires `onResume` to `resumeRun` and `onCancelQueued` to `cancelQueued`.',
      ],
    },
    typedProperties: { source: 'typescript' },
    variants: {
      items: [
        {
          prop: 'message.role',
          values: ['user', 'assistant', 'system', 'tool'],
          description:
            'Layout, exposed as `data-role`: bubble, full width with header, or centred muted text.',
        },
        {
          prop: 'partsVariant',
          values: ['rich', 'compact'],
          description:
            'How reasoning, tool calls, sources, citations and plans are drawn: the full components (default) or one-line rows.',
        },
        {
          prop: 'activityVariant',
          values: ['parts', 'trace'],
          description:
            'Reasoning and tool calls where they happened (default), or gathered into one AiActivityTrace.',
        },
        {
          prop: 'actionsVisibility',
          values: ['hover', 'always'],
          description: 'See AiMessageActions.',
        },
      ],
    },
    states: {
      items: [
        {
          name: 'Streaming',
          attribute: 'data-streaming (aria-busy="true" with announce={false})',
          description: 'A text or reasoning part is streaming; the toolbar is hidden.',
        },
        {
          name: 'Editing',
          attribute: 'data-editing',
          description: 'The person’s message is replaced by a textarea with Save and Cancel.',
        },
        {
          name: 'Reasoning',
          description:
            'A closed `<details>` "Thought for Ns"; "Thinking…" while streaming; "Reasoning hidden" when redacted.',
        },
        {
          name: 'Tool call',
          attribute: 'data-state on .mn-ai-message__tool-call (compact: .mn-ai-message__tool)',
          description:
            'An AiToolCall: the tool in plain words, state text and icon, duration once known, input and output on expand. Compact shows one row.',
        },
      ],
    },
    interaction: {
      items: [
        'Branch switcher "‹ 2 / 3 ›" calls `onBranch(index, message)`; ends are disabled.',
        'Error parts render AiErrorMessage from the part’s `code`; the provider text goes in its collapsed technical details, or becomes the description with `errorMessageProps={{ detailsPlacement: "description" }}`. `errorMessageProps` also replaces the title and description per kind (`messages.titles`, `messages.descriptions`) and adds the other actions; pass a function to decide per error. Retryable ones show Try again, calling `onRetry(message)`.',
        'A citation marker opens a card with the source and the quoted passage; `onOpenSource` opens the source in the product instead of its URL. Compact citations link to their numbered source.',
        'A `question` part is an AiQuestion card: the person picks or types an answer and `onAnswerQuestion(questionId, answers, message)` gets it (`onSkipQuestion` when they skip everything). `useAiMessageWiring` sets both from `answerQuestion` and `skipQuestion`. Without `onAnswerQuestion` the question is shown read-only.',
        'With `onApprovePlan` or `onRejectPlan` a plan can be edited, approved or rejected in place; a plan whose steps already started (or whose `decision` says so) shows no buttons.',
        '`renderPart` returning `undefined` keeps the default, `null` renders nothing.',
      ],
    },
    keyboard: {
      items: [
        { keys: 'Enter (editing)', action: 'Saves the edit.' },
        { keys: 'Shift+Enter (editing)', action: 'New line.' },
        {
          keys: 'Escape (editing)',
          action: 'Cancels the edit, without stopping a reply in the thread.',
        },
        {
          keys: 'Enter / Space on the reasoning summary',
          action: 'Opens or closes the reasoning.',
        },
      ],
      notes: ['The toolbar keys are listed on AiMessageActions.'],
    },
    accessibility: {
      role: 'article',
      name: 'None; the content starts with a visually hidden "Assistant said:" / "You said:" prefix.',
      items: [
        'The AI-generated identification is the visually hidden prefix (`messages.assistantSaid`), one approach used everywhere.',
        'While streaming, the article gets `aria-busy="true"` when `announce={false}` (inside AiThread, which announces). With `announce` on, AiStreamingText marks only its own content busy, because a busy ancestor would silence its live region.',
        'Reasoning and tool calls use native `<details>`/`<summary>`; a tool call’s state is an icon and text, never colour alone.',
        'Tool calls follow the message’s `announce`: inside AiThread (which owns the one live region) they do not announce themselves.',
        'The avatar is decorative because the name is shown next to it; icons are hidden from assistive technology.',
        'Streamed text announces itself unless `announce={false}` (AiThread owns announcements). “Response complete” follows the whole reply, not the end of one text part.',
        'Model-written text has `dir="auto"`, so a right-to-left answer reads correctly in a left-to-right interface.',
        'An error part is announced once; scrolling it back into a virtualised thread does not announce it again.',
        'A tool call waiting for approval is an AiToolApproval card (Approve, Deny, optional “Always allow” or a scope choice) when `onApproveTool` or `onDenyTool` is set. Several at once stack by default; `approvalsVariant="queue"` shows one at a time with its position. `onExpireTool` is called when a call’s deadline passes.',
      ],
    },
    responsive: {
      items: [
        'Bubbles are at most 85% wide; long words and URLs wrap.',
        'Logical properties throughout, so RTL mirrors the bubble side and branch chevrons.',
        '44px targets on coarse pointers.',
      ],
    },
    theme: {
      items: [
        'AI identity uses `--mn-color-ai-*` (avatar, badge, citations); reasoning uses `--mn-color-ai-thinking`, tool rows `--mn-color-ai-tool`.',
        'Forced colours add borders to bubbles, tool rows, chips and badges.',
      ],
    },
    examples: {
      items: [
        {
          title: 'Assistant answer with reasoning, tool, sources and file',
          stack: true,
          render: () => <AnswerDemo />,
        },
        { title: 'The person’s message with inline edit', stack: true, render: () => <EditDemo /> },
      ],
    },
    doDont: {
      do: [
        'Pass `onApproveTool` and `onDenyTool` (e.g. `conversation.approveTool` and `conversation.denyTool`) so tool calls waiting for approval can be decided in place.',
        'Pass `useAiConversation().agent` as `agent` when messages do not carry one.',
        'Pass `onOpenArtifact`, `uiRegistry` and `getEditHunks` for artifacts, generative UI and edit proposals; keep them and `renderPart` stable (module level or `useCallback`), because the message is memoised and re-renders only when a prop changes.',
      ],
      dont: [
        'Do not render model HTML yourself inside a part.',
        'Do not use sparkle icons for the assistant.',
      ],
    },
    related: {
      items: [
        { id: 'ai-thread', reason: 'The conversation list that renders this per message.' },
        { id: 'ai-message-actions', reason: 'The toolbar it includes.' },
        { id: 'ai-streaming-text', reason: 'Renders its text parts.' },
        { id: 'ai-error-message', reason: 'Renders its error parts.' },
      ],
    },
    dependencies: {
      packages: ['react'],
      components: [
        'button',
        'copy-button',
        'spinner',
        'avatar',
        'ai-activity-trace',
        'ai-artifact-card',
        'ai-chain-of-steps',
        'ai-citation',
        'ai-conversation',
        'ai-edit-proposal',
        'ai-error-message',
        'ai-generative-ui',
        'ai-memory-chip',
        'ai-message-actions',
        'ai-message-branch',
        'ai-plan',
        'ai-question',
        'ai-reasoning',
        'ai-source-list',
        'ai-streaming-text',
        'ai-tool-approval',
        'ai-tool-call',
      ],
    },
    testing: {
      unit: [
        'Parts render in order; unknown types render nothing.',
        'Default parts are the full components, in order: AiReasoning, AiToolCall (plain-words name, state, duration, input and output on expand), AiSourceList and the AiCitation card; `toolCallProps`, translated states and `onOpenSource` reach them.',
        'A plan renders AiPlan with Approve and Reject when handlers are given, and no buttons once its steps started; `planProps` as a function reach the running plan with its part.',
        'Compact: tool row name, state and duration; sources with safe links only, citations link to them; reasoning details label, live label, redacted.',
        'Actions wired by role; hidden while streaming; built-in Copy.',
        'Branch switcher label, callbacks, disabled ends.',
        'Edit mode keyboard: Enter, Shift+Enter, Escape without propagation.',
        'Error part retry; `errorMessageProps` (object or function) reach the error card; renderPart override.',
        'A pending tool call renders AiToolApproval when `onApproveTool` or `onDenyTool` is set; `awaiting-result` is labelled.',
        'Three or more tool calls in a row fold into one group; two stay cards; text between calls starts a new run; a waiting call stays out; `toolGroupMin` tunes or turns it off; compact never groups.',
        '`activityVariant="trace"` gathers reasoning and tool calls into one trace before the text, classifies tools, and leaves a waiting call as its own card.',
        '`streamingTextProps` reach the answer text.',
        'A `question` part renders AiQuestion: answers and a skip reach `onAnswerQuestion` and `onSkipQuestion`; without a handler it is read-only.',
        '`approvalsVariant="queue"` shows several waiting calls one at a time; the chosen scope reaches `onApproveTool`; a call whose approval expired says so.',
        'Finish notices for `length`, `content-filter` and `refusal`; the retry countdown comes from `retryAfterMs`.',
        'Error parts are announced once, not again when the message remounts; model text has `dir="auto"`.',
        'Memory parts render as chips with the action in words, the scope, translated strings and a `renderPart` override; Forget shows only on a saved memory.',
        'A queued message is marked, has no toolbar and can be cancelled; Resume shows only on a resumable error; the wiring provides both callbacks.',
      ],
      axe: true,
      ssr: true,
    },
  },
} satisfies ComponentDocs;
