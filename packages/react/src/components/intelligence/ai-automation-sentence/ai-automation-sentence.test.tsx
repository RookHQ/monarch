import { describe, expect, it, vi } from 'vitest';
import { act, render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { renderToString } from 'react-dom/server';
import { createRef, useState } from 'react';
import { expectNoA11yViolations } from '../../../../test/a11y.js';
import type { AiAutomation, AiAutomationCatalog } from '../ai-flow/index.js';
import {
  AiAutomationSentence,
  type AiAutomationSentenceProps,
  type AiAutomationTestResult,
} from './index.js';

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
    { type: 'date', label: 'Date arrives', phrase: 'a date arrives' },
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
          options: [
            { value: 'front', label: 'Front desk' },
            { value: 'events', label: 'Events team' },
          ],
        },
      ],
    },
    { type: 'note', label: 'Add a note', phrase: 'add a note' },
    {
      type: 'title',
      label: 'Rename',
      phrase: 'rename it',
      params: [{ id: 'name', label: 'Name', placeholder: 'a name', before: 'to' }],
    },
  ],
  fields: [{ value: 'guests', label: 'Guests', type: 'number' }],
};
const simple: AiAutomation = {
  trigger: { id: 't', type: 'form', params: { form: 'visit' } },
  steps: [{ id: 'a', kind: 'action', type: 'message', params: { channel: 'front' } }],
};
const branched: AiAutomation = {
  trigger: { id: 't', type: 'date' },
  steps: [
    {
      id: 'c',
      kind: 'condition',
      match: 'all',
      conditions: [{ id: 'c1', field: 'guests', operator: 'gte', value: 10 }],
      then: [{ id: 'a', kind: 'action', type: 'message', params: { channel: 'events' } }],
      otherwise: [{ id: 'b', kind: 'action', type: 'message', params: { channel: 'front' } }],
    },
    { id: 'n', kind: 'action', type: 'note' },
  ],
};
const empty: AiAutomation = { trigger: null, steps: [] };

let current: AiAutomation;
function Editor({
  initial = empty,
  ...rest
}: Partial<AiAutomationSentenceProps> & { initial?: AiAutomation }) {
  const [value, setValue] = useState(initial);
  current = value;
  return <AiAutomationSentence value={value} onChange={setValue} catalog={catalog} {...rest} />;
}
const field = () => screen.getByRole('combobox', { name: 'Add to the sentence' });
const line = () => screen.getByRole('group', { name: 'Automation' });
const tag = (name: string | RegExp) => within(line()).getByRole('button', { name });
const said = () => line().textContent?.replace(/\s+/g, ' ').trim();

