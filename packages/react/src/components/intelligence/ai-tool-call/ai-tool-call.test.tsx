import { describe, expect, it } from 'vitest';
import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { renderToString } from 'react-dom/server';
import { createRef } from 'react';
import { expectNoA11yViolations } from '../../../../test/a11y.js';
import type { AiToolCallPart } from '../ai-conversation/index.js';
import {
  AiFileEditChip,
  AiToolCall,
  AiToolCallGroup,
  fileBaseName,
  formatToolValue,
  toolCallGroupState,
  humanizeToolName,
  toolCallDuration,
  toolLabel,
  truncateToolText,
} from './index.js';

const part = (
  overrides: { [K in keyof AiToolCallPart]?: AiToolCallPart[K] | undefined } = {},
): AiToolCallPart =>
  ({
    type: 'tool-call',
    id: 't1',
    name: 'search_documents',
    input: { query: 'Q3 plan', limit: 5 },
    state: 'succeeded',
    output: { hits: 2 },
    startedAt: '2026-01-01T10:00:00.000Z',
    endedAt: '2026-01-01T10:00:12.000Z',
    ...overrides,
  }) as AiToolCallPart;

describe('tool helpers', () => {
  it('humanizes tool names', () => {
    expect(humanizeToolName('search_documents')).toBe('Search documents');
    expect(humanizeToolName('searchDocuments')).toBe('Search documents');
    expect(humanizeToolName('crm.create-record')).toBe('Crm create record');
    expect(toolLabel('x_y', { x_y: 'Custom' })).toBe('Custom');
  });

  it('formats values', () => {
    expect(formatToolValue({ a: 1 })).toEqual({ text: '{\n  "a": 1\n}', json: true });
    expect(formatToolValue('{"a":1}')).toEqual({ text: '{\n  "a": 1\n}', json: true });
    expect(formatToolValue('plain text')).toEqual({ text: 'plain text', json: false });
    const circular: Record<string, unknown> = {};
    circular.self = circular;
    expect(formatToolValue(circular).json).toBe(false);
  });

  it('computes durations', () => {
    expect(toolCallDuration(part())).toBe(12000);
    expect(toolCallDuration({ startedAt: 'x', endedAt: 'y' })).toBeNull();
    expect(toolCallDuration({})).toBeNull();
  });
});

