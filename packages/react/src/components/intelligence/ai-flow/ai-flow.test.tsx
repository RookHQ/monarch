import { describe, expect, it, vi } from 'vitest';
import { act, fireEvent, render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { renderToString } from 'react-dom/server';
import { createRef, useState } from 'react';
import { expectNoA11yViolations } from '../../../../test/a11y.js';
import {
  AiFlow,
  aiAutomationProblems,
  describeAiAutomation,
  type AiAutomation,
  type AiAutomationCatalog,
  type AiFlowProps,
} from './index.js';
import { moveStep, slotsFor } from './ai-flow.automation.js';

const catalog: AiAutomationCatalog = {
  triggers: [
    {
      type: 'form',
      label: 'Form submitted',
      phrase: 'a form is submitted',
      params: [
        {
          id: 'form',
          label: 'Form',
          placeholder: 'any form',
          before: 'in',
          required: false,
          options: [{ value: 'visit', label: 'Visit request' }],
        },
      ],
    },
    { type: 'date', label: 'Date arrives' },
  ],
  actions: [
    {
      type: 'message',
      label: 'Send a message',
      phrase: 'send a message',
      params: [
        {
          id: 'channel',
          label: 'Channel',
          placeholder: 'a channel',
          before: 'to',
          options: [{ value: 'front', label: 'Front desk' }],
        },
      ],
    },
    { type: 'note', label: 'Add a note', phrase: 'add a note', group: 'Records' },
    {
      type: 'wait',
      label: 'Wait',
      params: [{ id: 'days', label: 'Days', placeholder: 'days', type: 'number' }],
    },
  ],
  fields: [{ value: 'guests', label: 'Guests', type: 'number' }],
};

const flow: AiAutomation = {
  trigger: { id: 't', type: 'form', params: { form: 'visit' } },
  steps: [
    {
      id: 'c',
      kind: 'condition',
      match: 'all',
      conditions: [{ id: 'c1', field: 'guests', operator: 'gte', value: 10 }],
      then: [{ id: 'a', kind: 'action', type: 'message', params: { channel: 'front' } }],
      otherwise: [{ id: 'b', kind: 'action', type: 'message' }],
    },
    { id: 'n', kind: 'action', type: 'note' },
  ],
};

let current: AiAutomation;
function Editor({ initial = flow, ...rest }: Partial<AiFlowProps> & { initial?: AiAutomation }) {
  const [value, setValue] = useState(initial);
  current = value;
  let n = 0;
  return (
    <AiFlow
      value={value}
      onChange={setValue}
      catalog={catalog}
      createId={() => `new-${++n}`}
      {...rest}
    />
  );
}
const step = (name: RegExp) => screen.getByRole('button', { name, expanded: false });
const shape = (steps: AiAutomation['steps']): unknown[] =>
  steps.map((s) => (s.kind === 'condition' ? [s.id, shape(s.then), shape(s.otherwise)] : s.id));

describe('AiFlow', () => {
  it('reads as an ordered list, with both branches inside their condition', async () => {
    const ref = createRef<HTMLDivElement>();
    render(<AiFlow ref={ref} className="x" value={flow} catalog={catalog} />);
    expect(ref.current).toHaveClass('mn-ai-flow', 'x');
    expect(screen.getByRole('group', { name: 'Automation' })).toBe(ref.current);
    const main = screen.getByRole('list', { name: 'Automation' });
    expect(main.tagName).toBe('OL');
    expect([...main.children]).toHaveLength(3);
    expect(step(/^Trigger: Form submitted\s*Visit request/)).toBeInTheDocument();
    expect(step(/^Condition: If Guests is at least 10/)).toBeInTheDocument();
    const yes = screen.getByRole('list', { name: 'Yes' });
    expect(within(yes).getByRole('button', { name: /Send a message\s*Front desk/ })).toBeTruthy();
    const no = screen.getByRole('list', { name: 'Otherwise' });
    expect(within(no).getByRole('button', { name: /Channel missing/ })).toBeTruthy();
    // No onChange: nothing to edit with.
    expect(screen.queryByRole('button', { name: /^Add a step/ })).toBeNull();
    await expectNoA11yViolations();
  });

  it('adds an action and a condition where asked, opens them and focuses them', async () => {
    const user = userEvent.setup();
    render(<Editor />);
    await expectNoA11yViolations();
    await user.click(
      screen.getAllByRole('button', { name: 'Add a step after Form submitted' })[0]!,
    );
    await user.click(await screen.findByRole('menuitem', { name: 'Send a message' }));
    expect(shape(current.steps)).toEqual(['new-1', ['c', ['a'], ['b']], 'n']);
    const added = screen.getByRole('button', { name: /Channel missing/, expanded: true });
    expect(added).toHaveFocus();
    await user.selectOptions(screen.getByRole('combobox', { name: 'Channel' }), 'front');
    expect(current.steps[0]).toMatchObject({ params: { channel: 'front' } });
    await user.click(screen.getByRole('button', { name: 'Add a step after Add a note' }));
    await user.click(await screen.findByRole('menuitem', { name: 'If / otherwise' }));
    expect(current.steps[3]).toMatchObject({ kind: 'condition', then: [], otherwise: [] });
    // It opens on a first condition, with the shared editor.
    await user.type(screen.getByRole('spinbutton', { name: 'Condition 1 value' }), '4');
    expect(current.steps[3]).toMatchObject({ conditions: [{ field: 'guests', value: 4 }] });
    await expectNoA11yViolations();
  });

  it('moves a step by keyboard and menu, in and out of branches, and says where it went', async () => {
    const user = userEvent.setup();
    render(<Editor />);
    act(() => step(/^Action: Add a note/).focus());
    await user.keyboard('{Alt>}{ArrowUp}{/Alt}');
    expect(shape(current.steps)).toEqual([['c', ['a'], ['b', 'n']]]);
    expect(step(/^Action: Add a note/)).toHaveFocus();
    expect(
      screen.getByText('Add a note moved to position 2 of 2, under Otherwise.'),
    ).toBeInTheDocument();
    await user.keyboard('{Alt>}{ArrowUp}{ArrowUp}{ArrowUp}{ArrowUp}{ArrowUp}{ArrowUp}{/Alt}');
    expect(shape(current.steps)).toEqual(['n', ['c', ['a'], ['b']]]);
    await user.click(screen.getByRole('button', { name: 'Options for Add a note' }));
    expect(await screen.findByRole('menuitem', { name: 'Move up' })).toHaveAttribute(
      'data-disabled',
    );
    await user.click(screen.getByRole('menuitem', { name: 'Move down' }));
    expect(shape(current.steps)).toEqual([['c', ['n', 'a'], ['b']]]);
    expect(step(/^Action: Add a note/)).toHaveFocus();
  });

  it('moves a step by dragging its icon; Escape leaves it where it was', () => {
    render(<Editor />);
    // One slot is under the pointer; the others are far away (jsdom has no layout).
    const slot = document.querySelector<HTMLElement>('[data-slot="c|then|0"]')!;
    for (const el of document.querySelectorAll<HTMLElement>('[data-slot]'))
      el.getBoundingClientRect = () => new DOMRect(el === slot ? 100 : 5000, 100, 10, 10);
    const drag = (end: () => void) => {
      const tile = step(/^Action: Add a note/).previousElementSibling as HTMLElement;
      const at = (type: string, x: number, y: number) =>
        new MouseEvent(type, { bubbles: true, clientX: x, clientY: y });
      fireEvent(tile, at('pointerdown', 0, 0));
      fireEvent(window, at('pointermove', 104, 104));
      expect(slot).toHaveAttribute('data-target');
      end();
    };
    drag(() => fireEvent.keyDown(window, { key: 'Escape' }));
    expect(shape(current.steps)).toEqual([['c', ['a'], ['b']], 'n']);
    drag(() => fireEvent(window, new MouseEvent('pointerup')));
    expect(shape(current.steps)).toEqual([['c', ['n', 'a'], ['b']]]);
  });

  it('removes a step with Delete, moves focus on, and undoes', async () => {
    const user = userEvent.setup();
    render(<Editor />);
    act(() => step(/^Condition/).focus());
    await user.keyboard('{Delete}');
    expect(shape(current.steps)).toEqual(['n']);
    expect(step(/^Action: Add a note/)).toHaveFocus();
    await user.click(screen.getByRole('button', { name: 'Undo' }));
    expect(current).toEqual(flow);
    expect(step(/^Condition/)).toHaveFocus();
    expect(screen.queryByRole('button', { name: 'Undo' })).toBeNull();
  });

  it('starts from nothing: choose a trigger, change it, and close with Escape', async () => {
    const user = userEvent.setup();
    render(<Editor initial={{ trigger: null, steps: [] }} />);
    await user.click(screen.getByRole('button', { name: 'Choose a trigger' }));
    await user.click(await screen.findByRole('menuitem', { name: 'Form submitted' }));
    expect(current.trigger).toEqual({ id: 'new-1', type: 'form' });
    await user.selectOptions(screen.getByRole('combobox', { name: 'When' }), 'date');
    expect(current.trigger).toEqual({ id: 'new-1', type: 'date' });
    const head = screen.getByRole('button', { name: /Date arrives/, expanded: true });
    act(() => head.focus());
    await user.keyboard('{Escape}');
    expect(head).toHaveAttribute('aria-expanded', 'false');
  });

  it('shows a run in words, announces it, and cannot be edited during it', async () => {
    const user = userEvent.setup();
    const { rerender } = render(<Editor run={{ t: { state: 'running' } }} />);
    expect(screen.getByText('Running')).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /^(Add a step|Options)/ })).toBeNull();
    rerender(
      <Editor
        run={{
          t: { state: 'done', detail: 'From Lena', duration: '0.1 s' },
          c: { state: 'done' },
          a: { state: 'failed', detail: 'The channel is closed.' },
          b: { state: 'skipped' },
          n: { state: 'waiting' },
        }}
      />,
    );
    for (const word of ['Failed', 'Skipped', 'Waiting'])
      expect(screen.getByText(word)).toBeInTheDocument();
    expect(
      screen.getByText(/Form submitted: Done.*Send a message: Failed. The channel is closed./),
    ).toBeInTheDocument();
    expect(step(/The channel is closed\./)).toBeInTheDocument();
    await user.click(step(/^Trigger/));
    expect(screen.getByText('0.1 s')).toBeInTheDocument();
    expect(screen.getByText('From Lena')).toBeInTheDocument();
    await expectNoA11yViolations();
  });

  it('loading, not loaded, and zoom', async () => {
    const user = userEvent.setup();
    const onRetry = vi.fn();
    const { rerender } = render(<AiFlow value={flow} catalog={catalog} loading />);
    expect(screen.getByRole('group', { name: 'Automation' })).toHaveAttribute('aria-busy', 'true');
    expect(screen.queryByRole('list')).toBeNull();
    await expectNoA11yViolations();
    rerender(<AiFlow value={flow} catalog={catalog} error onRetry={onRetry} />);
    expect(screen.getByRole('alert')).toHaveTextContent('could not be loaded');
    await user.click(screen.getByRole('button', { name: 'Try again' }));
    expect(onRetry).toHaveBeenCalled();
    rerender(<AiFlow value={flow} catalog={catalog} />);
    await user.click(screen.getByRole('button', { name: 'Zoom in' }));
    expect(screen.getByText('110%')).toBeInTheDocument();
    act(() => step(/^Trigger/).focus());
    await user.keyboard('--');
    expect(screen.getByText('90%')).toBeInTheDocument();
  });

  it('adds what the app wants to an open step, and renders on the server', () => {
    render(
      <AiFlow
        value={flow}
        catalog={catalog}
        defaultSelectedId="n"
        renderDetail={(s) => <a href="#log">Log of {s.id}</a>}
      />,
    );
    expect(screen.getByRole('link', { name: 'Log of n' })).toBeInTheDocument();
    expect(renderToString(<Editor />)).toContain('Form submitted');
  });
});

describe('automation helpers', () => {
  it('lists what is missing, in reading order', () => {
    expect(aiAutomationProblems(flow, catalog)).toEqual([
      { kind: 'param', stepId: 'b', paramId: 'channel' },
    ]);
    expect(aiAutomationProblems({ trigger: null, steps: [] }, catalog)).toEqual([
      { kind: 'trigger' },
      { kind: 'steps' },
    ]);
    expect(
      aiAutomationProblems(
        { trigger: { id: 't', type: 'gone' }, steps: [{ ...flow.steps[1]!, id: 'x' }] },
        catalog,
      ),
    ).toEqual([{ kind: 'unknown', stepId: 't' }]);
  });

  it('writes the automation as one line', () => {
    expect(describeAiAutomation(flow, catalog)).toBe(
      'When a form is submitted in Visit request, if Guests is at least 10, send a message to Front desk; otherwise send a message to a channel, then add a note',
    );
  });

  it('never offers a condition a place inside itself, and ignores unknown steps', () => {
    expect(slotsFor(flow, 'c').map((s) => [s.parent, s.index])).toEqual([
      [null, 0],
      [null, 1],
    ]);
    expect(moveStep(flow, 'nope', { parent: null, branch: 'then', index: 0 })).toBe(flow);
  });
});
