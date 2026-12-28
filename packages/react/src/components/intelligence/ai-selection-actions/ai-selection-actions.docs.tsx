import { useState } from 'react';
import { AiSelectionActions, type AiSelectionRequest } from '@rookcom/monarch-react/ai';
import type { ComponentDocs } from '../../../internal/component-docs.js';
import fixture from './ai-selection-actions.fixture.json';

const { text: TEXT, selection: PASSAGE, replacement: SHORTER } = fixture.data;
const START = TEXT.indexOf(PASSAGE);

/** Stands in for a call to your assistant. */
async function askAssistant(request: AiSelectionRequest, signal: AbortSignal) {
  await new Promise((resolve) => setTimeout(resolve, 900));
  signal.throwIfAborted();
  if (request.action?.kind === 'answer')
    return 'Volunteers have one hour, from eight to nine, to get the hall ready.';
  return request.selection === PASSAGE ? SHORTER : request.selection.trim();
}

function Passage() {
  const [text, setText] = useState(TEXT);
  return (
    <AiSelectionActions
      defaultSelection={{ start: START, end: TEXT.length }}
      onRequest={askAssistant}
      onAccept={(change) => setText(change.result)}
      onUndo={(change) => setText(change.text)}
    >
      <p>{text}</p>
    </AiSelectionActions>
  );
}

function FieldDemo() {
  const [note, setNote] = useState(TEXT);
  return (
    <AiSelectionActions onRequest={askAssistant}>
      <textarea
        className="mn-input mn-textarea"
        aria-label="Note to volunteers"
        rows={5}
        value={note}
        onChange={(event) => setNote(event.target.value)}
      />
    </AiSelectionActions>
  );
}

