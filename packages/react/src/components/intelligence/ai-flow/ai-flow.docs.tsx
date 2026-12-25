import { useState } from 'react';
import {
  AiFlow,
  type AiAutomation,
  type AiAutomationCatalog,
  type AiAutomationRun,
} from '@rookcom/monarch-react/ai';
import type { ComponentDocs } from '../../../internal/component-docs.js';
import { InboxIcon, ListIcon, PencilIcon, UsersIcon } from '../../../internal/docs-demo.js';
import fixture from './ai-flow.fixture.json';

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

const RUN: AiAutomationRun = {
  start: { state: 'done', detail: 'Visit request from Lena Fischer', duration: '0.1 s' },
  large: { state: 'done', detail: '12 guests, Portuguese', duration: '0.1 s' },
  guide: { state: 'running' },
  desk: { state: 'skipped' },
  note: { state: 'waiting' },
};

function Editor({ initial }: { initial: AiAutomation }) {
  const [automation, setAutomation] = useState(initial);
  return <AiFlow value={automation} onChange={setAutomation} catalog={CATALOG} />;
}

export default {
  id: 'ai-flow',
  title: 'AiFlow',
  summary: 'An automation drawn as a flow of a trigger, conditions and actions.',
  sections: {
    purpose: {
      summary:
        'Shows what starts an automation, what it checks and what it does, in the order it happens. People can change it in place, and the same drawing shows how a run went.',
      useWhen: [
        'An automation has more than one step, or takes a different path in some cases.',
        'People need to check what the assistant set up before they turn it on.',
        'Showing where a run is, or why it stopped.',
      ],
      avoidWhen: [
        'One trigger and one or two actions: AiAutomationSentence says it in a line, with the same value.',
        'The steps of a task the assistant is working through: use AiPlan.',
        'Free drawing, or boxes people place themselves.',
      ],
    },
    designPrinciples: {
      items: [
        'It lays itself out. There is nothing to line up and no line to connect.',
        'Read it from top to bottom, by eye or by ear: on the page it is an ordered list.',
        'A step opens where it stands, so its details never hide the flow around it.',
        'What is missing is said on the step it is missing from.',
      ],
    },
    apiReference: {
      source: 'typescript',
      notes: [
        '`value` is an `AiAutomation`: `{ trigger, steps }`. A condition is a step with `conditions`, `match`, and two lists of steps, `then` and `otherwise`. Steps after it run whichever way it went.',
        '`catalog` holds the triggers and actions you offer, with the parts people fill in (`params`), and the `fields` a condition can test. Without fields, conditions are not offered.',
        '`aiAutomationProblems(value, catalog)` lists what is still missing; an empty list means it can run. `describeAiAutomation(value, catalog)` writes it as one line of text.',
        '`aiAutomationModel` holds the functions the editor itself uses, such as `insertStep` and `removeStep`, for a view of your own.',
        'While `run` is given, the flow shows that run and cannot be edited.',
        'Give the flow a height with `style` or a class; without one it grows with its steps, up to 44rem.',
      ],
    },
    typedProperties: { source: 'typescript' },
    variants: {
      items: [
        {
          prop: 'value.steps[].kind',
          values: ['action', 'condition'],
          description:
            'An action does one thing. A condition tests fields, joined by “and” or “or”, and continues under “Yes” or “Otherwise”.',
        },
      ],
    },
    states: {
      items: [
        {
          name: 'Editing',
          attribute: 'data-editable',
          description: '`onChange` is given: steps can be added, moved, filled in and removed.',
        },
        {
          name: 'Read-only',
          description: '`readOnly`, or no `onChange`: steps still open to show their details.',
        },
        {
          name: 'Open step',
          attribute: 'data-selected',
          description: 'Its fields, or its details when it cannot be edited.',
        },
        {
          name: 'Running',
          attribute: 'data-run="waiting | running | done | failed | skipped"',
          description: 'An icon and a word on every step. A failure says why on the step itself.',
        },
        {
          name: 'Something missing',
          description: 'A warning icon with what is missing, for example “Channel missing”.',
        },
        { name: 'Empty', description: 'One place to start: “Choose a trigger”.' },
        { name: 'Loading', attribute: 'aria-busy', description: 'Three placeholder steps.' },
        { name: 'Not loaded', description: '`error`, with “Try again” when `onRetry` is given.' },
      ],
    },
    interaction: {
      items: [
        'Press a step to open or close it. Press + on a line to add a step there.',
        'Drag a step by its icon to any place in the flow, in or out of a branch. A condition moves with everything under it.',
        'Removing a step offers Undo until something else changes.',
        'Drag the canvas, scroll or swipe to pan. Hold Ctrl or ⌘ and scroll, or pinch on a trackpad, to zoom.',
      ],
    },
    keyboard: {
      items: [
        { keys: 'Tab', action: 'Moves through the steps and their buttons in the order they run.' },
        { keys: 'Enter / Space', action: 'Opens or closes the step.' },
        {
          keys: 'Alt + ↑ / ↓',
          action: 'Moves the step one place, in and out of branches. Also in its menu.',
        },
        { keys: 'Delete / Backspace', action: 'Removes the step.' },
        { keys: 'Escape', action: 'Closes the open step, or cancels a drag.' },
        { keys: '+ / − / 0', action: 'Zoom in, zoom out, fit to view.' },
      ],
      notes: [
        'After adding or moving, focus is on that step; after removing, on the one that takes its place.',
      ],
    },
    accessibility: {
      role: 'group',
      name: '“Automation” (`messages.label`), or your own `aria-label`',
      items: [
        'Steps are items of an ordered list; the two branches are a list inside their condition, each named by its label.',
        'Each step is a button named by its kind, name, details and what is missing, with `aria-expanded`.',
        'Moves, removals and each change in a run are announced politely.',
        'Lines, dots and the drag handle are hidden from assistive technology.',
      ],
    },
    responsive: {
      items: [
        'In a space up to 40rem wide it is one column: branches follow one another, set in under their condition. Nothing scrolls sideways at 320px.',
        'In a wider space the flow fits the width at first, never smaller than 75%.',
      ],
    },
    theme: {
      items: [
        'Neutral throughout: steps on `--mn-color-bg-surface`, lines in `--mn-color-border-strong`. Only state icons have a colour.',
        'Forced colours: borders and lines in CanvasText, no dots.',
        'Reduced motion: nothing fades or moves by itself.',
      ],
    },
    examples: {
      items: [
        { title: 'Edit a flow', stack: true, render: () => <Editor initial={AUTOMATION} /> },
        {
          title: 'A run',
          stack: true,
          render: () => <AiFlow value={AUTOMATION} catalog={CATALOG} run={RUN} />,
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
        'Name triggers and actions the way people say them: “Send a message”, not “message.send”.',
        'Say in `run[id].detail` what happened, or what to do about a failure.',
      ],
      dont: [
        'Do not turn an automation on because the flow is complete: that is the person’s call.',
        'Do not nest conditions more than two deep; split the automation instead.',
      ],
    },
    related: {
      items: [
        {
          id: 'ai-automation-sentence',
          reason: 'The same automation, written as one sentence.',
        },
        { id: 'condition-editor', reason: 'The conditions alone, without a flow.' },
        { id: 'ai-plan', reason: 'What the assistant is about to do, for approval.' },
      ],
    },
    dependencies: {
      packages: ['react'],
      components: [
        'button',
        'skeleton',
        'spinner',
        'form-field',
        'text-field',
        'dropdown-menu',
        'condition-editor',
      ],
    },
    testing: {
      unit: [
        'Reads as an ordered list with both branches; every step is named by kind and details.',
        'Adds an action and a condition between steps and in a branch, and focuses the new step.',
        'Moves a step with Alt and arrow keys, from its menu and by dragging, across branches.',
        'Removes with Delete, moves focus on, and undoes.',
        'Fills in a part, a trigger and conditions; says what is missing.',
        'Shows and announces a run; is read-only during it.',
        'Empty, loading and error states.',
        'The list helpers: problems, text, slots and moves.',
      ],
      axe: true,
      ssr: true,
    },
  },
} satisfies ComponentDocs;
