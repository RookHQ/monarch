import { createRef } from 'react';
import { describe, expect, it, vi } from 'vitest';
import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { renderToString } from 'react-dom/server';
import { expectNoA11yViolations } from '../../../../test/a11y.js';
import { AiTableChanges, type AiTableChangeRow, type AiTableChangesColumn } from './index.js';

const columns: AiTableChangesColumn[] = [
  { id: 'supplier', header: 'Supplier' },
  { id: 'days', header: 'Delivery', align: 'end', format: (d) => `${d} days` },
];
const rows: AiTableChangeRow[] = [
  {
    id: 'a',
    kind: 'remove',
    values: { supplier: 'Norvale Paper', days: 14 },
    reason: 'No orders since March.',
  },
  { id: 'b', kind: 'edit', values: { supplier: 'Alder & Finch', days: 9 }, changes: { days: 6 } },
  { id: 'c', kind: 'unchanged', values: { supplier: 'Tamar Mills', days: 7 } },
  { id: 'd', kind: 'add', values: { supplier: 'Kestrel Print', days: null } },
];
const box = (name: string) => screen.getByRole('checkbox', { name });

describe('AiTableChanges', () => {
  it('shows additions, removals and cell edits in a table, each said in words', async () => {
    const ref = createRef<HTMLDivElement>();
    render(
      <AiTableChanges
        ref={ref}
        className="x"
        data-testid="root"
        title="Tidy up"
        columns={columns}
        rows={rows}
        onApply={() => {}}
      />,
    );
    const root = screen.getByRole('group', { name: 'Tidy up' });
    expect(root).toBe(ref.current);
    expect(root).toHaveClass('mn-ai-table-changes', 'x');
    expect(root).toHaveAttribute('data-state', 'review');
    const table = screen.getByRole('table', { name: 'Tidy up' });
    expect(within(table).getByRole('columnheader', { name: 'Supplier' })).toBeInTheDocument();
    const edit = within(table).getByRole('row', { name: /Alder & Finch/ });
    expect(edit).toHaveTextContent('Was 9 days, now 6 days');
    expect(edit.querySelector('del')).toHaveTextContent('9 days');
    expect(edit).toHaveTextContent('Edit');
    expect(within(table).getByRole('row', { name: /Norvale/ })).toHaveTextContent('Remove');
    expect(within(table).getByRole('row', { name: /Kestrel/ })).toHaveTextContent('Add');
    // Context rows cannot be picked.
    const same = within(table).getByRole('row', { name: /Tamar Mills/ });
    expect(within(same).queryByRole('checkbox')).toBeNull();
    expect(screen.getByText('1 removal · 1 edit · 1 addition')).toBeInTheDocument();
    await expectNoA11yViolations();
  });

  it('a row that is left out changes the count, the button and what is applied', async () => {
    const user = userEvent.setup();
    const onApply = vi.fn();
    const onSelectedChange = vi.fn();
    render(
      <AiTableChanges
        columns={columns}
        rows={rows}
        onApply={onApply}
        onSelectedChange={onSelectedChange}
      />,
    );
    expect(screen.getByRole('button', { name: 'Apply 3 changes' })).toBeEnabled();
    box('Edit: Alder & Finch').focus();
    await user.keyboard(' ');
    expect(box('Edit: Alder & Finch')).not.toBeChecked();
    expect(onSelectedChange).toHaveBeenCalledWith(['a', 'd']);
    expect(box('Include all changes')).toBePartiallyChecked();
    expect(screen.getByText('1 removal · 1 addition')).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Apply 2 changes' }));
    expect(onApply).toHaveBeenCalledWith(['a', 'd']);
  });

  it('the header checkbox includes and clears all; with none, Apply is disabled', async () => {
    const user = userEvent.setup();
    render(
      <AiTableChanges columns={columns} rows={rows} defaultSelected={['d']} onApply={() => {}} />,
    );
    await user.click(box('Include all changes'));
    expect(screen.getByRole('button', { name: 'Apply 3 changes' })).toBeEnabled();
    await user.click(box('Include all changes'));
    expect(box('Remove: Norvale Paper')).not.toBeChecked();
    expect(screen.getByText('Nothing selected')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Apply changes' })).toBeDisabled();
  });

  it('follows a controlled selection', async () => {
    const user = userEvent.setup();
    const onSelectedChange = vi.fn();
    render(
      <AiTableChanges
        columns={columns}
        rows={rows}
        selected={['a']}
        onSelectedChange={onSelectedChange}
        onApply={() => {}}
      />,
    );
    await user.click(box('Add: Kestrel Print'));
    expect(onSelectedChange).toHaveBeenCalledWith(['a', 'd']);
    expect(box('Add: Kestrel Print')).not.toBeChecked();
  });

  it('opens and closes a reason from the keyboard', async () => {
    const user = userEvent.setup();
    render(<AiTableChanges columns={columns} rows={rows} onApply={() => {}} />);
    const why = screen.getByRole('button', { name: 'Why: Norvale Paper' });
    expect(why).toHaveAttribute('aria-expanded', 'false');
    why.focus();
    await user.keyboard('{Enter}');
    expect(why).toHaveAttribute('aria-expanded', 'true');
    const note = document.getElementById(why.getAttribute('aria-controls') ?? '');
    expect(note).toHaveTextContent('No orders since March.');
    await expectNoA11yViolations();
    await user.keyboard('{Enter}');
    expect(screen.queryByText('No orders since March.')).toBeNull();
  });

  it('applying, partly failed, retried, applied and undone; focus stays in the card', async () => {
    const user = userEvent.setup();
    const onApply = vi.fn();
    const onUndo = vi.fn();
    const props = { columns, onApply, onUndo };
    const { rerender } = render(<AiTableChanges {...props} rows={rows} />);
    const root = screen.getByRole('group');
    const status = screen.getByRole('status');
    expect(status).toBeEmptyDOMElement();
    await user.click(screen.getByRole('button', { name: 'Apply 3 changes' }));
    rerender(<AiTableChanges {...props} rows={rows} state="applying" />);
    expect(root).toHaveAttribute('aria-busy', 'true');
    expect(screen.getByRole('button', { name: 'Applying 3 changes' })).toHaveAttribute(
      'aria-busy',
      'true',
    );
    expect(box('Include all changes')).toBeDisabled();
    expect(status).toHaveTextContent('Applying 3 changes');

    const results: AiTableChangeRow[] = rows.map((r) =>
      r.id === 'b'
        ? { ...r, result: 'failed', error: 'Someone else is editing it.' }
        : r.kind === 'unchanged'
          ? r
          : { ...r, result: 'applied' },
    );
    rerender(<AiTableChanges {...props} rows={results} state="partial" />);
    expect(status).toHaveTextContent('2 applied, 1 not applied');
    expect(screen.getByRole('row', { name: /Alder/ })).toHaveTextContent('Not applied');
    expect(screen.getByText('Someone else is editing it.')).toBeInTheDocument();
    await expectNoA11yViolations();
    await user.click(screen.getByRole('button', { name: 'Try again' }));
    expect(onApply).toHaveBeenLastCalledWith(['b']);
    rerender(<AiTableChanges {...props} rows={results} state="applying" />);
    expect(status).toHaveTextContent('Applying 1 change');

    rerender(<AiTableChanges {...props} rows={rows} state="applied" />);
    expect(status).toHaveTextContent('3 changes applied');
    expect(root).toHaveFocus();
    await user.click(screen.getByRole('button', { name: 'Undo' }));
    expect(onUndo).toHaveBeenCalledOnce();
    rerender(<AiTableChanges {...props} rows={rows} state="undone" />);
    expect(status).toHaveTextContent('Changes undone');
    expect(root).toHaveFocus();
    expect(screen.getByRole('button', { name: 'Apply 3 changes' })).toBeEnabled();
  });

  it('says which rows were left out once applied', () => {
    render(
      <AiTableChanges
        columns={columns}
        rows={rows}
        defaultSelected={['a']}
        state="applied"
        onApply={() => {}}
      />,
    );
    expect(screen.getByRole('row', { name: /Norvale/ })).toHaveTextContent('Applied');
    expect(screen.getByRole('row', { name: /Kestrel/ })).toHaveTextContent('Left out');
    expect(screen.queryByRole('button', { name: 'Undo' })).toBeNull();
  });

  it('discards, translates, and says when there is nothing to change', async () => {
    const user = userEvent.setup();
    const onDiscard = vi.fn();
    const { rerender } = render(
      <AiTableChanges
        columns={columns}
        rows={rows}
        onApply={() => {}}
        onDiscard={onDiscard}
        messages={{ discard: 'Verwerfen', kinds: { add: 'Neu' } }}
      />,
    );
    await user.click(screen.getByRole('button', { name: 'Verwerfen' }));
    expect(onDiscard).toHaveBeenCalledOnce();
    expect(box('Neu: Kestrel Print')).toBeChecked();
    expect(box('Remove: Norvale Paper')).toBeChecked();
    rerender(<AiTableChanges columns={columns} rows={[rows[2]!]} onApply={() => {}} />);
    expect(screen.getByText('Nothing to change')).toBeInTheDocument();
    expect(screen.queryByRole('table')).toBeNull();
  });

  it('renders on the server', () => {
    expect(
      renderToString(<AiTableChanges columns={columns} rows={rows} onApply={() => {}} />),
    ).toContain('Norvale Paper');
  });
});
