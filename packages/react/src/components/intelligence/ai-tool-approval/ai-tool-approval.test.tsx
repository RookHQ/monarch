import { describe, expect, it, vi } from 'vitest';
import { act, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { renderToString } from 'react-dom/server';
import { createRef, useState } from 'react';
import { expectNoA11yViolations } from '../../../../test/a11y.js';
import { mockTransport, useAiConversation, type AiToolCallPart } from '../ai-conversation/index.js';
import { AiToolApproval, AiToolApprovalQueue } from './index.js';

const part = (overrides: Partial<AiToolCallPart> = {}): AiToolCallPart => ({
  type: 'tool-call',
  id: 'mail-1',
  name: 'send_email',
  input: { to: ['a@example.test', 'b@example.test'], subject: 'Weekly update' },
  state: 'pending-approval',
  ...overrides,
});

describe('AiToolApproval', () => {
  it('renders the gate with readable arguments; forwards props and ref', async () => {
    const ref = createRef<HTMLDivElement>();
    render(
      <AiToolApproval
        ref={ref}
        data-testid="root"
        className="x"
        part={part()}
        onApprove={() => {}}
        onDeny={() => {}}
      />,
    );
    const root = screen.getByTestId('root');
    expect(root).toHaveClass('mn-ai-tool-approval', 'x');
    expect(ref.current).toBe(root);
    expect(root).toHaveAttribute('data-risk', 'medium');
    expect(root).toHaveAttribute('data-state', 'pending');
    expect(screen.getByRole('group', { name: 'Send email' })).toBe(root);
    expect(screen.getByText('To')).toBeInTheDocument();
    expect(screen.getByText('a@example.test, b@example.test')).toBeInTheDocument();
    expect(screen.getByText('Medium risk')).toBeInTheDocument();
    await expectNoA11yViolations();
  });

  it('announces assertively when it appears', async () => {
    render(
      <AiToolApproval
        part={part()}
        describe={() => 'Send email to 2 people'}
        onApprove={() => {}}
        onDeny={() => {}}
      />,
    );
    await waitFor(() =>
      expect(screen.getByRole('alert')).toHaveTextContent(
        'Approval needed: Send email to 2 people',
      ),
    );
  });

  it('approves without input when the arguments were not edited', async () => {
    const onApprove = vi.fn();
    render(<AiToolApproval part={part()} onApprove={onApprove} onDeny={() => {}} />);
    await userEvent.setup().click(screen.getByRole('button', { name: 'Approve' }));
    expect(onApprove).toHaveBeenCalledWith();
    expect(screen.getByText('Approved')).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Approve' })).toBeNull();
  });

  it('approves edited arguments and rejects invalid JSON', async () => {
    const user = userEvent.setup();
    const onApprove = vi.fn();
    render(<AiToolApproval part={part()} onApprove={onApprove} onDeny={() => {}} />);
    await user.click(screen.getByRole('button', { name: 'Edit arguments' }));
    const editor = screen.getByRole('textbox', { name: 'Arguments (JSON)' });
    expect(editor).toHaveFocus();
    await user.clear(editor);
    await user.paste('{"to": [');
    await user.click(screen.getByRole('button', { name: 'Approve' }));
    expect(onApprove).not.toHaveBeenCalled();
    expect(screen.getByText('Fix the JSON before approving.')).toBeInTheDocument();
    expect(editor).toHaveAttribute('aria-invalid', 'true');
    expect(editor).toHaveFocus();
    await user.clear(editor);
    await user.paste('{"to": ["c@example.test"]}');
    await user.click(screen.getByRole('button', { name: 'Approve' }));
    expect(onApprove).toHaveBeenCalledWith({ to: ['c@example.test'] });
  });

  it('denies with an optional reason', async () => {
    const user = userEvent.setup();
    const onDeny = vi.fn();
    const { rerender } = render(
      <AiToolApproval part={part()} onApprove={() => {}} onDeny={onDeny} />,
    );
    await user.click(screen.getByRole('button', { name: 'Add a reason' }));
    const reason = screen.getByRole('textbox', { name: 'Reason (optional)' });
    expect(reason).toHaveFocus();
    await user.type(reason, 'Wrong recipients');
    await user.click(screen.getByRole('button', { name: 'Deny' }));
    expect(onDeny).toHaveBeenCalledWith('Wrong recipients');
    expect(screen.getByText('Denied')).toBeInTheDocument();

    onDeny.mockClear();
    rerender(<AiToolApproval part={part({ id: 'mail-2' })} onApprove={() => {}} onDeny={onDeny} />);
    await user.click(screen.getByRole('button', { name: 'Deny' }));
    expect(onDeny).toHaveBeenCalledWith();
  });

  it('calls onAlwaysAllow before approving when ticked, never for destructive', async () => {
    const user = userEvent.setup();
    const calls: string[] = [];
    const { rerender } = render(
      <AiToolApproval
        part={part()}
        onAlwaysAllow={(name) => calls.push(`always:${name}`)}
        onApprove={() => calls.push('approve')}
        onDeny={() => {}}
      />,
    );
    await user.click(screen.getByRole('checkbox', { name: 'Always allow this tool' }));
    await user.click(screen.getByRole('button', { name: 'Approve' }));
    expect(calls).toEqual(['always:send_email', 'approve']);
    rerender(
      <AiToolApproval
        part={part({ id: 'other' })}
        risk="destructive"
        onAlwaysAllow={() => {}}
        onApprove={() => {}}
        onDeny={() => {}}
      />,
    );
    expect(screen.queryByRole('checkbox')).toBeNull();
  });

  it('a plain confirmation: no arguments, no reason, no risk badge, own words', async () => {
    const onApprove = vi.fn();
    const onDeny = vi.fn();
    render(
      <AiToolApproval
        part={part()}
        describe={() => 'Send the weekly update to 2 people?'}
        showArguments={false}
        allowReason={false}
        showRisk={false}
        messages={{ eyebrow: '', approve: 'Yes', deny: 'No' }}
        onApprove={onApprove}
        onDeny={onDeny}
      />,
    );
    expect(
      screen.getByRole('group', { name: 'Send the weekly update to 2 people?' }),
    ).toBeVisible();
    expect(screen.queryByText('Details')).toBeNull();
    expect(screen.queryByText('a@example.test, b@example.test')).toBeNull();
    expect(screen.queryByText('Approval needed')).toBeNull();
    expect(screen.queryByText('Medium risk')).toBeNull();
    // Nothing to edit when the arguments are not shown.
    expect(screen.queryByRole('button', { name: 'Edit arguments' })).toBeNull();
    expect(screen.queryByRole('button', { name: 'Add a reason' })).toBeNull();
    expect(screen.getAllByRole('button').map((b) => b.textContent)).toEqual(['No', 'Yes']);
    await userEvent.setup().click(screen.getByRole('button', { name: 'Yes' }));
    expect(onApprove).toHaveBeenCalledWith();
    await expectNoA11yViolations();
  });

  it('every string can be replaced, including the stand-in for an empty value', () => {
    render(
      <AiToolApproval
        part={part({ input: { note: null } })}
        messages={{ emptyValue: 'Not set', arguments: 'What it will use' }}
        onApprove={() => {}}
        onDeny={() => {}}
      />,
    );
    expect(screen.getByText('Not set')).toBeInTheDocument();
    expect(screen.getByText('What it will use')).toBeInTheDocument();
  });

  it('destructive: danger tone, consequence line, focus on Deny', async () => {
    render(
      <AiToolApproval
        part={part({ name: 'delete_records', input: { ids: [1, 2, 3] } })}
        risk="destructive"
        focusOnMount
        describe={() => 'Delete 3 records'}
        onApprove={() => {}}
        onDeny={() => {}}
      />,
    );
    const group = screen.getByRole('group', { name: 'Delete 3 records' });
    expect(group).toHaveAttribute('data-risk', 'destructive');
    expect(group).toHaveAccessibleDescription('This can’t be undone once it runs.');
    expect(screen.getByRole('button', { name: 'Approve' })).toHaveAttribute(
      'data-variant',
      'danger',
    );
    expect(screen.getByRole('button', { name: 'Deny' })).toHaveFocus();
    await expectNoA11yViolations();
  });

  it('focusOnMount puts focus on Approve for low risk, and never takes focus by default', () => {
    const { unmount } = render(
      <AiToolApproval
        part={part()}
        risk="low"
        focusOnMount
        onApprove={() => {}}
        onDeny={() => {}}
      />,
    );
    expect(screen.getByRole('button', { name: 'Approve' })).toHaveFocus();
    unmount();
    render(<AiToolApproval part={part()} onApprove={() => {}} onDeny={() => {}} />);
    expect(document.body).toHaveFocus();
  });

  it('keeps focus in the card after deciding', async () => {
    render(<AiToolApproval part={part()} onApprove={() => {}} onDeny={() => {}} />);
    await userEvent.setup().click(screen.getByRole('button', { name: 'Approve' }));
    expect(screen.getByRole('group')).toHaveFocus();
  });

  it('shows the outcome for a call that is no longer pending', () => {
    const { rerender } = render(
      <AiToolApproval part={part({ state: 'running' })} onApprove={() => {}} onDeny={() => {}} />,
    );
    expect(screen.getByText('Approved')).toBeInTheDocument();
    rerender(
      <AiToolApproval part={part({ state: 'cancelled' })} onApprove={() => {}} onDeny={() => {}} />,
    );
    expect(screen.getByText('Cancelled')).toBeInTheDocument();
  });

  it('continues the reply through useAiConversation and mockTransport', async () => {
    const transport = mockTransport({
      delayMs: 0,
      reply: [
        { type: 'text-delta', text: 'I will send it. ' },
        { type: 'part', part: part() },
      ],
    });
    let start: () => void = () => {};
    function Harness() {
      const conv = useAiConversation({ transport });
      start = () => conv.send('Email the team');
      const tool = conv.messages
        .flatMap((m) => m.parts)
        .find((p): p is AiToolCallPart => p.type === 'tool-call');
      return (
        <div>
          <p data-testid="status">{conv.status}</p>
          <p data-testid="text">
            {conv.messages
              .filter((m) => m.role === 'assistant')
              .flatMap((m) => m.parts)
              .map((p) => (p.type === 'text' ? p.text : ''))
              .join('')}
          </p>
          {tool ? (
            <AiToolApproval
              part={tool}
              onApprove={(input) => conv.approveTool(tool.id, input)}
              onDeny={(reason) => conv.denyTool(tool.id, reason)}
            />
          ) : null}
        </div>
      );
    }
    render(<Harness />);
    act(() => start());
    await waitFor(() =>
      expect(screen.getByTestId('status')).toHaveTextContent('awaiting-approval'),
    );
    await userEvent.setup().click(screen.getByRole('button', { name: 'Approve' }));
    await waitFor(() => expect(screen.getByTestId('status')).toHaveTextContent('idle'));
    expect(screen.getByTestId('text')).toHaveTextContent('I will send it. Done.');
    expect(screen.getByText('Approved')).toBeInTheDocument();
  });

  it('counts down to the deadline, announces a few moments only, then expires and cannot be approved', () => {
    vi.useFakeTimers();
    try {
      vi.setSystemTime(new Date('2026-03-02T10:00:00.000Z'));
      const onExpire = vi.fn();
      const onApprove = vi.fn();
      render(
        <AiToolApproval
          data-testid="root"
          part={part({ approvalExpiresAt: '2026-03-02T10:00:42.000Z' })}
          onApprove={onApprove}
          onDeny={() => {}}
          onExpire={onExpire}
        />,
      );
      const timer = screen.getByRole('timer');
      expect(timer).toHaveTextContent('Expires in 0:42');
      // The visible clock is not a live region.
      expect(timer).toHaveAttribute('aria-live', 'off');
      const status = screen.getByRole('status');
      expect(status).toHaveTextContent('');
      act(() => vi.advanceTimersByTime(12_000));
      expect(timer).toHaveTextContent('Expires in 0:30');
      expect(status).toHaveTextContent('Expires in 30 seconds');
      act(() => vi.advanceTimersByTime(5_000));
      // Still the 30-second notice: nothing is read every second.
      expect(status).toHaveTextContent('Expires in 30 seconds');
      act(() => vi.advanceTimersByTime(15_000));
      expect(status).toHaveTextContent('Expires in 10 seconds');
      expect(document.querySelector('.mn-ai-tool-approval__expiry')).toHaveAttribute('data-urgent');
      act(() => vi.advanceTimersByTime(10_000));
      expect(onExpire).toHaveBeenCalledTimes(1);
      expect(screen.getByTestId('root')).toHaveAttribute('data-state', 'expired');
      expect(screen.queryByRole('button', { name: 'Approve' })).toBeNull();
      expect(screen.queryByRole('timer')).toBeNull();
      expect(screen.getByText('Expired')).toBeInTheDocument();
      expect(status).toHaveTextContent('Expired. Nobody decided in time');
      act(() => vi.advanceTimersByTime(5_000));
      expect(onExpire).toHaveBeenCalledTimes(1);
      expect(onApprove).not.toHaveBeenCalled();
    } finally {
      vi.useRealTimers();
    }
  });

  it('shows timed-out and failed outcomes with no way to approve', () => {
    const { rerender } = render(
      <AiToolApproval
        data-testid="root"
        part={part({ state: 'cancelled', approvalOutcome: 'timed-out' })}
        onApprove={() => {}}
        onDeny={() => {}}
      />,
    );
    expect(screen.getByTestId('root')).toHaveAttribute('data-state', 'timed-out');
    expect(screen.getByText('Timed out')).toBeInTheDocument();
    expect(screen.queryByRole('button')).toBeNull();
    rerender(
      <AiToolApproval
        data-testid="root"
        part={part({ error: 'The mail service refused it.' })}
        outcome="failed"
        onApprove={() => {}}
        onDeny={() => {}}
      />,
    );
    expect(screen.getByTestId('root')).toHaveAttribute('data-state', 'failed');
    expect(screen.getByText('Couldn’t be completed')).toBeInTheDocument();
    expect(screen.getByText('The mail service refused it.')).toHaveAttribute('dir', 'auto');
    expect(screen.queryByRole('button')).toBeNull();
  });

  it('offers a scope choice in place of the checkbox, never for destructive', async () => {
    const user = userEvent.setup();
    const onApprove = vi.fn();
    const onAlwaysAllow = vi.fn();
    const { rerender } = render(
      <AiToolApproval
        part={part()}
        scopes={['once', 'session', 'always']}
        onAlwaysAllow={onAlwaysAllow}
        onApprove={onApprove}
        onDeny={() => {}}
      />,
    );
    expect(screen.queryByRole('checkbox')).toBeNull();
    const group = screen.getByRole('radiogroup', { name: 'Allow' });
    expect(group).toBeInTheDocument();
    expect(screen.getByRole('radio', { name: 'Just this once' })).toBeChecked();
    await user.click(screen.getByRole('radio', { name: 'For this session' }));
    await user.click(screen.getByRole('button', { name: 'Approve' }));
    expect(onApprove).toHaveBeenCalledWith(undefined, { scope: 'session' });
    expect(onAlwaysAllow).not.toHaveBeenCalled();
    await expectNoA11yViolations();

    rerender(
      <AiToolApproval
        part={part({ id: 'mail-2' })}
        scopes={['once', 'session', 'always']}
        onAlwaysAllow={onAlwaysAllow}
        onApprove={onApprove}
        onDeny={() => {}}
      />,
    );
    await user.click(screen.getByRole('radio', { name: 'Always' }));
    await user.click(screen.getByRole('button', { name: 'Approve' }));
    expect(onAlwaysAllow).toHaveBeenCalledWith('send_email');
    expect(onApprove).toHaveBeenLastCalledWith(undefined, { scope: 'always' });

    rerender(
      <AiToolApproval
        part={part({ id: 'del' })}
        risk="destructive"
        scopes={['once', 'session', 'always']}
        onApprove={onApprove}
        onDeny={() => {}}
      />,
    );
    expect(screen.queryByRole('radiogroup')).toBeNull();
  });

  it('offers Ask again only once nobody decided', async () => {
    const user = userEvent.setup();
    const onAskAgain = vi.fn();
    const props = { onApprove: vi.fn(), onDeny: vi.fn(), onAskAgain };
    const { rerender } = render(<AiToolApproval {...props} part={part()} />);
    expect(screen.queryByRole('button', { name: 'Ask again' })).toBeNull();
    for (const outcome of ['expired', 'timed-out', 'failed'] as const) {
      const ended = part({ approvalOutcome: outcome });
      rerender(<AiToolApproval {...props} part={ended} />);
      // Nothing is waiting any more, so nothing says that approval is needed.
      expect(screen.queryByText('Approval needed')).toBeNull();
      await user.click(screen.getByRole('button', { name: 'Ask again' }));
      expect(onAskAgain).toHaveBeenLastCalledWith(ended);
    }
    await expectNoA11yViolations();
    rerender(<AiToolApproval {...props} part={part({ state: 'denied' })} />);
    expect(screen.queryByRole('button', { name: 'Ask again' })).toBeNull();
  });

  it('says why it asks and what that rests on', async () => {
    render(
      <AiToolApproval
        part={part()}
        description="Two people asked about this."
        evidence={[{ id: 'a', text: 'Where is my refund?', source: 'Support, Tuesday' }]}
        onApprove={vi.fn()}
        onDeny={vi.fn()}
      />,
    );
    expect(screen.getByRole('group')).toHaveAccessibleDescription('Two people asked about this.');
    expect(screen.getByRole('listitem')).toHaveTextContent('Where is my refund?Support, Tuesday');
    await expectNoA11yViolations();
  });

  it('the approve shortcut works for low and medium risk only', async () => {
    const user = userEvent.setup();
    const onApprove = vi.fn();
    const { rerender } = render(
      <AiToolApproval part={part()} approveShortcut onApprove={onApprove} onDeny={() => {}} />,
    );
    expect(screen.getByText('Ctrl+Enter to approve')).toBeInTheDocument();
    // Plain Enter on Deny denies; it never approves.
    screen.getByRole('button', { name: 'Deny' }).focus();
    await user.keyboard('{Control>}{Enter}{/Control}');
    expect(onApprove).toHaveBeenCalledTimes(1);

    for (const risk of ['high', 'destructive'] as const) {
      onApprove.mockClear();
      rerender(
        <AiToolApproval
          part={part({ id: risk })}
          risk={risk}
          approveShortcut
          onApprove={onApprove}
          onDeny={() => {}}
        />,
      );
      expect(screen.queryByText(/to approve/)).toBeNull();
      screen.getByRole('button', { name: 'Edit arguments' }).focus();
      await user.keyboard('{Control>}{Enter}{/Control}');
      expect(onApprove).not.toHaveBeenCalled();
    }

    // Without the prop there is no shortcut at all.
    rerender(
      <AiToolApproval part={part({ id: 'plain' })} onApprove={onApprove} onDeny={() => {}} />,
    );
    screen.getByRole('button', { name: 'Edit arguments' }).focus();
    await user.keyboard('{Control>}{Enter}{/Control}');
    expect(onApprove).not.toHaveBeenCalled();
  });

  it('renders on the server', () => {
    const html = renderToString(
      <AiToolApproval part={part()} onApprove={() => {}} onDeny={() => {}} />,
    );
    expect(html).toContain('mn-ai-tool-approval');
    expect(html).toContain('Send email');
  });

  it('marks argument values dir="auto"', () => {
    const { container } = render(
      <AiToolApproval part={part()} onApprove={() => {}} onDeny={() => {}} />,
    );
    const values = container.querySelectorAll('.mn-ai-tool-approval__value');
    expect(values.length).toBeGreaterThan(0);
    for (const value of values) expect(value).toHaveAttribute('dir', 'auto');
  });
});

describe('AiToolApprovalQueue', () => {
  const calls = [
    part({ id: 'a', name: 'send_email' }),
    part({ id: 'b', name: 'create_event', input: { title: 'Review' } }),
    part({ id: 'c', name: 'delete_records', input: { ids: [1, 2] }, risk: 'destructive' }),
  ];

  it('shows one request at a time with its position, and moves with Previous and Next', async () => {
    const user = userEvent.setup();
    render(<AiToolApprovalQueue parts={calls} onApprove={() => {}} onDeny={() => {}} />);
    expect(screen.getByRole('group', { name: /3 approvals waiting/ })).toBeInTheDocument();
    expect(screen.getByText('1 of 3')).toBeInTheDocument();
    expect(screen.getByRole('group', { name: 'Send email' })).toBeInTheDocument();
    expect(screen.queryByRole('group', { name: 'Create event' })).toBeNull();
    expect(screen.getByRole('button', { name: 'Previous approval' })).toBeDisabled();
    await user.click(screen.getByRole('button', { name: 'Next approval' }));
    expect(screen.getByText('2 of 3')).toBeInTheDocument();
    expect(screen.getByRole('group', { name: 'Create event' })).toBeInTheDocument();
    expect(screen.getByText('Approval 2 of 3: Create event')).toBeInTheDocument();
    // The call's own risk reaches its card.
    await user.click(screen.getByRole('button', { name: 'Next approval' }));
    expect(screen.getByRole('group', { name: 'Delete records' })).toHaveAttribute(
      'data-risk',
      'destructive',
    );
    await expectNoA11yViolations();
  });

  it('shows what waits behind, and brings it forward on click with focus kept', async () => {
    const user = userEvent.setup();
    const { rerender } = render(
      <AiToolApprovalQueue
        data-testid="queue"
        parts={calls}
        onApprove={() => {}}
        onDeny={() => {}}
      />,
    );
    expect(
      screen.getByRole('button', { name: 'Show approval 2 of 3: Create event' }),
    ).toHaveTextContent('Create event');
    await user.click(screen.getByRole('button', { name: 'Show approval 3 of 3: Delete records' }));
    expect(screen.getByRole('group', { name: 'Delete records' })).toBeInTheDocument();
    expect(screen.getByTestId('queue')).toHaveFocus();
    expect(screen.queryByRole('button', { name: /^Show approval/ })).toBeNull();
    rerender(
      <AiToolApprovalQueue
        showWaiting={false}
        index={0}
        parts={calls}
        onApprove={() => {}}
        onDeny={() => {}}
      />,
    );
    expect(screen.queryByRole('button', { name: /^Show approval/ })).toBeNull();
  });

  it('a decision brings the next request into view and keeps focus in the queue, not on Approve', async () => {
    const user = userEvent.setup();
    const onApprove = vi.fn();
    function Harness() {
      const [pending, setPending] = useState(calls);
      return (
        <AiToolApprovalQueue
          data-testid="queue"
          parts={pending}
          onApprove={(call, input) => {
            onApprove(call.id, input);
            setPending((list) => list.filter((p) => p.id !== call.id));
          }}
          onDeny={(call) => setPending((list) => list.filter((p) => p.id !== call.id))}
        />
      );
    }
    render(<Harness />);
    await user.click(screen.getByRole('button', { name: 'Approve' }));
    expect(onApprove).toHaveBeenCalledWith('a', undefined);
    expect(screen.getByText('1 of 2')).toBeInTheDocument();
    expect(screen.getByRole('group', { name: 'Create event' })).toBeInTheDocument();
    expect(screen.getByTestId('queue')).toHaveFocus();
    expect(screen.getByText('Approval 1 of 2: Create event')).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Deny' }));
    // One left: the bar goes away.
    expect(screen.queryByText('1 of 1')).toBeNull();
    expect(screen.getByRole('group', { name: 'Delete records' })).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Deny' }));
    expect(screen.queryByTestId('queue')).toBeNull();
  });

  it('renders on the server', () => {
    const html = renderToString(
      <AiToolApprovalQueue parts={calls} onApprove={() => {}} onDeny={() => {}} />,
    );
    expect(html).toContain('mn-ai-tool-approval-queue');
    expect(html).toContain('1 of 3');
  });
});