export default {
  id: 'ai-selection-actions',
  title: 'AiSelectionActions',
  summary: 'Select a passage and hand it to the assistant to explain or rewrite.',
  sections: {
    purpose: {
      summary:
        'Wrap any text or fields. When someone selects a passage, a small bar appears beside it: describe a change, or pick a quick action. The result comes back as a suggestion to accept or reject.',
      useWhen: [
        'People read or edit longer text and want help with one part of it.',
        'The same quick actions apply to any passage: explain, improve, shorten, change the tone.',
      ],
      avoidWhen: [
        'Asking about a whole page or record: use AiAssistantPanel.',
        'Your editor opens the prompt itself, with ⌘K for example: use AiInlinePrompt.',
        'Reviewing several edits at once: use AiEditProposal.',
      ],
    },
    designPrinciples: {
      items: [
        'The words come first. The bar sits beside the selection, never on it, and moves to the other side when there is no room.',
        'Nothing changes until the person accepts, and one press undoes it.',
        'The passage stays marked from the first press to the last, so it is always clear what the assistant is working on.',
      ],
    },
    apiReference: {
      source: 'typescript',
      notes: [
        '`onRequest(request, signal)` gets the whole `text`, the `selection` with its `start` and `end`, the `instruction`, and the `action` (null when the person typed). Return the new text, or `{ answer }` for words that change nothing.',
        'An input or textarea is updated for you, as if the person had typed: a controlled field gets its `onChange`, and the browser’s own undo works.',
        'For any other text, put `change.result` in place in `onAccept` and `change.text` back in `onUndo`. Offsets count in the text of `children`.',
        'Without `onAccept`, text outside fields is read-only: a suggestion can be copied, not applied. Read-only fields work the same way.',
        'Password fields are never read.',
      ],
    },
    typedProperties: { source: 'typescript' },
    variants: {
      items: [
        {
          prop: 'actions[].kind',
          values: ['edit', 'answer'],
          description:
            '`edit` (default) suggests new text to accept or reject. `answer` shows words to read. Actions with the same `group` share a heading in the menu.',
        },
      ],
    },
    states: {
      items: [
        {
          name: 'Idle',
          attribute: 'data-status="idle"',
          description: 'The field, the first actions, and the rest in a menu.',
        },
        {
          name: 'Working',
          attribute: 'data-status="working"',
          description: 'What is being done, and Stop. The passage stays marked.',
        },
        {
          name: 'Suggestion',
          attribute: 'data-status="proposal"',
          description: 'What goes and what comes in, with Accept, Reject and Try again.',
        },
        {
          name: 'Answer',
          attribute: 'data-status="answer"',
          description: 'Words to read, with Copy and Done.',
        },
        {
          name: 'Updated',
          attribute: 'data-status="accepted"',
          description: '“Text updated” with Undo, until the person carries on.',
        },
        {
          name: 'Failed',
          attribute: 'data-status="failed"',
          description:
            '“That didn’t work.” with Try again. If the text changed in the meantime, it says so and changes nothing.',
        },
      ],
    },
    interaction: {
      items: [
        'The bar appears once the selection settles: when the pointer is released, or a moment after the last key or touch.',
        'Pressing outside closes the bar. It does not discard work in progress or a suggestion: those close with Stop, Reject or Escape.',
        'Stop aborts the request’s signal and returns to the actions.',
      ],
    },
    keyboard: {
      items: [
        { keys: 'Shift + arrow keys', action: 'Select text; the bar appears.' },
        { keys: 'Tab', action: 'Moves from the selected text into the bar, then through it.' },
        { keys: 'Enter', action: 'In the field, sends the described change.' },
        { keys: 'Escape', action: 'Closes the bar and gives the selection back.' },
      ],
      notes: [
        'Focus is never taken: it stays in the text until the person presses Tab.',
        'To select with the keyboard in text that is not a field, people turn on caret browsing (F7 in most browsers) or use their screen reader.',
      ],
    },
    accessibility: {
      role: 'dialog (not modal)',
      name: '“Edit selection” (`messages.label`)',
      items: [
        'The bar, the work, the result and the outcome are announced politely; a failure is announced as an alert.',
        'Removed text is struck through and read as “Deleted”, added text as “Inserted”: never colour alone.',
        'When the focused button goes away, focus moves to the next step in the bar, and back to the text at the end.',
      ],
    },
    responsive: {
      items: [
        'Up to 30rem wide the bar sits across the bottom of the screen, above the on-screen keyboard and the home indicator. The page scrolls if the passage would be behind it.',
        'On touch screens every control has a 44px tap area and the field uses 16px text, so the page does not zoom.',
      ],
    },
    theme: {
      items: [
        'Neutral ink on `--mn-color-bg-raised`; the mark is the text colour at 14%, so it follows every theme.',
        'Forced colours: the mark becomes a Highlight outline.',
        'Reduced motion: no fade and no pulse while working.',
      ],
    },
    examples: {
      items: [
        {
          title: 'Edit a passage',
          stack: true,
          stage: { align: 'center' },
          render: () => <Passage />,
        },
        { title: 'In a field', stack: true, render: () => <FieldDemo /> },
        {
          title: 'Your own actions, on text people only read',
          stack: true,
          render: () => (
            <AiSelectionActions
              onRequest={askAssistant}
              actions={[
                { id: 'explain', label: 'Explain', kind: 'answer' },
                { id: 'translate', label: 'Translate', kind: 'answer' },
              ]}
            >
              <p>{TEXT}</p>
            </AiSelectionActions>
          ),
        },
      ],
    },
    doDont: {
      do: [
        'Put the two actions people use most first; the rest go in the menu.',
        'Stop the request when `signal` aborts.',
      ],
      dont: [
        'Do not apply a suggestion before it is accepted.',
        'Do not wrap a whole page: wrap the text the actions make sense for.',
      ],
    },
    related: {
      items: [
        { id: 'ai-inline-prompt', reason: 'The prompt alone, placed by your editor.' },
        { id: 'ai-inline-diff', reason: 'Accept or reject changes one by one in the text.' },
        { id: 'ai-ghost-text', reason: 'Suggests how to continue while someone types.' },
      ],
    },
    dependencies: {
      packages: ['react'],
      components: [
        'button',
        'copy-button',
        'spinner',
        'dropdown-menu',
        'popover',
        'ai-edit-proposal',
        'ai-inline-diff',
        'ai-tone-picker',
      ],
    },
    testing: {
      unit: [
        'A selection in a field, and in ordinary text, opens the bar without taking focus; Tab enters it; Escape closes it and gives the selection back.',
        'A quick action, a menu action and a typed change send the right request.',
        'Accept updates a controlled field through its onChange; Undo puts it back; Reject changes nothing.',
        'Ordinary text: onAccept and onUndo get the whole text; without onAccept the suggestion can only be copied.',
        'Stop aborts; a failure can be tried again; text that changed in the meantime is left alone.',
        'Password fields and disabled wrappers are ignored.',
      ],
      axe: true,
      ssr: true,
    },
  },
} satisfies ComponentDocs;