describe('AiToolCall', () => {
  it('renders the summary, state and duration; forwards props and ref', async () => {
    const ref = createRef<HTMLDivElement>();
    render(<AiToolCall ref={ref} data-testid="root" className="x" part={part()} />);
    const root = screen.getByTestId('root');
    expect(root).toHaveClass('mn-ai-tool-call', 'x');
    expect(root).toHaveAttribute('data-state', 'succeeded');
    expect(ref.current).toBe(root);
    expect(screen.getByText('Search documents')).toBeInTheDocument();
    expect(screen.getByText('Done')).toBeInTheDocument();
    expect(screen.getByText('12s')).toBeInTheDocument();
    await expectNoA11yViolations();
  });

  it('prefers summary over describeTool over toolLabels', () => {
    const { rerender } = render(
      <AiToolCall part={part()} toolLabels={{ search_documents: 'Document search' }} />,
    );
    expect(screen.getByText('Document search')).toBeInTheDocument();
    rerender(
      <AiToolCall
        part={part()}
        describeTool={(p) => `Searched documents for “${(p.input as { query: string }).query}”`}
      />,
    );
    expect(screen.getByText('Searched documents for “Q3 plan”')).toBeInTheDocument();
    rerender(<AiToolCall part={part()} summary="Custom summary" describeTool={() => 'no'} />);
    expect(screen.getByText('Custom summary')).toBeInTheDocument();
  });

  it('expands to show pretty-printed input and output', async () => {
    const user = userEvent.setup();
    const { container } = render(<AiToolCall data-testid="root-x" part={part()} />);
    expect(screen.queryByText('Input')).toBeNull();
    const summary = container.querySelector('summary')!;
    await user.tab();
    expect(summary).toHaveFocus();
    await user.click(summary);
    await waitFor(() => expect(container.querySelector('details')).toHaveAttribute('open'));
    await waitFor(() => expect(screen.getByTestId('root-x')).toHaveAttribute('data-open'));
    expect(screen.getAllByText('Input').length).toBeGreaterThan(0);
    expect(screen.getAllByText('Output').length).toBeGreaterThan(0);
    expect(container.textContent).toContain('"query": "Q3 plan"');
    expect(container.querySelector('.mn-ai-tool-call__name')).toHaveTextContent('search_documents');
    await expectNoA11yViolations();
  });

  it('shows the error of a failed call without expanding', () => {
    render(
      <AiToolCall
        part={part({ state: 'failed', error: 'Index unavailable', output: undefined })}
      />,
    );
    expect(screen.getByText('Failed')).toBeInTheDocument();
    expect(screen.getByText('Index unavailable')).toBeVisible();
  });

  it('labels every state with text', () => {
    const states = [
      'pending-approval',
      'awaiting-result',
      'running',
      'denied',
      'cancelled',
    ] as const;
    const labels = ['Waiting for approval', 'Waiting for result', 'Running', 'Denied', 'Cancelled'];
    states.forEach((state, i) => {
      const { unmount } = render(<AiToolCall part={part({ state, endedAt: undefined })} />);
      expect(screen.getByText(labels[i]!)).toBeInTheDocument();
      unmount();
    });
  });

  it('announces state changes but not the initial state', () => {
    const { rerender } = render(
      <AiToolCall part={part({ state: 'running', endedAt: undefined })} />,
    );
    expect(screen.getByRole('status')).toHaveTextContent('');
    rerender(<AiToolCall part={part()} />);
    expect(screen.getByRole('status')).toHaveTextContent('Search documents: Done');
  });

  it('accepts message overrides', () => {
    render(
      <AiToolCall
        part={part()}
        messages={{ states: { succeeded: 'Fertig' }, duration: () => 'zwölf' }}
      />,
    );
    expect(screen.getByText('Fertig')).toBeInTheDocument();
    expect(screen.getByText('zwölf')).toBeInTheDocument();
  });

  it('says when the approval expired or timed out, instead of a bare "Cancelled"', () => {
    const { rerender } = render(
      <AiToolCall part={part({ state: 'cancelled', approvalOutcome: 'expired' })} />,
    );
    expect(screen.getByText('Approval expired')).toBeInTheDocument();
    expect(screen.queryByText('Cancelled')).toBeNull();
    rerender(
      <AiToolCall
        part={part({ state: 'cancelled', approvalOutcome: 'timed-out' })}
        messages={{ approvalOutcomes: { 'timed-out': 'Nobody answered' } }}
      />,
    );
    expect(screen.getByText('Nobody answered')).toBeInTheDocument();
  });

  it('renders on the server', () => {
    const html = renderToString(<AiToolCall part={part()} defaultOpen />);
    expect(html).toContain('mn-ai-tool-call');
    expect(html).toContain('Search documents');
  });

  it('shows streaming argument text before the input is parsed', async () => {
    render(
      <AiToolCall
        part={part({ state: 'running', input: {}, inputText: '{"query":"Q', output: undefined })}
        defaultOpen
      />,
    );
    expect(await screen.findByText(/"query":"Q/)).toBeInTheDocument();
  });

  it('truncates a long output with Show all', async () => {
    const big = Array.from({ length: 200 }, (_, i) => `line ${i}`).join('\n');
    render(<AiToolCall part={part({ output: big })} defaultOpen maxValueLength={100} />);
    expect(screen.getByText(/Showing \d+ of 1,\d{3} characters/)).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'Show all' }));
    await waitFor(() => expect(screen.queryByRole('button', { name: 'Show all' })).toBeNull());
    expect(truncateToolText('abc', 0)).toEqual({ text: 'abc', truncated: false });
    expect(truncateToolText('a\nbcdefgh', 8)).toEqual({ text: 'a\nbcdefg', truncated: true });
  });
});

