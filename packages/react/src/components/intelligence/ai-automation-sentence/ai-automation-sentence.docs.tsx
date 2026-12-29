import { useState } from 'react';
import {
  AiAutomationSentence,
  type AiAutomation,
  type AiAutomationCatalog,
  type AiAutomationTestResult,
} from '@rookcom/monarch-react/ai';
import type { ComponentDocs } from '../../../internal/component-docs.js';
import { InboxIcon, ListIcon, PencilIcon, UsersIcon } from '../../../internal/docs-demo.js';
import fixture from './ai-automation-sentence.fixture.json';

const AUTOMATION = fixture.data as AiAutomation;

const CATALOG: AiAutomationCatalog = {
  triggers: [
    {
      type: 'form.submitted',
      label: 'Form submitted',
      phrase: 'a form is submitted',
      icon: <ListIcon />,
      params: [
        {
          id: 'form',
          label: 'Form',
          placeholder: 'any form',
          before: 'in',
          required: false,
          options: [
            { value: 'visit', label: 'Visit request' },
            { value: 'contact', label: 'Contact form' },
          ],
        },
      ],
    },
  ],
  actions: [
    {
      type: 'message.send',
      label: 'Send a message',
      phrase: 'send a message',
      icon: <InboxIcon />,
      params: [
        {
          id: 'channel',
          label: 'Channel',
          placeholder: 'a channel',
          before: 'to',
          options: [
            { value: 'front', label: 'Front desk' },
            { value: 'events', label: 'Events team' },
          ],
        },
      ],
    },
    {
      type: 'person.assign',
      label: 'Assign a person',
      phrase: 'assign it',
      icon: <UsersIcon />,
      params: [
        {
          id: 'person',
          label: 'Person',
          placeholder: 'someone',
          before: 'to',
          options: [
            { value: 'amara', label: 'Amara Okafor' },
            { value: 'jonas', label: 'Jonas Weber' },
          ],
        },
      ],
    },
    {
      type: 'note.add',
      label: 'Add a note',
      phrase: 'add a note',
      icon: <PencilIcon />,
      description: 'Saves the answers with the visit',
    },
  ],
  fields: [
    { value: 'guests', label: 'Guests', type: 'number' },
    {
      value: 'language',
      label: 'Language',
      type: 'select',
      options: [
        { value: 'en', label: 'English' },
        { value: 'pt', label: 'Portuguese' },
      ],
    },
  ],
};

const pause = () => new Promise<void>((resolve) => setTimeout(resolve, 900));

async function test(automation: AiAutomation): Promise<AiAutomationTestResult> {
  await pause();
  const ids = [automation.trigger, ...automation.steps].flatMap((step) => (step ? [step.id] : []));
  return { ok: true, steps: Object.fromEntries(ids.map((id) => [id, { state: 'done' }])) };
}

function Editor({ initial }: { initial: AiAutomation }) {
  const [automation, setAutomation] = useState(initial);
  return (
    <AiAutomationSentence
      value={automation}
      onChange={setAutomation}
      catalog={CATALOG}
      onTest={test}
      onEnabledChange={pause}
    />
  );
}

