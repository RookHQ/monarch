import { describe, expect, it, vi } from 'vitest';
import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { renderToString } from 'react-dom/server';
import { createRef } from 'react';
import { expectNoA11yViolations } from '../../../../test/a11y.js';
import type { AiQuestionPart } from '../ai-conversation/index.js';
import { AiQuestion } from './index.js';

const single: AiQuestionPart = {
  type: 'question',
  id: 'q1',
  title: 'Before I draft the update',
  state: 'pending',
  questions: [
    {
      id: 'audience',
      prompt: 'Who is the update for?',
      kind: 'single',
      options: [
        { id: 'team', label: 'The whole team' },
        { id: 'leads', label: 'Team leads only', description: 'Five people' },
      ],
    },
  ],
};

const several: AiQuestionPart = {
  type: 'question',
  id: 'q2',
  state: 'pending',
  questions: [
    {
      id: 'when',
      prompt: 'When should it go out?',
      kind: 'single',
      required: true,
      options: [
        { id: 'today', label: 'Today' },
        { id: 'monday', label: 'Monday' },
      ],
    },
    {
      id: 'channels',
      prompt: 'Where should I post it?',
      kind: 'multiple',
      allowOther: true,
      options: [
        { id: 'email', label: 'Email' },
        { id: 'chat', label: 'Team chat' },
      ],
    },
    { id: 'notes', prompt: 'Anything to leave out?', kind: 'text' },
  ],
};

