import { createRef } from 'react';
import { describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { renderToString } from 'react-dom/server';
import { expectNoA11yViolations } from '../../../../test/a11y.js';
import {
  AiFineTune,
  type AiFineTuneProps,
  type AiFineTuneProposal,
  type AiFineTuneSection,
} from './index.js';

const sections: AiFineTuneSection[] = [
  {
    id: 'layout',
    title: 'Layout',
    fields: [
      {
        kind: 'choice',
        id: 'direction',
        label: 'Direction',
        options: [
          { value: 'row', label: 'Row' },
          { value: 'column', label: 'Column' },
        ],
      },
      { kind: 'number', id: 'radius', label: 'Radius', min: 0, max: 32, unit: 'px' },
      { kind: 'number', id: 'padding', label: 'Padding', min: 0, max: 48, step: 4, unit: 'px' },
    ],
  },
  {
    id: 'content',
    fields: [
      { kind: 'text', id: 'heading', label: 'Heading' },
      {
        kind: 'color',
        id: 'fill',
        label: 'Fill',
        options: [
          { value: 'surface', label: 'Surface', color: 'white' },
          { value: 'subtle', label: 'Subtle', color: 'silver' },
        ],
      },
      { kind: 'toggle', id: 'outline', label: 'Outline' },
    ],
  },
];
const start = {
  direction: 'row',
  radius: 8,
  padding: 16,
  heading: 'Hello',
  fill: 'surface',
  outline: true,
};
const softer: AiFineTuneProposal = {
  id: 'p1',
  note: 'Rounder and roomier.',
  // `heading` is what it already is, so it is not a change.
  values: { radius: 20, padding: 24, fill: 'subtle', heading: 'Hello' },
};

const setup = (props: Partial<AiFineTuneProps> = {}) => {
  const onValuesChange = vi.fn();
  const onPreview = vi.fn();
  const onDecide = vi.fn();
  const view = (more: Partial<AiFineTuneProps> = {}) => (
    <AiFineTune
      title="Notice"
      locale="en"
      sections={sections}
      defaultValues={start}
      onValuesChange={onValuesChange}
      onPreview={onPreview}
      onDecide={onDecide}
      {...props}
      {...more}
    />
  );
  const user = userEvent.setup();
  const { rerender } = render(view());
  return {
    user,
    onValuesChange,
    onPreview,
    onDecide,
    update: (more: Partial<AiFineTuneProps>) => rerender(view(more)),
  };
};
const radius = () => screen.getByRole('spinbutton', { name: 'Radius (px)' });
const padding = () => screen.getByRole('spinbutton', { name: 'Padding (px)' });
/** A number and its unit are joined by a no-break space. */
const button = (name: string) =>
  screen.getByRole('button', { name: name.replace(' px', '\u00a0px') });
const card = () => screen.getByRole('group', { name: 'Notice' });

/** jsdom has no PointerEvent. */
const pointer = (el: Element, type: string, x: number, more: object = {}) =>
  fireEvent(
    el,
    Object.assign(new Event(type, { bubbles: true, cancelable: true }), {
      pointerId: 1,
      button: 0,
      clientX: x,
      shiftKey: false,
      ...more,
    }),
  );
const handle = () => screen.getByText('Radius').closest('label') as HTMLLabelElement;
const drag = (...xs: number[]) => {
  pointer(handle(), 'pointerdown', 100);
  for (const x of xs) pointer(handle(), 'pointermove', x);
  pointer(handle(), 'pointerup', xs[xs.length - 1] ?? 100);
  return fireEvent.click(handle());
};

describe('AiFineTune', () => {
  it('shows every value, named, and forwards ref and props', () => {
    const ref = createRef<HTMLDivElement>();
    render(
      <AiFineTune
        ref={ref}
        id="tune"
        className="mine"
        sections={sections}
        defaultValues={start}
        locale="en"
      />,
    );
    expect(ref.current).toHaveAttribute('id', 'tune');
    expect(ref.current).toHaveClass('mn-ai-fine-tune', 'mine');
    expect(screen.getByRole('group', { name: 'Adjust' })).toBe(ref.current);
    expect(screen.getByRole('group', { name: 'Layout' })).toBeInTheDocument();
    expect(radius()).toHaveValue('8');
    expect(screen.getByRole('textbox', { name: 'Heading' })).toHaveValue('Hello');
    expect(screen.getByRole('combobox', { name: 'Fill' })).toHaveTextContent('Surface');
    expect(screen.getByRole('switch', { name: 'Outline' })).toBeChecked();
    expect(screen.queryByRole('textbox', { name: 'Ask for a change' })).toBeNull();
    expect(button('Undo')).toBeDisabled();
    expect(button('Reset')).toBeDisabled();
  });

  it('changes each kind of field and reports the id', async () => {
    const { user, onValuesChange, onPreview } = setup();
    expect(onPreview).toHaveBeenLastCalledWith(start);
    await user.click(screen.getByText('Column'));
    expect(onValuesChange).toHaveBeenLastCalledWith({ ...start, direction: 'column' }, [
      'direction',
    ]);
    await user.click(screen.getByRole('switch'));
    expect(onValuesChange.mock.lastCall?.[1]).toEqual(['outline']);
    await user.type(screen.getByRole('textbox'), '!');
    expect(onValuesChange.mock.lastCall?.[0]).toMatchObject({ heading: 'Hello!', outline: false });
    screen.getByRole('combobox').focus();
    await user.keyboard('{Enter}');
    await user.click(await screen.findByRole('option', { name: 'Subtle' }));
    expect(onValuesChange.mock.lastCall?.[0]).toMatchObject({ fill: 'subtle' });
    expect(onPreview).toHaveBeenLastCalledWith({
      ...start,
      direction: 'column',
      outline: false,
      heading: 'Hello!',
      fill: 'subtle',
    });
  });

  it('steps numbers with the keyboard, and says what is wrong with a typed one', async () => {
    const { user, onValuesChange } = setup();
    await user.click(padding());
    await user.keyboard('{ArrowUp}');
    expect(padding()).toHaveValue('20');
    await user.keyboard('{End}');
    expect(onValuesChange.mock.lastCall?.[0]).toMatchObject({ padding: 48 });
    await user.clear(radius());
    await user.type(radius(), '99{Enter}');
    expect(radius()).toBeInvalid();
    expect(screen.getByRole('alert')).toHaveTextContent('32');
    expect(onValuesChange.mock.lastCall?.[0]).toMatchObject({ radius: 8 });
    // An emptied field goes back to its value.
    await user.clear(radius());
    await user.tab();
    expect(radius()).toHaveValue('8');
  });

  it('drags a label: two pixels a step, ten with Shift, within the limits, one undo', async () => {
    const { user, onValuesChange } = setup();
    // A drag must not also focus the field.
    expect(drag(104, 110, 120)).toBe(false);
    expect(radius()).toHaveValue('18');
    await user.click(button('Undo'));
    expect(radius()).toHaveValue('8');
    expect(card()).toHaveFocus();
    drag(120, 100);
    expect(radius()).toHaveValue('8');
    drag(900);
    expect(radius()).toHaveValue('32');
    await user.click(button('Reset'));
    pointer(handle(), 'pointerdown', 100);
    pointer(handle(), 'pointermove', 104, { shiftKey: true });
    pointer(handle(), 'pointerup', 104);
    fireEvent.click(handle());
    expect(radius()).toHaveValue('28');
    onValuesChange.mockClear();
    // A press that hardly moves is a press.
    expect(drag(101)).toBe(true);
    expect(onValuesChange).not.toHaveBeenCalled();
  });

  it('drags the other way in right-to-left text', () => {
    render(
      <div dir="rtl" style={{ direction: 'rtl' }}>
        <AiFineTune sections={sections} defaultValues={start} locale="en" />
      </div>,
    );
    drag(90);
    expect(radius()).toHaveValue('13');
  });

  it('shows suggestions in place, only in the preview, until accepted', async () => {
    const { user, onValuesChange, onPreview, onDecide, update } = setup({ onAsk: () => {} });
    update({ proposal: softer });
    expect(radius()).toHaveValue('20');
    expect(radius()).toHaveAccessibleDescription(/^Suggested\. Was 8\spx$/);
    expect(screen.getByRole('combobox')).toHaveAccessibleDescription('Suggested. Was Surface');
    expect(screen.getByText('Rounder and roomier.')).toBeInTheDocument();
    expect(screen.getByText('3 changes')).toBeInTheDocument();
    expect(screen.getByRole('status')).toHaveTextContent(
      '3 suggested changes: Radius 20 px, was 8 px; Padding 24 px, was 16 px; Fill Subtle, was Surface',
    );
    expect(onPreview.mock.lastCall?.[0]).toMatchObject({ radius: 20, padding: 24 });
    expect(onValuesChange).not.toHaveBeenCalled();

    await user.click(button('Accept Radius 20 px'));
    expect(onValuesChange).toHaveBeenLastCalledWith({ ...start, radius: 20 }, ['radius']);
    expect(onDecide).toHaveBeenLastCalledWith('accepted', ['radius']);
    expect(button('Accept Padding 24 px')).toHaveFocus();

    await user.click(button('Go back to Padding 16 px'));
    expect(padding()).toHaveValue('16');
    expect(onDecide).toHaveBeenLastCalledWith('reverted', ['padding']);
    expect(onPreview.mock.lastCall?.[0]).toMatchObject({ radius: 20, padding: 16, fill: 'subtle' });

    await user.click(button('Accept all'));
    expect(onValuesChange.mock.lastCall?.[0]).toEqual({ ...start, radius: 20, fill: 'subtle' });
    expect(card()).toHaveFocus();
    expect(card()).not.toHaveAttribute('data-reviewing');

    // Undo brings the decision back.
    await user.click(button('Undo'));
    expect(button('Accept Fill Subtle')).toBeInTheDocument();
    expect(onValuesChange.mock.lastCall?.[0]).toMatchObject({ fill: 'surface' });
  });

  it('takes all of them back, and lets the person set their own', async () => {
    const { user, onValuesChange, onDecide, update } = setup({ proposal: softer });
    await user.click(radius());
    await user.keyboard('{ArrowUp}');
    expect(onDecide).toHaveBeenLastCalledWith('replaced', ['radius']);
    expect(onValuesChange).toHaveBeenLastCalledWith({ ...start, radius: 21 }, ['radius']);
    expect(screen.getByText('2 changes')).toBeInTheDocument();
    onValuesChange.mockClear();
    await user.click(button('Go back'));
    expect(onDecide).toHaveBeenLastCalledWith('reverted', ['padding', 'fill']);
    expect(onValuesChange).not.toHaveBeenCalled();
    expect(padding()).toHaveValue('16');
    // The same values again under a new id are a new suggestion.
    update({ proposal: { ...softer, id: 'p2' } });
    expect(radius()).toHaveValue('20');
    expect(radius()).toHaveAccessibleDescription(/^Suggested\. Was 21\spx$/);
  });

  it('undoes typing as one step, and a reset', async () => {
    const { user } = setup();
    const heading = screen.getByRole('textbox');
    await user.type(heading, ' there');
    await user.click(screen.getByRole('switch'));
    await user.click(button('Reset'));
    expect(heading).toHaveValue('Hello');
    expect(screen.getByRole('switch')).toBeChecked();
    await vi.waitFor(() => expect(button('Undo')).toHaveFocus());
    await user.click(button('Undo'));
    expect(heading).toHaveValue('Hello there');
    await user.click(button('Undo'));
    await user.click(button('Undo'));
    expect(heading).toHaveValue('Hello');
    expect(button('Undo')).toBeDisabled();
  });

  it('works controlled', async () => {
    const { user, onValuesChange, update } = setup({ values: start });
    await user.click(screen.getByRole('switch'));
    expect(onValuesChange).toHaveBeenCalledWith({ ...start, outline: false }, ['outline']);
    expect(screen.getByRole('switch')).toBeChecked();
    update({ values: { ...start, outline: false } });
    expect(screen.getByRole('switch')).not.toBeChecked();
  });

  it('asks the assistant, once at a time', async () => {
    const onAsk = vi.fn();
    const { user, update } = setup({ onAsk });
    const field = screen.getByRole('textbox', { name: 'Ask for a change' });
    await user.type(field, '  {Enter}');
    expect(onAsk).not.toHaveBeenCalled();
    await user.type(field, 'Softer{Enter}');
    expect(onAsk).toHaveBeenCalledExactlyOnceWith('Softer');
    expect(field).toHaveValue('');
    update({ asking: true });
    await user.type(field, 'Again{Enter}');
    expect(onAsk).toHaveBeenCalledTimes(1);
    expect(field).toHaveValue('Again');
  });

  it('has no accessibility violations and renders on the server', async () => {
    const { container } = render(
      <AiFineTune
        title="Notice"
        locale="en"
        sections={sections}
        defaultValues={start}
        proposal={softer}
        onAsk={() => {}}
      />,
    );
    await expectNoA11yViolations(container);
    const html = renderToString(
      <AiFineTune title="Notice" locale="en" sections={sections} defaultValues={start} />,
    );
    expect(html).toContain('Radius');
  });
});
