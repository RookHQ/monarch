import { createRef, useState, type RefObject } from 'react';
import { describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { renderToString } from 'react-dom/server';
import { expectNoA11yViolations } from '../../../../test/a11y.js';
import { AiInsightDeck, type AiInsight, type AiInsightDeckProps } from './index.js';

const insights: AiInsight[] = [
  {
    id: 'one',
    text: ['Returning customers place ', { figure: '61%' }, ' of orders.'],
    figures: [
      { label: 'Returning', value: '61%', series: 'a', change: { value: 0.13 } },
      { label: 'New', value: '39%', series: 'b' },
    ],
    chart: {
      title: 'Share of orders by week',
      data: [
        { week: '3 Mar', a: 0.48, b: 0.52 },
        { week: '10 Mar', a: 0.61, b: null },
      ],
      xKey: 'week',
      series: [
        { key: 'a', label: 'Returning' },
        { key: 'b', label: 'New', dashed: true },
      ],
      valueFormat: { style: 'percent' },
    },
    question: 'What brought them back?',
    reason: 'Compared every order since March.',
    sources: [{ type: 'source', id: 's1', title: 'Orders', kind: 'record' }],
  },
  { id: 'two', text: 'First replies take 2.1 hours.', question: 'Which team changed most?' },
  { id: 'three', text: 'Returns are steady.' },
];

function Deck({
  deckRef,
  ...props
}: Partial<AiInsightDeckProps> & { deckRef?: RefObject<HTMLElement | null> }) {
  const [list, setList] = useState(insights);
  return (
    <AiInsightDeck
      ref={deckRef}
      locale="en"
      insights={list}
      onAsk={() => {}}
      onDismiss={(gone) => setList((all) => all.filter((i) => i.id !== gone.id))}
      {...props}
    />
  );
}
const next = () => screen.getByRole('button', { name: 'Next insight' });
const previous = () => screen.getByRole('button', { name: 'Previous insight' });
const live = (root: HTMLElement) => root.querySelector(':scope > [aria-live]');

describe('AiInsightDeck', () => {
  it('shows one insight with its figures, chart, table and question', async () => {
    const user = userEvent.setup();
    const onAsk = vi.fn();
    const ref = createRef<HTMLElement>();
    render(<Deck deckRef={ref} className="x" onAsk={onAsk} />);
    const root = screen.getByRole('region', { name: 'Insights' });
    expect(root).toBe(ref.current);
    expect(root).toHaveClass('mn-ai-insight-deck', 'x');
    expect(root).toHaveAttribute('data-status', 'ready');
    expect(screen.getByText('1 of 3')).toBeInTheDocument();
    expect(root).toHaveTextContent('Returning customers place 61% of orders.');
    const chart = screen.getByRole('figure', { name: 'Share of orders by week' });
    expect(chart).toHaveTextContent('3 Mar to 10 Mar');
    // The figures carry the line markers, so the legend is not shown twice.
    expect(chart).toHaveAttribute('data-legend', 'figures');
    expect(within(chart).getByRole('table')).toBeInTheDocument();
    await expectNoA11yViolations();
    await user.click(screen.getByRole('button', { name: 'What brought them back?' }));
    expect(onAsk).toHaveBeenCalledWith('What brought them back?', insights[0]);
  });

  it('turns the page with the buttons and the arrow keys, and says where it is', async () => {
    const user = userEvent.setup();
    const onIndexChange = vi.fn();
    render(<Deck onIndexChange={onIndexChange} />);
    const root = screen.getByRole('region');
    expect(live(root)).toBeEmptyDOMElement();
    await user.click(next());
    expect(onIndexChange).toHaveBeenLastCalledWith(1);
    expect(next()).toHaveFocus();
    expect(live(root)).toHaveTextContent('Insight 2 of 3. First replies take 2.1 hours.');
    await user.keyboard('{ArrowRight}');
    expect(screen.getByText('3 of 3')).toBeInTheDocument();
    expect(next()).toHaveFocus();
    // Round the end and back again.
    await user.keyboard('{ArrowRight}');
    expect(screen.getByText('1 of 3')).toBeInTheDocument();
    await user.keyboard('{ArrowLeft}');
    expect(live(root)).toHaveTextContent('Insight 3 of 3');
  });

  it('mirrors the arrow keys in right-to-left', async () => {
    const user = userEvent.setup();
    render(
      <div dir="rtl">
        <Deck />
      </div>,
    );
    next().focus();
    await user.keyboard('{ArrowLeft}');
    expect(screen.getByText('2 of 3')).toBeInTheDocument();
  });

  it('a swipe turns the page; a short, vertical or mouse drag does not', () => {
    render(<Deck />);
    const drag = (dx: number, dy = 0, pointerType = 'touch', on = '.mn-ai-insight-deck__text') => {
      const el = document.querySelector(on)!;
      // jsdom has no PointerEvent: a plain event with the fields the deck reads.
      const at = (type: string, x: number, y: number) => {
        const event = new Event(type, { bubbles: true });
        Object.assign(event, { pointerId: 1, pointerType, isPrimary: true });
        fireEvent(el, Object.assign(event, { clientX: x, clientY: y }));
      };
      at('pointerdown', 200, 200);
      at('pointermove', 200 + dx / 2, 200 + dy / 2);
      at('pointermove', 200 + dx, 200 + dy);
      at('pointerup', 200 + dx, 200 + dy);
    };
    drag(-20);
    drag(-60, 200);
    drag(-120, 0, 'mouse');
    drag(-120, 0, 'touch', '.mn-chart__plot');
    expect(screen.getByText('1 of 3')).toBeInTheDocument();
    drag(-120);
    expect(screen.getByText('2 of 3')).toBeInTheDocument();
    drag(120);
    expect(screen.getByText('1 of 3')).toBeInTheDocument();
  });

  it('the arrow keys on the chart read each point in words and leave the page alone', async () => {
    const user = userEvent.setup();
    render(<Deck />);
    const chart = screen.getByRole('figure');
    const plot = chart.querySelector<HTMLElement>('.mn-chart__plot')!;
    plot.focus();
    await user.keyboard('{Home}');
    expect(chart).toHaveTextContent('3 Mar: Returning 48%, New 52%');
    await user.keyboard('{ArrowRight}');
    expect(chart).toHaveTextContent('10 Mar: Returning 61%, New no value');
    expect(screen.getByText('1 of 3')).toBeInTheDocument();
    await user.keyboard('{Escape}');
    expect(chart).toHaveTextContent('3 Mar to 10 Mar');
    await user.click(screen.getByRole('button', { name: 'View as table' }));
    expect(screen.getByRole('region', { name: 'Share of orders by week' })).toBeInTheDocument();
  });

  it('opens the reason and sources, and closes them on a new page', async () => {
    const user = userEvent.setup();
    const onOpenSource = vi.fn();
    render(<Deck onOpenSource={onOpenSource} />);
    const why = screen.getByRole('button', { name: 'Why this' });
    await user.click(why);
    expect(why).toHaveAttribute('aria-expanded', 'true');
    expect(screen.getByText('Compared every order since March.')).toBeInTheDocument();
    await expectNoA11yViolations();
    await user.click(screen.getByRole('button', { name: 'Orders' }));
    expect(onOpenSource).toHaveBeenCalledWith(insights[0]!.sources![0]);
    await user.click(next());
    expect(screen.queryByRole('button', { name: 'Why this' })).toBeNull();
    await user.click(previous());
    expect(screen.queryByText('Compared every order since March.')).toBeNull();
  });

  it('dismisses down to the empty state and keeps focus in the card', async () => {
    const user = userEvent.setup();
    render(<Deck defaultIndex={2} />);
    const root = screen.getByRole('region');
    const dismiss = () => screen.getByRole('button', { name: 'Dismiss this insight' });
    await user.click(dismiss());
    expect(live(root)).toHaveTextContent('Dismissed. Insight 2 of 2. First replies');
    expect(dismiss()).toHaveFocus();
    await user.click(dismiss());
    // One left: nothing to page through.
    expect(screen.queryByRole('button', { name: 'Next insight' })).toBeNull();
    await user.click(dismiss());
    expect(root).toHaveAttribute('data-status', 'empty');
    expect(screen.getByText('No insights right now')).toBeInTheDocument();
    expect(root).toHaveFocus();
  });

  it('loading and error, with retry', async () => {
    const user = userEvent.setup();
    const onRetry = vi.fn();
    const { rerender } = render(<AiInsightDeck insights={insights} status="loading" />);
    expect(screen.getByRole('region')).toHaveAttribute('aria-busy', 'true');
    expect(screen.getByRole('status')).toHaveTextContent('Loading insights');
    expect(screen.queryByText('1 of 3')).toBeNull();
    rerender(<AiInsightDeck insights={[]} status="error" onRetry={onRetry} />);
    await user.click(screen.getByRole('button', { name: 'Try again' }));
    expect(onRetry).toHaveBeenCalledOnce();
    rerender(<AiInsightDeck insights={[]} status="error" />);
    expect(screen.getByRole('alert')).toHaveTextContent('The insights didn’t load.');
    await expectNoA11yViolations();
  });

  it('renders on the server', () => {
    expect(renderToString(<AiInsightDeck locale="en" insights={insights} />)).toContain('1 of 3');
  });
});
