import { useRef, useState, type CSSProperties } from 'react';
import {
  AiFineTune,
  type AiFineTuneProposal,
  type AiFineTuneSection,
  type AiFineTuneValues,
} from '@rookcom/monarch-react/ai';
import type { ComponentDocs } from '../../../internal/component-docs.js';

const Squares = ({ at }: { at: [number, number][] }) => (
  <svg viewBox="0 0 16 16" width="16" height="16" fill="none" stroke="currentColor" aria-hidden>
    {at.map(([x, y]) => (
      <rect key={`${x}-${y}`} x={x} y={y} width="4" height="4" rx="1" strokeWidth="1.25" />
    ))}
  </svg>
);

const COLORS = [
  { value: 'surface', label: 'Surface', color: 'var(--mn-color-bg-surface)' },
  { value: 'subtle', label: 'Subtle', color: 'var(--mn-color-bg-subtle)' },
  { value: 'emphasis', label: 'Emphasis', color: 'var(--mn-color-bg-emphasis)' },
];

const SECTIONS: AiFineTuneSection[] = [
  {
    id: 'layout',
    title: 'Layout',
    fields: [
      {
        kind: 'choice',
        id: 'direction',
        label: 'Direction',
        options: [
          {
            value: 'row',
            label: 'Row',
            icon: (
              <Squares
                at={[
                  [1.5, 6],
                  [10.5, 6],
                ]}
              />
            ),
          },
          {
            value: 'column',
            label: 'Column',
            icon: (
              <Squares
                at={[
                  [6, 1.5],
                  [6, 10.5],
                ]}
              />
            ),
          },
        ],
      },
      { kind: 'number', id: 'padding', label: 'Padding', min: 0, max: 48, step: 4, unit: 'px' },
      { kind: 'number', id: 'gap', label: 'Gap', min: 0, max: 48, step: 4, unit: 'px' },
      { kind: 'number', id: 'radius', label: 'Radius', min: 0, max: 32, unit: 'px' },
      { kind: 'number', id: 'opacity', label: 'Opacity', min: 0, max: 100, step: 5, unit: '%' },
    ],
  },
  {
    id: 'content',
    title: 'Content',
    fields: [
      { kind: 'text', id: 'heading', label: 'Heading', maxLength: 40 },
      { kind: 'color', id: 'fill', label: 'Fill', options: COLORS },
      { kind: 'toggle', id: 'outline', label: 'Outline' },
    ],
  },
];
const VALUES: AiFineTuneValues = {
  direction: 'row',
  padding: 16,
  gap: 12,
  radius: 8,
  opacity: 100,
  heading: 'Office closed Friday',
  fill: 'surface',
  outline: true,
};
const SOFTER: AiFineTuneProposal = {
  id: 'softer',
  note: 'Rounder corners, more room and a quieter fill.',
  values: { radius: 20, padding: 24, fill: 'subtle' },
};

function Notice({ values }: { values: AiFineTuneValues }) {
  const style: CSSProperties = {
    boxSizing: 'border-box',
    display: 'flex',
    flexDirection: values.direction === 'column' ? 'column' : 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    gap: Number(values.gap),
    padding: Number(values.padding),
    borderRadius: Number(values.radius),
    opacity: Number(values.opacity) / 100,
    background: COLORS.find((c) => c.value === values.fill)?.color,
    border: `1px solid ${values.outline ? 'var(--mn-color-border-default)' : 'transparent'}`,
    color: 'var(--mn-color-text-default)',
    fontSize: 'var(--mn-text-sm)',
  };
  return (
    <div style={style}>
      <strong>{values.heading}</strong>
      <span>Back on Monday</span>
    </div>
  );
}

function Studio({ suggested }: { suggested?: AiFineTuneProposal }) {
  const [shown, setShown] = useState(VALUES);
  const [proposal, setProposal] = useState(suggested);
  const [asking, setAsking] = useState(false);
  const count = useRef(0);
  return (
    <div style={{ display: 'grid', gap: 'var(--mn-space-4)', width: '100%', maxWidth: '20rem' }}>
      <Notice values={shown} />
      <AiFineTune
        title="Notice"
        locale="en"
        sections={SECTIONS}
        defaultValues={VALUES}
        onPreview={setShown}
        proposal={proposal}
        asking={asking}
        onAsk={() => {
          setAsking(true);
          setTimeout(() => {
            count.current += 1;
            setProposal({ ...SOFTER, id: `softer-${count.current}` });
            setAsking(false);
          }, 1200);
        }}
      />
    </div>
  );
}

