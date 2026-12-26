import { describe, expect, it, vi } from 'vitest';
import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { renderToString } from 'react-dom/server';
import { createRef } from 'react';
import { expectNoA11yViolations } from '../../../../test/a11y.js';
import type { AiPart } from '../ai-conversation/index.js';
import { AiActivityTrace, aiActivityFromParts, type AiActivityItem } from './index.js';

const items: AiActivityItem[] = [
  { kind: 'reasoning', id: 'r1', text: 'Start with the report.', durationMs: 4000 },
  { kind: 'search', id: 's1', query: 'Q3 revenue report', sourceCount: 8, durationMs: 6000 },
  { kind: 'step', id: 'p1', label: 'Read the reports', detail: '14 pages', durationMs: 12000 },
  {
    kind: 'edit',
    id: 'e1',
    path: 'docs/launch/summary.md',
    additions: 12,
    deletions: 1,
    durationMs: 9000,
  },
  { kind: 'tool', id: 't1', name: 'send_summary', durationMs: 5000 },
];

describe('AiActivityTrace', () => {
  it('closed, it is one line with the total time; ref and props are forwarded', async () => {
    const ref = createRef<HTMLDivElement>();
    const { rerender } = render(
      <AiActivityTrace ref={ref} data-testid="root" className="x" items={items} />,
    );
    const root = screen.getByTestId('root');
    expect(root).toHaveClass('mn-ai-activity-trace', 'x');
    expect(ref.current).toBe(root);
    expect(root).toHaveAttribute('data-state', 'done');
    expect(screen.getByText('Worked for 36s')).toBeInTheDocument();
    expect(screen.getByText('Assistant activity:')).toHaveClass('mn-visually-hidden');
    expect(screen.queryByRole('list')).toBeNull();
    await expectNoA11yViolations();
    rerender(<AiActivityTrace items={items} durationMs={65000} />);
    expect(screen.getByText('Worked for 1m 5s')).toBeInTheDocument();
    rerender(<AiActivityTrace items={[{ kind: 'step', id: 'a', label: 'Looked it up' }]} />);
    expect(screen.getByText('Worked')).toBeInTheDocument();
  });

  it('open: a typed line per item, each with its state in words', async () => {
    const user = userEvent.setup();
    const onOpenChange = vi.fn();
    render(<AiActivityTrace items={items} onOpenChange={onOpenChange} />);
    await user.click(screen.getByText('Worked for 36s'));
    expect(onOpenChange).toHaveBeenCalledWith(true);
    const list = screen.getByRole('list', { name: 'Activity' });
    const lines = within(list).getAllByRole('listitem');
    expect(lines.map((l) => l.getAttribute('data-kind'))).toEqual([
      'reasoning',
      'search',
      'step',
      'edit',
      'tool',
    ]);
    expect(lines[0]).toHaveTextContent('Thought');
    expect(lines[0]).toHaveTextContent('Start with the report.');
    expect(lines[1]).toHaveTextContent('Searched for “Q3 revenue report”');
    expect(lines[1]).toHaveTextContent('8 sources');
    expect(lines[2]).toHaveTextContent('Read the reports');
    expect(lines[2]).toHaveTextContent('14 pages');
    expect(lines[3]).toHaveTextContent('Edited summary.md');
    expect(lines[3]!.querySelector('[title="docs/launch/summary.md"]')).not.toBeNull();
    expect(within(lines[3]!).getByText('12 lines added')).toHaveClass('mn-visually-hidden');
    expect(within(lines[3]!).getByText('1 line removed')).toHaveClass('mn-visually-hidden');
    expect(lines[4]).toHaveTextContent('Send summary');
    // Done is said, not shown.
    expect(within(lines[4]!).getByText(', Done')).toHaveClass('mn-visually-hidden');
    await expectNoA11yViolations();
  });

  it('working: the current line in the summary, then the outcome announced once', () => {
    const working: AiActivityItem[] = [
      items[0]!,
      { kind: 'search', id: 's1', query: 'Q3 report', state: 'running' },
    ];
    const { rerender } = render(<AiActivityTrace data-testid="root" items={working} defaultOpen />);
    const root = screen.getByTestId('root');
    expect(root).toHaveAttribute('data-state', 'running');
    expect(root.querySelector('.mn-ai-activity-trace__label')).toHaveTextContent(
      'Searching for “Q3 report”…',
    );
    expect(within(screen.getAllByRole('listitem')[1]!).getByText('In progress')).toBeVisible();
    expect(screen.getByRole('status')).toHaveTextContent('');
    rerender(
      <AiActivityTrace
        data-testid="root"
        defaultOpen
        items={[
          items[0]!,
          { kind: 'search', id: 's1', query: 'Q3 report', state: 'failed', durationMs: 2000 },
        ]}
      />,
    );
    expect(root).toHaveAttribute('data-state', 'failed');
    expect(root.querySelector('.mn-ai-activity-trace__label')).toHaveTextContent('Worked for 6s');
    expect(root.querySelector('.mn-ai-activity-trace__summary')).toHaveTextContent('1 failed');
    expect(screen.getByRole('status')).toHaveTextContent('Worked for 6s, 1 failed');
    expect(within(screen.getAllByRole('listitem')[1]!).getByText('Failed')).toBeVisible();
    rerender(<AiActivityTrace data-testid="root" items={working} announce={false} />);
    expect(screen.queryByRole('status')).toBeNull();
  });

  it('aiActivityFromParts: reasoning, tool calls and plan steps; a waiting call is left out', () => {
    const parts: AiPart[] = [
      { type: 'reasoning', text: 'Think', state: 'done', durationMs: 2000 },
      { type: 'text', text: 'Answer', state: 'done' },
      {
        type: 'tool-call',
        id: 'c1',
        name: 'search_documents',
        input: { query: 'plan' },
        output: { hits: 3 },
        state: 'succeeded',
        startedAt: '2026-03-02T10:00:00.000Z',
        endedAt: '2026-03-02T10:00:04.000Z',
      },
      { type: 'tool-call', id: 'c2', name: 'send_email', input: {}, state: 'running' },
      { type: 'tool-call', id: 'c3', name: 'delete_all', input: {}, state: 'pending-approval' },
      { type: 'reasoning', text: '', state: 'done', redacted: true },
      {
        type: 'plan',
        id: 'p',
        steps: [
          {
            id: 'a',
            label: 'Collect',
            state: 'done',
            startedAt: '2026-03-02T10:00:00.000Z',
            endedAt: '2026-03-02T10:00:03.000Z',
          },
          { id: 'b', label: 'Later', state: 'todo' },
        ],
      },
    ];
    const built = aiActivityFromParts(parts, {
      toolLabels: { send_email: 'Send the email' },
      classifyTool: (part) =>
        part.name === 'search_documents'
          ? {
              kind: 'search',
              id: part.id,
              query: (part.input as { query: string }).query,
              sourceCount: (part.output as { hits: number }).hits,
            }
          : undefined,
    });
    expect(built).toEqual([
      { kind: 'reasoning', id: 'reasoning-0', text: 'Think', state: 'done', durationMs: 2000 },
      { kind: 'search', id: 'c1', query: 'plan', sourceCount: 3 },
      { kind: 'tool', id: 'c2', name: 'send_email', state: 'running', label: 'Send the email' },
      { kind: 'reasoning', id: 'reasoning-5', text: '', state: 'done', redacted: true },
      { kind: 'step', id: 'plan-p-a', label: 'Collect', state: 'done', durationMs: 3000 },
    ]);
    render(<AiActivityTrace items={built} defaultOpen />);
    expect(screen.getByText('Reasoning hidden')).toBeInTheDocument();
    // The running tool names the summary.
    expect(document.querySelector('.mn-ai-activity-trace__label')).toHaveTextContent(
      'Send the email…',
    );
  });

  it('takes translated strings', () => {
    render(
      <AiActivityTrace
        items={items}
        defaultOpen
        messages={{
          workedFor: (d) => `Terminé en ${d}`,
          fileActions: { edited: 'Modifié' },
          states: { done: 'Terminé' },
        }}
      />,
    );
    expect(screen.getByText('Terminé en 36s')).toBeInTheDocument();
    expect(screen.getByText('Modifié summary.md')).toBeInTheDocument();
  });

  it('renders on the server', () => {
    const html = renderToString(<AiActivityTrace items={items} defaultOpen />);
    expect(html).toContain('mn-ai-activity-trace');
    expect(html).toContain('Worked for 36s');
    expect(html).toContain('dir="auto"');
  });
});