export default {
  id: 'ai-automation-sentence',
  title: 'AiAutomationSentence',
  summary: 'An automation written as one sentence, with every part open to change.',
  sections: {
    purpose: {
      summary:
        'Lets people write an automation the way they would say it, and check it the same way. Each part is a tag they can open; what is missing is marked where it belongs.',
      useWhen: [
        'An automation is a trigger and a few actions, with at most one condition.',
        'The assistant drafted an automation and a person should check it before it runs.',
      ],
      avoidWhen: [
        'Several conditions, or a run to follow: use AiFlow with the same value.',
        'Conditions alone, such as a saved filter: use ConditionEditor.',
      ],
    },
    designPrinciples: {
      items: [
        'It reads as a sentence at every moment, also when it is not finished.',
        'Typing and picking lead to the same place; neither is needed for the other.',
        'A gap is shown in the sentence, not in a list of errors.',
        'Nothing runs until the person turns it on.',
      ],
    },
    apiReference: {
      source: 'typescript',
      notes: [
        '`value` and `catalog` are the same as for `AiFlow`, so an app can switch between the two. `phrase` and `before` are the words used in the sentence: “send a message”, “to”.',
        'New steps go at the end of the sentence. After a condition that is inside it; “otherwise” and “either way” are offered to leave it.',
        '`onTest` gets an `AbortSignal`, aborted by “Stop” and by any edit. Return `steps` to show how each one went.',
        '`onEnabledChange` is only called when nothing is missing. `value.enabled` changes after it resolves.',
        'Editing does not turn an automation off. If yours should stop while it is edited, set `enabled` in `onChange`.',
      ],
    },
    typedProperties: { source: 'typescript' },
    variants: {
      items: [
        {
          prop: 'readOnly',
          values: ['false', 'true'],
          description: 'Read-only shows the sentence and its steps as text.',
        },
      ],
    },
    states: {
      items: [
        { name: 'Empty', description: 'One line to write on.' },
        {
          name: 'Something missing',
          attribute: 'data-missing',
          description: 'A dashed tag with the words of its placeholder, read as “missing”.',
        },
        {
          name: 'Complete',
          attribute: 'data-complete',
          description: 'The steps are listed in the order they happen.',
        },
        { name: 'Testing', description: '“Testing…” with “Stop”.' },
        {
          name: 'Tested',
          description: 'An icon and a word on every step, and one line for the whole test.',
        },
        { name: 'On', attribute: 'data-enabled', description: '“On” beside the title.' },
        { name: 'Not saved', description: 'Said beside the button; the state stays as it was.' },
      ],
    },
    interaction: {
      items: [
        'Type a few letters of a trigger, an action or a value and pick it. Words such as “when” and “then” can be typed or left out.',
        'Press a tag to change it. Another action keeps the parts both have.',
        '“Turn on” and “Test” go to the first missing part when there is one.',
      ],
    },
    keyboard: {
      items: [
        { keys: '↑ / ↓', action: 'Moves through the suggestions, or the list of an open tag.' },
        { keys: 'Enter', action: 'Takes the suggestion, or opens the tag.' },
        { keys: '← / →', action: 'Moves between the tags and the field.' },
        { keys: 'Home / End', action: 'On a tag: the first tag, or the field.' },
        {
          keys: 'Backspace / Delete',
          action:
            'Empties a part, or removes a step. In the empty field, Backspace goes to the last tag first.',
        },
        { keys: 'Ctrl + Z / ⌘ Z', action: 'Undoes the last change to the sentence.' },
        { keys: 'Escape', action: 'Closes the suggestions or the open tag.' },
      ],
    },
    accessibility: {
      role: 'group',
      name: 'Its title',
      items: [
        'The field is a combobox; its suggestions are a listbox, grouped by name.',
        'Tags are buttons inside the sentence. One still to fill in is read with “missing”.',
        'Additions, removals, test results and what is missing are announced politely.',
      ],
    },
    responsive: {
      items: [
        'The sentence wraps like text. Pickers stay within the screen at 320px.',
        'With a coarse pointer, lines and options are 44px apart.',
      ],
    },
    theme: {
      items: [
        'Tags use `--mn-color-bg-muted`. Only state icons have a colour.',
        'Forced colours: tags get an outline, dashed while missing.',
        'Reduced motion: nothing fades.',
      ],
    },
    examples: {
      items: [
        {
          title: 'Test it, then turn it on',
          stack: true,
          render: () => <Editor initial={AUTOMATION} />,
        },
        {
          title: 'Start from nothing',
          stack: true,
          render: () => <Editor initial={{ trigger: null, steps: [] }} />,
        },
      ],
    },
    doDont: {
      do: [
        'Write `phrase` so it reads on after “When” or “then”: “a form is submitted”, “send a message”.',
        'Make a test harmless, and say in `detail` what would have happened.',
      ],
      dont: [
        'Do not turn an automation on because the test worked: that is the person’s call.',
        'Do not hide a step the catalog no longer has; it is marked so people can replace it.',
      ],
    },
    related: {
      items: [
        { id: 'ai-flow', reason: 'The same automation, drawn with its branches.' },
        { id: 'condition-editor', reason: 'The conditions alone.' },
      ],
    },
    dependencies: {
      packages: ['react'],
      components: ['button', 'spinner', 'text-field', 'popover', 'condition-editor', 'ai-flow'],
    },
    testing: {
      unit: [
        'Writes a trigger, actions, a value and free text from typed words.',
        'Adds a condition, “otherwise” and “either way”.',
        'Changes a tag; moves, removes and undoes from the keyboard.',
        'Goes to what is missing instead of turning on.',
        'Tests, stops, shows results and drops them after an edit.',
        'Turns on and off, and keeps its state when that fails.',
        'Reads a branched AiFlow value.',
      ],
      axe: true,
      ssr: true,
    },
  },
} satisfies ComponentDocs;