export default {
  id: 'ai-fine-tune',
  title: 'AiFineTune',
  summary: 'Adjusts properties by hand or by asking the assistant.',
  sections: {
    purpose: {
      summary:
        'A compact inspector for something the assistant made. The person changes a value directly, or says what they want. What the assistant suggests shows in place, marked, with the old value beside it, until the person accepts it or goes back.',
      useWhen: [
        'A result has a handful of properties worth adjusting, such as size, spacing, colour or tone.',
        'The effect can be drawn live while a value changes.',
      ],
      avoidWhen: [
        'Rows of data change: use AiTableChanges.',
        'Text changes: use AiArtifact or DiffViewer.',
        'Settings that are saved as a form: use FormField and its controls.',
      ],
    },
    designPrinciples: {
      items: [
        'The hand and the assistant use the same controls, so nothing is out of reach of either.',
        'A suggestion can be seen before it counts. It becomes a value only when the person accepts it.',
        'The old value stays in sight for as long as there is a decision to make.',
        'Every step can be undone, whoever made it.',
      ],
    },
    apiReference: {
      source: 'typescript',
      notes: [
        'Native `<div>` attributes pass through and the ref is forwarded to the root.',
        '`sections` describe the properties: `number`, `choice`, `color`, `toggle` and `text`, each with its own options.',
        '`onPreview` gets what the controls show now, suggestions included: draw the live preview from it. `onValuesChange` gets only what the person set or accepted: save that.',
        'Give each `proposal` a new `id`. Leave values out that stay as they are.',
        'Colours are names from your design tokens; `color` is the CSS value of the swatch.',
      ],
    },
    typedProperties: { source: 'typescript' },
    variants: {
      items: [
        {
          prop: 'sections[].fields[].display',
          values: ['buttons', 'menu'],
          description:
            'How a choice is drawn: by default buttons for up to four options, else a menu. With an `icon` the button shows only the icon.',
        },
      ],
    },
    states: {
      items: [
        { name: 'Adjusting', description: 'Every control shows its value.' },
        {
          name: 'In review',
          attribute: 'data-reviewing on the card, data-suggested on each field',
          description:
            'Suggested values show in place with “Was 8 px”, and one bar accepts or takes back all.',
        },
        {
          name: 'Asking',
          attribute: 'aria-busy="true" on the button',
          description: 'The assistant is working. The controls stay usable.',
        },
        {
          name: 'Not a number, or out of range',
          attribute: 'aria-invalid="true"',
          description: 'Said inside the box, in words. The last good value stays.',
        },
      ],
    },
    interaction: {
      items: [
        'Drag a number’s label sideways to change it, two pixels a step; with Shift, ten steps at a time. Pressing the label puts the cursor in the field.',
        'A drag, a run of arrow keys or typing in one field is a single step to undo.',
        'Changing a suggested value by hand replaces the suggestion for that field.',
        'Reset goes back to `resetValues`, by default the first values, and can itself be undone.',
      ],
    },
    keyboard: {
      items: [
        { keys: 'Tab / Shift+Tab', action: 'Moves through every control in reading order.' },
        { keys: 'ArrowUp / ArrowDown (number)', action: 'One step. With Shift, ten steps.' },
        { keys: 'PageUp / PageDown (number)', action: 'Ten steps.' },
        { keys: 'Home / End (number)', action: 'The smallest or largest value.' },
        { keys: 'Enter (request field)', action: 'Asks the assistant.' },
      ],
      notes: [
        'After a decision focus moves to the next suggestion, and to the card after the last one.',
      ],
    },
    accessibility: {
      role: 'group',
      name: 'The title, via aria-labelledby',
      items: [
        'Numbers are spin buttons named with their unit. Dragging is an extra: typing and arrow keys do the same.',
        'A suggestion is announced once, with each new and old value. Its field is described by “Suggested. Was 8 px”.',
        'Accept and go back name the property and the value: “Accept Radius 20 px”.',
        'Colours are chosen by name; the swatch is decoration.',
      ],
    },
    responsive: {
      items: [
        'Made for a panel of about 20rem: numbers sit two in a row. On a phone, or in a narrow AI panel, everything is one column.',
        'Controls grow to 44px on coarse pointers.',
      ],
    },
    theme: {
      items: [
        'Neutral lines throughout. A suggested field has a stronger line, a small bot mark and its old value in words.',
        'Forced colours: suggested and invalid fields get a thicker line; swatches keep their colour.',
      ],
    },
    examples: {
      items: [
        { title: 'With a live preview', stack: true, render: () => <Studio /> },
        {
          title: 'Suggestions in review',
          stack: true,
          render: () => <Studio suggested={SOFTER} />,
        },
      ],
    },
    doDont: {
      do: [
        'Show the thing being adjusted next to the card, and draw it from `onPreview`.',
        'Give numbers a sensible `min`, `max` and `step`.',
        'Keep labels to one word where you can.',
      ],
      dont: [
        'Do not save from `onPreview`: it includes suggestions nobody has accepted.',
        'Do not put more than about ten properties in one card.',
        'Do not change values by yourself after a request. Send them as a `proposal`.',
      ],
    },
    related: {
      items: [
        { id: 'ai-table-changes', reason: 'The same review for rows of data.' },
        { id: 'ai-artifact-card', reason: 'The thing the assistant made, with its versions.' },
        { id: 'number-input', reason: 'The number field inside.' },
        { id: 'segmented-control', reason: 'The buttons of a choice.' },
      ],
    },
    dependencies: {
      packages: ['react'],
      components: ['button', 'number-input', 'segmented-control', 'select', 'switch', 'text-field'],
    },
    testing: {
      unit: [
        'Every kind of field changes its value and reports it with the changed id.',
        'Dragging a label: steps, Shift, limits, right to left, back to the start; a press focuses the field.',
        'Suggestions show in place, go to the preview only, and are accepted, taken back or replaced one by one or together.',
        'Undo takes back a drag, a typed text, a decision or a reset as one step.',
        'Asking, focus after each decision, announcements, invalid numbers.',
      ],
      axe: true,
      ssr: true,
    },
  },
} satisfies ComponentDocs;
