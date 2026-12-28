import { useState } from 'react';
import {
  AiTableChanges,
  type AiTableChangeRow,
  type AiTableChangesColumn,
  type AiTableChangesState,
} from '@rookcom/monarch-react/ai';
import type { ComponentDocs } from '../../../internal/component-docs.js';

const COLUMNS: AiTableChangesColumn[] = [
  { id: 'supplier', header: 'Supplier' },
  { id: 'category', header: 'Category' },
  { id: 'days', header: 'Delivery', align: 'end', format: (days) => `${days} days` },
];

const ROWS: AiTableChangeRow[] = [
  {
    id: 'norvale',
    kind: 'remove',
    values: { supplier: 'Norvale Paper', category: 'Packaging', days: 14 },
    reason: 'No orders since March, and its contract ended in June.',
  },
  {
    id: 'alder',
    kind: 'edit',
    values: { supplier: 'Alder & Finch', category: 'Packaging', days: 9 },
    changes: { days: 6 },
    reason: 'The last five deliveries took six days or less.',
  },
  {
    id: 'tamar',
    kind: 'unchanged',
    values: { supplier: 'Tamar Mills', category: 'Textiles', days: 7 },
  },
  {
    id: 'kestrel',
    kind: 'add',
    values: { supplier: 'Kestrel Print', category: 'Labels', days: 4 },
    reason: 'Used for the last two label orders but missing from this list.',
  },
];

function Review() {
  const [state, setState] = useState<AiTableChangesState>('review');
  return (
    <AiTableChanges
      title="Tidy up the supplier list"
      columns={COLUMNS}
      rows={ROWS}
      state={state}
      onApply={() => {
        setState('applying');
        setTimeout(() => setState('applied'), 1200);
      }}
      onUndo={() => setState('undone')}
    />
  );
}