describe('AiAutomationSentence', () => {
  it('writes an automation from typed words, one suggestion at a time', async () => {
    const user = userEvent.setup();
    render(<Editor />);
    await user.click(field());
    expect(screen.getAllByRole('option')).toHaveLength(2);
    await user.keyboard('when a form');
    expect(field()).toHaveAttribute('aria-expanded', 'true');
    expect(field()).toHaveAttribute(
      'aria-activedescendant',
      screen.getByRole('option', { name: 'a form is submitted' }).id,
    );
    await user.keyboard('{Enter}then send{Enter}');
    expect(tag('a channel (missing)')).toHaveAttribute('data-missing');
    await user.keyboard('to events{Enter}');
    expect(current).toMatchObject({
      trigger: { type: 'form' },
      steps: [{ kind: 'action', type: 'message', params: { channel: 'events' } }],
    });
    await user.keyboard('rename{Enter}to New visit{Enter}');
    expect(current.steps[1]).toMatchObject({ type: 'title', params: { name: 'New visit' } });
    expect(said()).toBe(
      'When a form is submitted in any form, send a message to Events team, then rename it to New visit',
    );
    expect(field()).toHaveFocus();
    await user.keyboard('zzz');
    expect(screen.getByText('Nothing matches')).toBeInTheDocument();
    await user.keyboard('{Enter}{Escape}');
    expect(current.steps).toHaveLength(2);
    expect(screen.queryByText('Nothing matches')).toBeNull();
  });

  it('adds a condition, what to do otherwise, and what to do either way', async () => {
    const user = userEvent.setup();
    render(<Editor initial={{ trigger: { id: 't', type: 'date' }, steps: [] }} />);
    await user.click(field());
    await user.keyboard('if{Enter}');
    const editor = await screen.findByRole('dialog');
    await user.type(within(editor).getByRole('spinbutton'), '10');
    await user.click(within(editor).getByRole('button', { name: 'Done' }));
    await user.click(field());
    await user.keyboard(
      'add{Enter}otherwise{Enter}rename{Enter}Small{Enter}either{Enter}add{Enter}',
    );
    expect(current.steps).toMatchObject([
      {
        kind: 'condition',
        conditions: [{ field: 'guests', value: 10 }],
        then: [{ type: 'note' }],
        otherwise: [{ type: 'title', params: { name: 'Small' } }],
      },
      { type: 'note' },
    ]);
    expect(said()).toBe(
      'When a date arrives, if Guests is 10, add a note; otherwise rename it to Small; either way, add a note',
    );
  });

  it('opens a tag to change it, and keeps what still fits', async () => {
    const user = userEvent.setup();
    render(<Editor initial={simple} />);
    await user.click(tag('Front desk'));
    expect(screen.getByRole('option', { name: 'Front desk' })).toHaveAttribute(
      'aria-selected',
      'true',
    );
    await user.keyboard('{ArrowDown}{Enter}');
    expect(current.steps[0]).toMatchObject({ id: 'a', params: { channel: 'events' } });
    expect(tag('Events team')).toHaveFocus();
    await user.click(tag('send a message'));
    await user.click(screen.getByRole('option', { name: 'rename it' }));
    expect(current.steps[0]).toMatchObject({ id: 'a', type: 'title', params: {} });
    await user.click(tag('a name (missing)'));
    await user.keyboard('Tour{Enter}');
    expect(current.steps[0]).toMatchObject({ params: { name: 'Tour' } });
    // The word is undone as one, not letter by letter.
    await user.keyboard('{Control>}z{/Control}');
    expect(current.steps[0]).toMatchObject({ type: 'title', params: {} });
  });

  it('moves between tags, removes them and undoes from the keyboard', async () => {
    const user = userEvent.setup();
    render(<Editor initial={simple} />);
    await user.click(field());
    await user.keyboard('{Escape}{Backspace}');
    expect(tag('Front desk')).toHaveFocus();
    await user.keyboard('{Backspace}');
    expect(tag('a channel (missing)')).toHaveFocus();
    await user.keyboard('{Backspace}');
    expect(tag('send a message')).toHaveFocus();
    await user.keyboard('{Backspace}');
    expect(current.steps).toHaveLength(0);
    expect(tag('Visit request')).toHaveFocus();
    await user.keyboard('{Home}');
    expect(tag('a form is submitted')).toHaveFocus();
    await user.keyboard('{ArrowRight}{ArrowRight}');
    expect(field()).toHaveFocus();
    await user.keyboard('{Control>}zz{/Control}');
    expect(current).toMatchObject(simple);
  });

  it('says what is missing and goes there instead of turning on', async () => {
    const user = userEvent.setup();
    const onEnabledChange = vi.fn();
    const steps: AiAutomation['steps'] = [{ id: 'a', kind: 'action', type: 'message' }];
    render(<Editor initial={{ ...simple, steps }} onEnabledChange={onEnabledChange} />);
    expect(screen.queryByRole('list')).toBeNull();
    await user.click(screen.getByRole('button', { name: 'Turn on' }));
    expect(onEnabledChange).not.toHaveBeenCalled();
    expect(screen.getAllByText('Still to fill in: channel')).not.toHaveLength(0);
    expect(tag('a channel (missing)')).toHaveFocus();
  });

  it('tests it, shows how each step went, and forgets the result after an edit', async () => {
    const user = userEvent.setup();
    let finish: (r: AiAutomationTestResult) => void = () => {};
    const onTest = vi.fn(
      (_: AiAutomation, _signal: AbortSignal) =>
        new Promise<AiAutomationTestResult>((resolve) => {
          finish = resolve;
        }),
    );
    render(<Editor initial={simple} onTest={onTest} />);
    await user.click(screen.getByRole('button', { name: 'Test' }));
    await user.click(screen.getByRole('button', { name: 'Stop' }));
    expect(onTest.mock.calls[0]?.[1].aborted).toBe(true);
    await user.click(screen.getByRole('button', { name: 'Test' }));
    await act(async () =>
      finish({ ok: false, message: 'Front desk is closed.', steps: { a: { state: 'failed' } } }),
    );
    const steps = screen.getByRole('list', { name: 'What will happen' });
    expect(within(steps).getAllByRole('listitem')[1]).toHaveTextContent(/Front desk\s*Failed/);
    expect(screen.getAllByText('Front desk is closed.')).toHaveLength(2);
    await user.click(tag('Front desk'));
    await user.click(screen.getByRole('option', { name: 'Events team' }));
    expect(within(steps).queryByText('Failed')).toBeNull();
  });

  it('turns on and off, and says when that did not work', async () => {
    const user = userEvent.setup();
    const onEnabledChange = vi.fn().mockRejectedValueOnce(new Error('no')).mockResolvedValue(null);
    render(<Editor initial={simple} onEnabledChange={onEnabledChange} />);
    await user.click(screen.getByRole('button', { name: 'Turn on' }));
    expect(await screen.findByRole('alert')).toHaveTextContent('That didn’t work. Try again.');
    expect(current.enabled).toBeUndefined();
    await user.click(screen.getByRole('button', { name: 'Turn on' }));
    expect(await screen.findByRole('button', { name: 'Turn off' })).toBeInTheDocument();
    expect(onEnabledChange).toHaveBeenLastCalledWith(true, { ...simple, enabled: true });
    expect(current.enabled).toBe(true);
    await user.click(screen.getByRole('button', { name: 'Turn off' }));
    expect(current.enabled).toBe(false);
  });

  it('reads an AiFlow value as text when it is read-only', () => {
    const ref = createRef<HTMLDivElement>();
    render(
      <AiAutomationSentence
        ref={ref}
        className="x"
        title="Large groups"
        value={branched}
        catalog={catalog}
        readOnly
      />,
    );
    expect(ref.current).toHaveClass('mn-ai-automation-sentence', 'x');
    expect(screen.getByRole('group', { name: 'Large groups' })).toBe(ref.current);
    expect(said()).toBe(
      'When a date arrives, if Guests is at least 10, send a message to Events team; otherwise send a message to Front desk; either way, add a note',
    );
    expect(screen.queryByRole('button')).toBeNull();
    expect(screen.queryByRole('combobox')).toBeNull();
  });

  it('has no axe violations and renders on the server', async () => {
    const user = userEvent.setup();
    const { container } = render(
      <Editor initial={branched} onTest={vi.fn()} onEnabledChange={vi.fn()} />,
    );
    await expectNoA11yViolations(container);
    await user.click(field());
    await expectNoA11yViolations(document.body);
    await user.keyboard('{Escape}');
    await user.click(tag('Front desk'));
    await expectNoA11yViolations(screen.getByRole('dialog'));
    expect(
      renderToString(<AiAutomationSentence defaultValue={simple} catalog={catalog} />),
    ).toContain('Front desk');
  });
});