describe('AiToolCall chip and file edits', () => {
  it('the chip is one line: plain-words name, state and duration, no details to open', async () => {
    const { rerender } = render(<AiToolCall variant="chip" data-testid="chip" part={part()} />);
    const chip = screen.getByTestId('chip');
    expect(chip).toHaveAttribute('data-variant', 'chip');
    expect(chip).toHaveTextContent('Search documents');
    expect(chip).toHaveTextContent('12s');
    expect(chip.querySelector('details')).toBeNull();
    // A finished call keeps its state for screen readers only.
    expect(within(chip).getByText('Done')).toHaveClass('mn-visually-hidden');
    rerender(
      <AiToolCall variant="chip" data-testid="chip" part={part({ state: 'failed', error: 'x' })} />,
    );
    expect(within(screen.getByTestId('chip')).getByText('Failed')).not.toHaveClass(
      'mn-visually-hidden',
    );
    await expectNoA11yViolations();
  });

  it('a file edit says what happened to which file, with lines added and removed in words', () => {
    render(
      <AiToolCall
        variant="chip"
        data-testid="chip"
        part={part({ name: 'write_file', input: { path: 'docs/launch/plan.md' } })}
        fileEdit={(p) => ({
          path: (p.input as { path: string }).path,
          additions: 12,
          deletions: 1,
        })}
      />,
    );
    const chip = screen.getByTestId('chip');
    expect(chip).toHaveAttribute('data-file-edit');
    expect(chip).toHaveTextContent('Edited plan.md');
    expect(chip.querySelector('[title="docs/launch/plan.md"]')).not.toBeNull();
    expect(within(chip).getByText('12 lines added')).toHaveClass('mn-visually-hidden');
    expect(within(chip).getByText('1 line removed')).toHaveClass('mn-visually-hidden');
    expect(chip).toHaveTextContent('+12');
    expect(chip).toHaveTextContent('−1');
    expect(fileBaseName('a\\b\\c.txt')).toBe('c.txt');
    expect(fileBaseName('plan.md')).toBe('plan.md');
    expect(fileBaseName('docs/folder/')).toBe('folder');
  });

  it('AiFileEditChip stands alone, with its own action and translated verb', () => {
    const { container } = render(
      <AiFileEditChip
        path="src/app.ts"
        action="created"
        additions={40}
        messages={{ fileActions: { created: 'Créé' } }}
      />,
    );
    expect(container.firstChild).toHaveTextContent('Créé app.ts');
    expect(container.firstChild).toHaveTextContent('+40');
    expect(container.querySelector('[role="status"]')).toBeNull();
    expect(renderToString(<AiFileEditChip path="a.md" />)).toContain('Edited');
  });
});

describe('AiToolCallGroup', () => {
  const calls = [
    part({ id: 'a' }),
    part({ id: 'b', name: 'read_page', startedAt: undefined, endedAt: undefined }),
    part({ id: 'c', name: 'write_file' }),
    part({ id: 'd', name: 'send_summary' }),
  ];

  it('folds the calls into "Ran 4 steps" with the total time and expands to each call', async () => {
    const user = userEvent.setup();
    render(<AiToolCallGroup data-testid="group" parts={calls} />);
    const group = screen.getByTestId('group');
    expect(group).toHaveAttribute('data-state', 'done');
    expect(group).toHaveTextContent('Ran 4 steps');
    expect(group).toHaveTextContent('36s');
    expect(screen.queryByRole('list')).toBeNull();
    await user.click(screen.getByText('Ran 4 steps'));
    const list = screen.getByRole('list', { name: 'Steps' });
    expect(within(list).getAllByRole('listitem')).toHaveLength(4);
    expect(within(list).getByText('Read page')).toBeInTheDocument();
    // The steps do not each bring a live region; the group speaks for them.
    expect(list.querySelector('[role="status"]')).toBeNull();
    await expectNoA11yViolations();
  });

  it('names the current step while running, counts failures, and says the outcome once', () => {
    const running = [
      calls[0]!,
      part({ id: 'b', name: 'read_page', state: 'running', endedAt: undefined }),
      part({ id: 'c', name: 'write_file', state: 'running', endedAt: undefined }),
    ];
    const { rerender } = render(
      <AiToolCallGroup
        data-testid="group"
        parts={running}
        toolCallProps={{ toolLabels: { read_page: 'Read the page' } }}
      />,
    );
    const group = screen.getByTestId('group');
    expect(group).toHaveAttribute('data-state', 'running');
    expect(group).toHaveTextContent('Running step 2 of 3: Read the page');
    expect(screen.getByRole('status')).toHaveTextContent('');
    rerender(
      <AiToolCallGroup
        data-testid="group"
        parts={[calls[0]!, calls[1]!, part({ id: 'c', state: 'failed', error: 'No access' })]}
      />,
    );
    expect(group).toHaveAttribute('data-state', 'failed');
    expect(group).toHaveTextContent('Ran 3 steps');
    expect(group).toHaveTextContent('1 failed');
    expect(screen.getByRole('status')).toHaveTextContent('Ran 3 steps, 1 failed');
    expect(toolCallGroupState([part({ state: 'pending-approval' })])).toBe('waiting');
  });

  it('can show its steps as chips, open from the start, and renders on the server', () => {
    render(<AiToolCallGroup parts={calls} defaultOpen itemVariant="chip" />);
    expect(document.querySelectorAll('.mn-ai-tool-call[data-variant="chip"]')).toHaveLength(4);
    const html = renderToString(<AiToolCallGroup parts={calls} />);
    expect(html).toContain('Ran 4 steps');
  });
});