export default {
  id: 'ai-table-changes',
  title: 'AiTableChanges',
  summary: 'Changes the assistant proposes to a table, picked row by row.',
  sections: {
    purpose: {
      summary:
        'When the assistant wants to change records in a table, it shows the table with its changes marked: rows to add, rows to remove, and single cells with their old and new value. The person leaves out what they do not want and applies the rest with one button.',
      useWhen: [
        'The assistant proposes adding, removing or editing several rows at once.',
        'The person must see exactly which values change before anything does.',
      ],
      avoidWhen: [
        'The change is to running text: use AiEditProposal.',
        'The table is an answer with nothing to change: use AiTableAnswer.',
        'People edit the table themselves: use DataGrid.',
      ],
    },
    designPrinciples: {
      items: [
        'The person decides. Nothing changes until they press the one main button, and its label says how many changes it makes.',
        'Every row says what happens to it in a word with an icon. Old values are struck through and new ones are heavier, so colour is never needed to read it.',
        'Rows stay on a neutral surface; a table with many changes is as calm as one with none.',
        'Reasons are there for whoever wants them, and out of the way for everyone else.',
      ],
    },
    apiReference: {
      source: 'typescript',
      notes: [
        'Native `<div>` attributes pass through and the ref is forwarded to the root.',
        'A row: `{ id, kind: "add" | "remove" | "edit" | "unchanged", values, changes?, name?, reason?, result?, error? }`. For `edit`, `values` holds the row as it is and `changes` only the cells that change.',
        'Every changed row starts included. Pass `defaultSelected`, or `selected` with `onSelectedChange`, to decide otherwise.',
        'Set `state` as the work goes on: `applying`, then `applied`, or `partial` with `result: "failed"` and an `error` on the rows that failed. Try again calls `onApply` with those rows only.',
      ],
    },
    typedProperties: { source: 'typescript' },
    variants: {
      items: [
        {
          prop: 'rows[].kind',
          values: ['add', 'remove', 'edit', 'unchanged'],
          description:
            'What happens to the row, exposed as `data-kind`. An `unchanged` row gives context and has no checkbox.',
        },
      ],
    },
    states: {
      items: [
        {
          name: 'Review',
          attribute: 'data-state="review"',
          description: 'Checkboxes, the count of each kind of change, and Apply.',
        },
        {
          name: 'Left out',
          attribute: 'data-included="false" on the row',
          description:
            'The checkbox is cleared and the row reads as it is today: the old value stays and the new one is struck through.',
        },
        {
          name: 'Applying',
          attribute: 'data-state="applying", aria-busy="true"',
          description: 'The checkboxes are locked and the button shows progress.',
        },
        {
          name: 'Applied',
          attribute: 'data-state="applied"',
          description: 'Each row says “Applied” or “Left out”, with Undo when `onUndo` is set.',
        },
        {
          name: 'Partly failed',
          attribute: 'data-state="partial"',
          description:
            'Failed rows say “Not applied” with their error; Try again covers only those rows.',
        },
        {
          name: 'Undone',
          attribute: 'data-state="undone"',
          description: 'The changes were taken back and can be picked and applied again.',
        },
        { name: 'Nothing to change', description: 'No changed rows: one line says so.' },
      ],
    },
    interaction: {
      items: [
        'A row’s checkbox includes it or leaves it out. The one in the header includes or clears all.',
        'Why opens the reason under the row; several can be open at once.',
        'Apply is disabled while nothing is included.',
      ],
    },
    keyboard: {
      items: [
        {
          keys: 'Tab / Shift+Tab',
          action: 'Moves through the checkboxes, the Why buttons and the actions.',
        },
        { keys: 'Space', action: 'Includes or leaves out the focused row, or all rows.' },
        { keys: 'Enter / Space', action: 'Opens a reason, or presses Apply, Undo or Try again.' },
      ],
      notes: [
        'When the button that was pressed goes away, focus moves to the card, so the next Tab starts there.',
      ],
    },
    accessibility: {
      role: 'group',
      name: 'The title, via aria-labelledby; it also names the table',
      items: [
        'It is a real table: column headers, and the first cell of each row as its row header. The roles are written out so they survive the stacked layout.',
        'Each checkbox is named by the change and the row, such as “Remove: Norvale Paper”.',
        'Changed cells are read as “Was 9 days, now 6 days”, and are marked up as `<del>` and `<ins>`.',
        'Applying, the outcome and undo are announced politely, once each.',
      ],
    },
    responsive: {
      items: [
        'Where the card is 30rem wide or less, each row becomes a short list with the column names beside the values. It follows the width of the card, not the screen.',
        'A wide table in a wide card scrolls inside the card, never the page.',
        'Actions grow to 44px on coarse pointers; checkboxes keep the 24px touch floor.',
      ],
    },
    theme: {
      items: [
        'One surface with hairlines (`--mn-color-border-subtle`). Only the icons carry a status colour.',
        'Forced colours: CanvasText lines and icons, Highlight focus ring.',
        'The reason fades in, and stays still under reduced motion.',
      ],
    },
    examples: {
      items: [
        { title: 'Review and apply', stack: true, render: () => <Review /> },
        {
          title: 'Some changes failed',
          stack: true,
          render: () => (
            <AiTableChanges
              title="Tidy up the supplier list"
              columns={COLUMNS}
              rows={ROWS.map((row) =>
                row.id === 'alder'
                  ? { ...row, result: 'failed', error: 'Someone else is editing this supplier.' }
                  : row,
              )}
              state="partial"
              onApply={() => {}}
              onUndo={() => {}}
            />
          ),
        },
        {
          title: 'Applied, one row left out',
          stack: true,
          render: () => (
            <AiTableChanges
              title="Tidy up the supplier list"
              columns={COLUMNS}
              rows={ROWS}
              defaultSelected={['alder', 'kestrel']}
              state="applied"
              onApply={() => {}}
              onUndo={() => {}}
            />
          ),
        },
      ],
    },
    doDont: {
      do: [
        'Include a few unchanged rows when they help the person see where a change lands.',
        'Give a reason that names the evidence: a date, a count, a source.',
        'Offer `onUndo` whenever the changes can be taken back.',
      ],
      dont: [
        'Do not apply anything before the person presses the button.',
        'Do not list hundreds of rows; propose a smaller set, or link to a full review page.',
        'Do not hide a failure: mark the row and say what went wrong.',
      ],
    },
    related: {
      items: [
        { id: 'ai-edit-proposal', reason: 'Proposed edits to text, accepted change by change.' },
        { id: 'ai-table-answer', reason: 'A table as an answer, with nothing to change.' },
        { id: 'ai-tool-approval', reason: 'Approving one action rather than a set of changes.' },
        { id: 'data-grid', reason: 'A table people edit themselves.' },
      ],
    },
    dependencies: {
      packages: ['react'],
      components: ['button', 'checkbox'],
    },
    testing: {
      unit: [
        'Shows additions, removals and cell edits with old and new values; ref and props forwarding.',
        'Leaving a row out changes the count, the button and the ids given to `onApply`.',
        'The header checkbox includes and clears all, and is mixed in between.',
        'Reasons open and close with the keyboard.',
        'Applying locks the rows; applied, partly failed and undone say how it went; Try again covers the failed rows only.',
        'Focus stays in the card when the pressed button goes away.',
      ],
      axe: true,
      ssr: true,
    },
  },
} satisfies ComponentDocs;