describe('AiQuestion', () => {
  it('single choice: a named radio group with nothing preselected; sends the chosen option', async () => {
    const user = userEvent.setup();
    const onAnswer = vi.fn();
    const ref = createRef<HTMLDivElement>();
    render(
      <AiQuestion ref={ref} data-testid="root" className="x" part={single} onAnswer={onAnswer} />,
    );
    const root = screen.getByTestId('root');
    expect(root).toHaveClass('mn-ai-question', 'x');
    expect(ref.current).toBe(root);
    expect(root).toHaveAttribute('data-state', 'pending');
    expect(root).toHaveAttribute('data-kind', 'single');
    expect(screen.getByRole('group', { name: 'Before I draft the update' })).toBe(root);
    const group = screen.getByRole('radiogroup', { name: 'Who is the update for?' });
    for (const radio of within(group).getAllByRole('radio')) expect(radio).not.toBeChecked();
    expect(screen.getByRole('status')).toHaveTextContent(
      'The assistant has a question: Who is the update for?',
    );
    // One question: no position.
    expect(screen.queryByText('1 of 1')).toBeNull();
    await expectNoA11yViolations();
    await user.click(screen.getByRole('radio', { name: /Team leads only/ }));
    await user.click(screen.getByRole('button', { name: 'Send answer' }));
    expect(onAnswer).toHaveBeenCalledWith([{ questionId: 'audience', optionIds: ['leads'] }]);
    // The record replaces the controls at once, and focus stays on the card.
    expect(root).toHaveAttribute('data-state', 'answered');
    expect(screen.queryByRole('radio')).toBeNull();
    expect(screen.getByText('Team leads only')).toBeInTheDocument();
    expect(screen.getByText('Answered')).toBeInTheDocument();
    expect(root).toHaveFocus();
  });

  it('several questions: position, Next and Back keep answers, focus follows, one answer each', async () => {
    const user = userEvent.setup();
    const onAnswer = vi.fn();
    render(<AiQuestion part={several} onAnswer={onAnswer} />);
    expect(screen.getByText('1 of 3')).toBeInTheDocument();
    // Required: no Skip, and Next asks for an answer.
    expect(screen.queryByRole('button', { name: 'Skip' })).toBeNull();
    await user.click(screen.getByRole('button', { name: 'Next' }));
    expect(screen.getByRole('alert')).toHaveTextContent('Choose an option to continue.');
    expect(screen.getByText('1 of 3')).toBeInTheDocument();
    await user.click(screen.getByRole('radio', { name: 'Monday' }));
    expect(screen.queryByRole('alert')).toBeNull();
    await user.click(screen.getByRole('button', { name: 'Next' }));

    expect(screen.getByText('2 of 3')).toBeInTheDocument();
    const prompt = screen.getByText('Where should I post it?');
    expect(prompt).toHaveFocus();
    expect(prompt).toHaveTextContent('Question 2 of 3: Where should I post it?');
    const boxes = screen.getByRole('group', { name: /Where should I post it\?/ });
    await user.click(within(boxes).getByRole('checkbox', { name: 'Email' }));
    await user.click(within(boxes).getByRole('checkbox', { name: 'Something else' }));
    await user.type(screen.getByRole('textbox', { name: 'Your answer' }), 'The notice board');
    await expectNoA11yViolations();

    // Back and forth: the first answer is still there.
    await user.click(screen.getByRole('button', { name: 'Back' }));
    expect(screen.getByRole('radio', { name: 'Monday' })).toBeChecked();
    await user.click(screen.getByRole('button', { name: 'Next' }));
    expect(screen.getByRole('checkbox', { name: 'Email' })).toBeChecked();
    await user.click(screen.getByRole('button', { name: 'Next' }));

    expect(screen.getByText('3 of 3')).toBeInTheDocument();
    const area = screen.getByRole('textbox', { name: /Anything to leave out\?/ });
    expect(area).toHaveAttribute('dir', 'auto');
    await user.type(area, '  The budget{Enter}numbers  ');
    expect(onAnswer).not.toHaveBeenCalled();
    await user.click(screen.getByRole('button', { name: 'Send answers' }));
    expect(onAnswer).toHaveBeenCalledWith([
      { questionId: 'when', optionIds: ['monday'] },
      { questionId: 'channels', optionIds: ['email'], text: 'The notice board' },
      { questionId: 'notes', text: 'The budget\nnumbers' },
    ]);
  });

  it('skip: a skipped question is marked; skipping everything calls onSkip', async () => {
    const user = userEvent.setup();
    const onAnswer = vi.fn();
    const onSkip = vi.fn();
    const optional: AiQuestionPart = {
      ...several,
      questions: several.questions.map((q) => ({ ...q, required: false })),
    };
    const { rerender } = render(<AiQuestion part={optional} onAnswer={onAnswer} onSkip={onSkip} />);
    await user.click(screen.getByRole('radio', { name: 'Today' }));
    await user.click(screen.getByRole('button', { name: 'Next' }));
    await user.click(screen.getByRole('button', { name: 'Skip' }));
    await user.click(screen.getByRole('button', { name: 'Skip' }));
    expect(onAnswer).toHaveBeenCalledWith([
      { questionId: 'when', optionIds: ['today'] },
      { questionId: 'channels', skipped: true },
      { questionId: 'notes', skipped: true },
    ]);
    expect(onSkip).not.toHaveBeenCalled();

    // A new part starts over; skipping it all is a skip.
    onAnswer.mockClear();
    rerender(<AiQuestion data-testid="root" part={single} onAnswer={onAnswer} onSkip={onSkip} />);
    await user.click(screen.getByRole('button', { name: 'Skip' }));
    expect(onSkip).toHaveBeenCalledTimes(1);
    expect(onAnswer).not.toHaveBeenCalled();
    expect(screen.getByTestId('root')).toHaveAttribute('data-state', 'skipped');
  });

  it('a required text question asks for text', async () => {
    const user = userEvent.setup();
    const onAnswer = vi.fn();
    render(
      <AiQuestion
        part={{
          type: 'question',
          id: 'q3',
          state: 'pending',
          questions: [
            { id: 'name', prompt: 'What should I call it?', kind: 'text', required: true },
          ],
        }}
        onAnswer={onAnswer}
      />,
    );
    await user.click(screen.getByRole('button', { name: 'Send answer' }));
    expect(screen.getByRole('alert')).toHaveTextContent('Write an answer to continue.');
    expect(screen.getByRole('textbox')).toHaveAttribute('aria-invalid', 'true');
    expect(onAnswer).not.toHaveBeenCalled();
  });

  it('answered, cancelled and read-only cards are a record with no controls', () => {
    const { rerender } = render(
      <AiQuestion
        data-testid="root"
        part={{
          ...single,
          state: 'answered',
          answers: [{ questionId: 'audience', optionIds: ['team'] }],
        }}
        onAnswer={() => {}}
      />,
    );
    expect(screen.getByText('The whole team')).toBeInTheDocument();
    expect(screen.queryByRole('button')).toBeNull();
    expect(screen.getByRole('status')).toHaveTextContent('');
    rerender(
      <AiQuestion
        data-testid="root"
        part={{ ...single, state: 'cancelled' }}
        onAnswer={() => {}}
      />,
    );
    expect(screen.getByTestId('root')).toHaveAttribute('data-state', 'cancelled');
    expect(screen.getAllByText('No longer needed').length).toBeGreaterThan(0);
    rerender(<AiQuestion data-testid="root" part={single} readOnly onAnswer={() => {}} />);
    expect(screen.queryByRole('radio')).toBeNull();
    expect(screen.queryByRole('button')).toBeNull();
    expect(screen.getAllByText('Waiting for an answer').length).toBeGreaterThan(0);
  });

  it('takes translated strings and an empty eyebrow', () => {
    render(
      <AiQuestion
        part={several}
        onAnswer={() => {}}
        messages={{ eyebrow: '', next: 'Suivant', position: (i, n) => `${i} sur ${n}` }}
      />,
    );
    expect(screen.queryByText('The assistant asks')).toBeNull();
    expect(screen.getByRole('button', { name: 'Suivant' })).toBeInTheDocument();
    expect(screen.getByText('1 sur 3')).toBeInTheDocument();
    // No title on the part: the default one names the card.
    expect(screen.getByRole('group', { name: 'A question for you' })).toBeInTheDocument();
  });

  it('renders on the server', () => {
    const html = renderToString(<AiQuestion part={single} onAnswer={() => {}} />);
    expect(html).toContain('mn-ai-question');
    expect(html).toContain('Who is the update for?');
    expect(html).toContain('dir="auto"');
  });
});
