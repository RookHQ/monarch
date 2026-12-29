import { createRef } from 'react';
import { describe, expect, it, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { renderToString } from 'react-dom/server';
import { expectNoA11yViolations } from '../../../../test/a11y.js';
import { AiRecommendation } from './index.js';

const options = {
  option: { id: 'a', label: 'Harbour Hall' },
  alternatives: [{ id: 'b', label: 'The Loft', description: 'Seats 45' }],
};

describe('AiRecommendation', () => {
  it('names and describes the suggestion, says its confidence and accepts the suggested option', async () => {
    const user = userEvent.setup();
    const onAccept = vi.fn();
    const ref = createRef<HTMLDivElement>();
    render(
      <AiRecommendation
        ref={ref}
        className="extra"
        title="Book the hall?"
        confidence="high"
        confidenceReason="64 replies"
        {...options}
        onAccept={onAccept}
      >
        It is free all day.
      </AiRecommendation>,
    );
    const card = screen.getByRole('group', { name: 'Book the hall?' });
    expect(card).toHaveAccessibleDescription('It is free all day.');
    expect(card).toHaveClass('mn-ai-recommendation', 'extra');
    expect(ref.current).toBe(card);
    expect(card).toHaveTextContent('High confidence · 64 replies');
    expect(screen.queryByRole('radio')).toBeNull();
    expect(screen.queryByRole('button', { name: 'Dismiss' })).toBeNull();
    await expectNoA11yViolations();
    await user.click(screen.getByRole('button', { name: 'Accept' }));
    expect(onAccept).toHaveBeenCalledExactlyOnceWith('a');
    expect(card).toHaveFocus();
    expect(screen.getByRole('status')).toHaveTextContent('Accepted: Harbour Hall');
    expect(screen.queryByRole('button')).toBeNull();
    await expectNoA11yViolations();
  });

  it('offers the alternatives by keyboard and accepts the one picked', async () => {
    const user = userEvent.setup();
    const onAccept = vi.fn();
    render(<AiRecommendation title="Book the hall?" {...options} onAccept={onAccept} />);
    await user.tab();
    const more = screen.getByRole('button', { name: 'Alternatives' });
    expect(more).toHaveFocus();
    expect(more).toHaveAttribute('aria-expanded', 'false');
    await user.keyboard('{Enter}');
    expect(more).toHaveAttribute('aria-expanded', 'true');
    expect(screen.getByRole('radio', { name: /Harbour Hall/ })).toBeChecked();
    await expectNoA11yViolations();
    await user.click(screen.getByRole('radio', { name: 'The Loft' }));
    await user.click(screen.getByRole('button', { name: 'Accept' }));
    expect(onAccept).toHaveBeenCalledExactlyOnceWith('b');
    expect(screen.getByRole('status')).toHaveTextContent('Accepted: The Loft');
  });

  it('dismisses, and follows a controlled decision', async () => {
    const user = userEvent.setup();
    const onDismiss = vi.fn();
    const props = { title: 'Book the hall?', onAccept: vi.fn(), onDismiss };
    const { rerender } = render(<AiRecommendation {...props} decision="pending" />);
    await user.click(screen.getByRole('button', { name: 'Dismiss' }));
    expect(onDismiss).toHaveBeenCalledTimes(1);
    // Controlled: nothing changes until the prop does.
    expect(screen.getByRole('button', { name: 'Accept' })).toBeInTheDocument();
    rerender(
      <AiRecommendation {...props} decision="dismissed" messages={{ dismissed: 'Écarté' }} />,
    );
    expect(screen.getByRole('status')).toHaveTextContent('Écarté');
  });

  it('asks for a choice when nothing is suggested', () => {
    render(
      <AiRecommendation
        title="Pick a hall"
        alternatives={options.alternatives}
        defaultOpen
        onAccept={vi.fn()}
      />,
    );
    expect(screen.getByRole('button', { name: 'Accept' })).toBeDisabled();
    expect(screen.getByRole('radio', { name: 'The Loft' })).not.toBeChecked();
  });

  it('renders on the server', () => {
    const html = renderToString(<AiRecommendation title="Book?" onAccept={() => {}} />);
    expect(html).toContain('mn-ai-recommendation');
  });
});
