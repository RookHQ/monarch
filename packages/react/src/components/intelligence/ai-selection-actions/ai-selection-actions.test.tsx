import { describe, expect, it, vi } from 'vitest';
import { act, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { renderToString } from 'react-dom/server';
import { createRef, useState, type Ref } from 'react';
import { expectNoA11yViolations } from '../../../../test/a11y.js';
import { AiSelectionActions, type AiSelectionActionsProps } from './index.js';

const TEXT = 'The hall opens at eight. Please come early.';

type NoteProps = Partial<AiSelectionActionsProps> & {
  onValue?: (v: string) => void;
  rootRef?: Ref<HTMLDivElement>;
  'data-testid'?: string;
};

function Note(props: NoteProps) {
  const { onValue, rootRef, ...rest } = props;
  const [value, setValue] = useState(TEXT);
  return (
    <AiSelectionActions ref={rootRef} onRequest={() => 'Come early.'} {...rest}>
      <textarea
        aria-label="Note"
        value={value}
        onChange={(e) => {
          setValue(e.target.value);
          onValue?.(e.target.value);
        }}
      />
    </AiSelectionActions>
  );
}

const bar = () => screen.findByRole('dialog', { name: 'Edit selection' });
const field = () => screen.getByRole<HTMLTextAreaElement>('textbox', { name: 'Note' });

async function selectField(start = 25, end = TEXT.length) {
  act(() => {
    field().focus();
    field().setSelectionRange(start, end);
    field().dispatchEvent(new Event('select', { bubbles: true }));
  });
  return bar();
}

async function selectWords(words: string) {
  const node = screen.getByText(TEXT).firstChild as Text;
  const range = document.createRange();
  range.setStart(node, node.data.indexOf(words));
  range.setEnd(node, node.data.indexOf(words) + words.length);
  act(() => {
    getSelection()?.removeAllRanges();
    getSelection()?.addRange(range);
    document.dispatchEvent(new Event('selectionchange'));
  });
  return bar();
}

describe('AiSelectionActions', () => {
  it('a selection in a field opens the bar without taking focus; Tab enters, Escape gives it back', async () => {
    const user = userEvent.setup();
    const ref = createRef<HTMLDivElement>();
    render(<Note rootRef={ref} className="x" data-testid="root" />);
    expect(ref.current).toBe(screen.getByTestId('root'));
    expect(ref.current).toHaveClass('mn-ai-selection-actions', 'x');
    expect(screen.queryByRole('dialog')).toBeNull();
    const panel = await selectField();
    expect(field()).toHaveFocus();
    // Announced from an effect, which React 18 runs after the bar is on screen.
    expect(await screen.findByText(/Press Tab to edit it/)).toBeInTheDocument();
    await expectNoA11yViolations();
    await user.tab();
    expect(screen.getByRole('textbox', { name: 'Describe a change' })).toHaveFocus();
    await user.keyboard('{Escape}');
    expect(panel).not.toBeInTheDocument();
    expect(field()).toHaveFocus();
    expect([field().selectionStart, field().selectionEnd]).toEqual([25, TEXT.length]);
    // The same selection does not bring the bar back.
    act(() => void document.dispatchEvent(new Event('selectionchange')));
    await new Promise((r) => setTimeout(r, 320));
    expect(screen.queryByRole('dialog')).toBeNull();
  });

  it('a quick action suggests an edit; Accept updates the controlled field, Undo puts it back', async () => {
    const user = userEvent.setup();
    const onRequest = vi.fn(() => Promise.resolve('Come early.'));
    const onAccept = vi.fn();
    const onUndo = vi.fn();
    const onValue = vi.fn();
    render(<Note {...{ onRequest, onAccept, onUndo, onValue }} />);
    await selectField();
    await user.click(screen.getByRole('button', { name: 'Improve' }));
    expect(onRequest).toHaveBeenCalledWith(
      expect.objectContaining({
        text: TEXT,
        selection: 'Please come early.',
        start: 25,
        end: TEXT.length,
        instruction: 'Improve',
        action: expect.objectContaining({ id: 'improve' }),
      }),
      expect.any(AbortSignal),
    );
    await screen.findByRole('button', { name: 'Accept' });
    expect(field()).toHaveValue(TEXT);
    await expectNoA11yViolations();
    await user.click(screen.getByRole('button', { name: 'Accept' }));
    const after = 'The hall opens at eight. Come early.';
    expect(field()).toHaveValue(after);
    expect(onValue).toHaveBeenLastCalledWith(after);
    expect(onAccept).toHaveBeenCalledWith(
      expect.objectContaining({ source: 'field', before: 'Please come early.', result: after }),
    );
    await user.click(screen.getByRole('button', { name: 'Undo' }));
    expect(field()).toHaveValue(TEXT);
    expect(onUndo).toHaveBeenCalledTimes(1);
    expect(screen.getByText('Change undone.')).toBeInTheDocument();
    expect(screen.queryByRole('dialog')).toBeNull();
  });

  it('Reject changes nothing and returns to the text', async () => {
    const user = userEvent.setup();
    const onReject = vi.fn();
    render(<Note onReject={onReject} />);
    await selectField();
    await user.click(screen.getByRole('button', { name: 'Improve' }));
    // A press elsewhere does not discard the suggestion.
    const reject = await screen.findByRole('button', { name: 'Reject' });
    await user.click(document.body);
    expect(reject).toBeInTheDocument();
    await user.click(reject);
    expect(onReject).toHaveBeenCalledTimes(1);
    expect(field()).toHaveValue(TEXT);
    expect(field()).toHaveFocus();
  });

  it('a described change and a menu action send their instruction', async () => {
    const user = userEvent.setup();
    const onRequest = vi.fn(() => ({ answer: 'It means: be on time.' }));
    render(<Note onRequest={onRequest} />);
    await selectField();
    await user.tab();
    await user.keyboard('  Make it friendly {Enter}');
    expect(onRequest).toHaveBeenLastCalledWith(
      expect.objectContaining({ instruction: 'Make it friendly', action: null }),
      expect.any(AbortSignal),
    );
    expect(await screen.findByText('It means: be on time.')).toBeInTheDocument();
    await waitFor(() =>
      expect(screen.getByRole('dialog', { name: 'Edit selection' })).toHaveFocus(),
    );
    await user.click(screen.getByRole('button', { name: 'Done' }));
    expect(field()).toHaveFocus();
    await selectField(0, 8);
    await user.click(screen.getByRole('button', { name: 'More actions' }));
    await user.click(await screen.findByRole('menuitem', { name: 'Casual' }));
    expect(onRequest).toHaveBeenLastCalledWith(
      expect.objectContaining({
        selection: 'The hall',
        action: expect.objectContaining({ id: 'tone-casual' }),
      }),
      expect.any(AbortSignal),
    );
  });

  it('ordinary text: onAccept gets the whole text; without it a suggestion can only be copied', async () => {
    const user = userEvent.setup();
    const onAccept = vi.fn();
    const { rerender } = render(
      <AiSelectionActions onRequest={() => 'nine'} onAccept={onAccept}>
        <p>{TEXT}</p>
      </AiSelectionActions>,
    );
    await selectWords('eight');
    await user.click(screen.getByRole('button', { name: 'Improve' }));
    await user.click(await screen.findByRole('button', { name: 'Accept' }));
    expect(onAccept).toHaveBeenCalledWith(
      expect.objectContaining({
        source: 'content',
        before: 'eight',
        after: 'nine',
        result: TEXT.replace('eight', 'nine'),
      }),
    );
    // No onUndo: nothing to offer.
    expect(screen.queryByRole('button', { name: 'Undo' })).toBeNull();
    await user.click(document.body);
    rerender(
      <AiSelectionActions onRequest={() => 'nine'}>
        <p>{TEXT}</p>
      </AiSelectionActions>,
    );
    await selectWords('hall');
    await user.click(screen.getByRole('button', { name: 'Improve' }));
    expect(await screen.findByRole('button', { name: 'Copy' })).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Accept' })).toBeNull();
  });

  it('Stop aborts, and a failure can be tried again', async () => {
    const user = userEvent.setup();
    const signals: AbortSignal[] = [];
    let fail = false;
    const onError = vi.fn();
    render(
      <Note
        onError={onError}
        onRequest={(_, signal) => {
          signals.push(signal);
          if (fail) throw new Error('offline');
          return new Promise(() => {});
        }}
      />,
    );
    await selectField();
    await user.click(screen.getByRole('button', { name: 'Improve' }));
    await user.click(screen.getByRole('button', { name: 'Stop' }));
    expect(signals[0]?.aborted).toBe(true);
    fail = true;
    await user.click(screen.getByRole('button', { name: 'Improve' }));
    expect(await screen.findByRole('alert')).toHaveTextContent('That didn’t work.');
    expect(onError).toHaveBeenCalledTimes(1);
    await expectNoA11yViolations();
    await user.click(screen.getByRole('button', { name: 'Try again' }));
    await waitFor(() => expect(signals).toHaveLength(3));
  });

  it('leaves text alone that changed while the assistant worked', async () => {
    const user = userEvent.setup();
    render(<Note />);
    await selectField();
    await user.click(screen.getByRole('button', { name: 'Improve' }));
    const accept = await screen.findByRole('button', { name: 'Accept' });
    await user.clear(field());
    await user.type(field(), 'Something else entirely.');
    await user.click(accept);
    expect(screen.getByRole('alert')).toHaveTextContent('The text has changed since.');
    expect(field()).toHaveValue('Something else entirely.');
  });

  it('never reads a password, and does nothing when disabled', async () => {
    const onRequest = vi.fn();
    render(
      <>
        <AiSelectionActions onRequest={onRequest}>
          <input type="password" aria-label="Secret" defaultValue="hunter22" />
        </AiSelectionActions>
        <Note disabled />
      </>,
    );
    for (const el of [screen.getByLabelText<HTMLInputElement>('Secret'), field()]) {
      act(() => {
        el.focus();
        el.setSelectionRange(0, 4);
        el.dispatchEvent(new Event('select', { bubbles: true }));
      });
      await new Promise((r) => setTimeout(r, 320));
      expect(screen.queryByRole('dialog')).toBeNull();
    }
  });

  it('starts on a given selection, and renders on the server', async () => {
    render(
      <AiSelectionActions onRequest={() => ''} defaultSelection={{ start: 4, end: 8 }}>
        <p>{TEXT}</p>
      </AiSelectionActions>,
    );
    expect(await bar()).toBeInTheDocument();
    expect(renderToString(<Note />)).toContain('mn-ai-selection-actions');
  });
});
