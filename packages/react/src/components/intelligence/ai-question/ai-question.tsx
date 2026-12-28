'use client';

import {
  forwardRef,
  useEffect,
  useId,
  useRef,
  useState,
  type HTMLAttributes,
  type ReactNode,
} from 'react';
import { cx } from '../../../internal/cx.js';
import { useComposedRef } from '../../../internal/compose-refs.js';
import { CheckGlyph, DashGlyph, HelpGlyph } from '../../../internal/icons.js';
import { Button } from '../../actions/button/index.js';
import { CheckboxGroup } from '../../forms/checkbox-group/index.js';
import { RadioGroup } from '../../forms/radio-group/index.js';
import { Input, Textarea } from '../../forms/text-field/index.js';
import type { AiQuestionAnswer, AiQuestionItem, AiQuestionPart } from '../ai-conversation/index.js';

/** Every visible and assistive-technology string. English defaults. */
export interface AiQuestionMessages {
  /** Small label above the title. Default "The assistant asks". An empty string shows nothing. */
  eyebrow: string;
  /** Title of the card when the part has none. Default "A question for you". */
  title: string;
  /** The visible position when there are several questions, e.g. "1 of 3". */
  position: (index: number, count: number) => string;
  /** Read to screen readers with the question when the page changes, e.g. "Question 2 of 3". */
  questionOf: (index: number, count: number) => string;
  back: string;
  next: string;
  /** Sends the answers. Default "Send answer" for one question, "Send answers" for several. */
  submit: (count: number) => string;
  /** Skips the question in view. Default "Skip". */
  skip: string;
  /** The choice that opens a field for the person's own answer. Default "Something else". */
  other: string;
  /** Accessible name of that field, and of a text question's field. Default "Your answer". */
  answer: string;
  /** Shown when a required choice question has no choice yet. */
  requiredChoice: string;
  /** Shown when a required text question is empty. */
  requiredText: string;
  /** Shown once answered. Default "Answered". */
  answered: string;
  /** Shown once skipped, and for a skipped question in the summary. Default "Skipped". */
  skipped: string;
  /** Shown when the reply ended before the person answered. Default "No longer needed". */
  cancelled: string;
  /** Shown on a read-only card whose question is still open. Default "Waiting for an answer". */
  waiting: string;
  /** Announced politely when the card appears. */
  announce: (question: string) => string;
}

export const AI_QUESTION_MESSAGES: AiQuestionMessages = {
  eyebrow: 'The assistant asks',
  title: 'A question for you',
  position: (index, count) => `${index} of ${count}`,
  questionOf: (index, count) => `Question ${index} of ${count}`,
  back: 'Back',
  next: 'Next',
  submit: (count) => (count === 1 ? 'Send answer' : 'Send answers'),
  skip: 'Skip',
  other: 'Something else',
  answer: 'Your answer',
  requiredChoice: 'Choose an option to continue.',
  requiredText: 'Write an answer to continue.',
  answered: 'Answered',
  skipped: 'Skipped',
  cancelled: 'No longer needed',
  waiting: 'Waiting for an answer',
  announce: (question) => `The assistant has a question: ${question}`,
};

export interface AiQuestionProps extends Omit<
  HTMLAttributes<HTMLDivElement>,
  'children' | 'title' | 'part'
> {
  /** The question part from the message model. */
  part: AiQuestionPart;
  /**
   * Called with one answer per question when the person sends them; a
   * question they skipped has `skipped: true`. E.g.
   * `(answers) => conversation.answerQuestion(part.id, answers)`.
   */
  onAnswer: (answers: AiQuestionAnswer[]) => void;
  /**
   * Called when the person skipped every question, e.g.
   * `() => conversation.skipQuestion(part.id)`. Without it `onAnswer` gets the
   * skipped answers.
   */
  onSkip?: (() => void) | undefined;
  /**
   * Shows the questions without any way to answer, e.g. in a shared or
   * archived conversation. Default false.
   */
  readOnly?: boolean | undefined;
  /** Replaces the title (`part.title`, else "A question for you"). */
  title?: ReactNode;
  /**
   * Moves focus to the first question when the card appears. Default false:
   * focus is never taken unless you ask.
   */
  focusOnMount?: boolean | undefined;
  /** Replaces any of the English strings. */
  messages?: Partial<AiQuestionMessages> | undefined;
}

/** The value of the "Something else" choice. Not a valid option id from a model: it holds a NUL. */
const OTHER = '\u0000other';

interface Draft {
  optionIds: string[];
  text: string;
  other: boolean;
  skipped: boolean;
}

const EMPTY: Draft = { optionIds: [], text: '', other: false, skipped: false };

function toAnswer(question: AiQuestionItem, draft: Draft): AiQuestionAnswer {
  if (draft.skipped) return { questionId: question.id, skipped: true };
  const text = draft.text.trim();
  if (question.kind === 'text')
    return text ? { questionId: question.id, text } : { questionId: question.id, skipped: true };
  const typed = draft.other && text ? text : '';
  if (draft.optionIds.length === 0 && !typed) return { questionId: question.id, skipped: true };
  return {
    questionId: question.id,
    ...(draft.optionIds.length ? { optionIds: draft.optionIds } : {}),
    ...(typed ? { text: typed } : {}),
  };
}

/** The answer of one question as text, for the read-only summary. */
function answerLine(
  question: AiQuestionItem,
  answer: AiQuestionAnswer | undefined,
  skipped: string,
) {
  if (!answer || answer.skipped) return skipped;
  const chosen = (answer.optionIds ?? []).map(
    (id) => question.options?.find((o) => o.id === id)?.label ?? id,
  );
  if (answer.text) chosen.push(answer.text);
  return chosen.length ? chosen.join(', ') : skipped;
}

/**
 * A question the assistant asks before it goes on: pick one option, pick
 * several, or type an answer. Several questions show one at a time with their
 * position ("1 of 3"), Back and Next. A question that is not required can be
 * skipped. Once answered the card becomes a read-only record of what the
 * person said.
 */
export const AiQuestion = forwardRef<HTMLDivElement, AiQuestionProps>(function AiQuestion(
  {
    part,
    onAnswer,
    onSkip,
    readOnly = false,
    title,
    focusOnMount = false,
    messages: messagesProp,
    className,
    ...rest
  },
  ref,
) {
  const m = { ...AI_QUESTION_MESSAGES, ...messagesProp };
  const id = useId();
  const titleId = `${id}-title`;
  const promptId = `${id}-prompt`;
  const errorId = `${id}-error`;
  const rootRef = useRef<HTMLDivElement | null>(null);
  const setRoot = useComposedRef(rootRef, ref);
  const promptRef = useRef<HTMLParagraphElement | null>(null);

  const questions = part.questions;
  const count = questions.length;
  const [page, setPage] = useState(0);
  const [drafts, setDrafts] = useState<Record<string, Draft>>({});
  const [error, setError] = useState('');
  /** What the person sent, shown until the part itself says so. */
  const [sent, setSent] = useState<{
    state: 'answered' | 'skipped';
    answers: AiQuestionAnswer[];
  }>();
  const index = Math.min(page, Math.max(0, count - 1));
  const question = questions[index];
  const draft = (question && drafts[question.id]) || EMPTY;

  // A new question part starts over.
  useEffect(() => {
    setPage(0);
    setDrafts({});
    setError('');
    setSent(undefined);
  }, [part.id]);

  const open = part.state === 'pending' && !sent;
  const pending = open && !readOnly;
  const state = part.state === 'pending' && sent ? sent.state : part.state;
  const answers = part.answers ?? sent?.answers;

  // Say that a question is waiting, once, after it is on screen.
  const [announcement, setAnnouncement] = useState('');
  useEffect(() => {
    if (part.state === 'pending' && questions[0]) setAnnouncement(m.announce(questions[0].prompt));
    // eslint-disable-next-line react-hooks/exhaustive-deps -- once per question part.
  }, [part.id]);

  // After Back, Next or Skip, focus goes to the question now in view so it is read.
  const moved = useRef(false);
  useEffect(() => {
    if (moved.current) {
      moved.current = false;
      promptRef.current?.focus();
    }
  }, [index]);
  useEffect(() => {
    if (focusOnMount && part.state === 'pending') promptRef.current?.focus();
    // eslint-disable-next-line react-hooks/exhaustive-deps -- only when the card appears.
  }, [part.id]);

  // When the controls go away, keep focus in the card instead of dropping it on the body.
  const refocus = useRef(false);
  useEffect(() => {
    if (!pending && refocus.current) {
      refocus.current = false;
      rootRef.current?.focus();
    }
  }, [pending]);

  const update = (patch: Partial<Draft>) => {
    if (!question) return;
    setError('');
    setDrafts((all) => ({
      ...all,
      [question.id]: { ...(all[question.id] ?? EMPTY), skipped: false, ...patch },
    }));
  };

  const finish = (all: Record<string, Draft>) => {
    const given = questions.map((q) => toAnswer(q, all[q.id] ?? EMPTY));
    const nothing = given.every((a) => a.skipped);
    refocus.current =
      typeof document !== 'undefined' && Boolean(rootRef.current?.contains(document.activeElement));
    setSent({ state: nothing ? 'skipped' : 'answered', answers: given });
    if (nothing && onSkip) onSkip();
    else onAnswer(given);
  };

  const go = (to: number, all: Record<string, Draft>) => {
    setError('');
    if (to >= count) finish(all);
    else {
      moved.current = true;
      setPage(Math.max(0, to));
    }
  };

  const next = () => {
    if (!question) return;
    const answer = toAnswer(question, draft);
    if (question.required && answer.skipped) {
      setError(question.kind === 'text' ? m.requiredText : m.requiredChoice);
      return;
    }
    go(index + 1, drafts);
  };

  const skip = () => {
    if (!question) return;
    const all = { ...drafts, [question.id]: { ...EMPTY, skipped: true } };
    setDrafts(all);
    go(index + 1, all);
  };

  const shownTitle = title ?? part.title ?? m.title;
  const last = index === count - 1;

  let field: ReactNode = null;
  if (pending && question) {
    const describedBy = error ? errorId : undefined;
    if (question.kind === 'text') {
      field = (
        <Textarea
          className="mn-ai-question__text"
          dir="auto"
          rows={3}
          aria-labelledby={promptId}
          aria-describedby={describedBy}
          aria-invalid={error ? true : undefined}
          aria-required={question.required || undefined}
          placeholder={question.placeholder}
          value={draft.text}
          onChange={(e) => update({ text: e.target.value })}
        />
      );
    } else {
      const options = (question.options ?? []).map((o) => ({
        value: o.id,
        label: <bdi>{o.label}</bdi>,
        ...(o.description ? { description: <bdi>{o.description}</bdi> } : {}),
      }));
      if (question.allowOther) options.push({ value: OTHER, label: <bdi>{m.other}</bdi> });
      field = (
        <>
          {question.kind === 'single' ? (
            <RadioGroup
              className="mn-ai-question__options"
              aria-labelledby={promptId}
              aria-describedby={describedBy}
              invalid={Boolean(error)}
              required={question.required}
              options={options}
              value={draft.other ? OTHER : (draft.optionIds[0] ?? '')}
              onValueChange={(value) =>
                update(
                  value === OTHER
                    ? { optionIds: [], other: true }
                    : { optionIds: [value], other: false },
                )
              }
            />
          ) : (
            <CheckboxGroup
              className="mn-ai-question__options"
              aria-labelledby={promptId}
              aria-describedby={describedBy}
              invalid={Boolean(error)}
              options={options}
              value={draft.other ? [...draft.optionIds, OTHER] : draft.optionIds}
              onValueChange={(value) =>
                update({
                  optionIds: value.filter((v) => v !== OTHER),
                  other: value.includes(OTHER),
                })
              }
            />
          )}
          {draft.other ? (
            <Input
              className="mn-ai-question__other"
              dir="auto"
              size="sm"
              aria-label={m.answer}
              placeholder={question.placeholder}
              value={draft.text}
              onChange={(e) => update({ text: e.currentTarget.value })}
            />
          ) : null}
        </>
      );
    }
  }

  return (
    <div
      ref={setRoot}
      role="group"
      aria-labelledby={titleId}
      // Focus lands here when the controls disappear.
      tabIndex={pending ? undefined : -1}
      {...rest}
      className={cx('mn-ai-question', className)}
      data-state={state}
      data-kind={pending ? question?.kind : undefined}
    >
      <div className="mn-ai-question__header" data-eyebrow={m.eyebrow ? '' : undefined}>
        <span className="mn-ai-question__icon" aria-hidden>
          <HelpGlyph />
        </span>
        <div className="mn-ai-question__heading">
          {m.eyebrow ? <p className="mn-ai-question__eyebrow">{m.eyebrow}</p> : null}
          <p id={titleId} className="mn-ai-question__title" dir="auto">
            {shownTitle}
          </p>
        </div>
        {pending && count > 1 ? (
          <span className="mn-ai-question__position">{m.position(index + 1, count)}</span>
        ) : null}
      </div>

      {pending && question ? (
        <>
          <div className="mn-ai-question__body">
            <p
              ref={promptRef}
              id={promptId}
              className="mn-ai-question__prompt"
              dir="auto"
              tabIndex={-1}
            >
              {count > 1 ? (
                <span className="mn-visually-hidden">{m.questionOf(index + 1, count)}: </span>
              ) : null}
              {question.prompt}
            </p>
            {field}
            {error ? (
              <p id={errorId} className="mn-ai-question__error" role="alert">
                {error}
              </p>
            ) : null}
          </div>
          <div className="mn-ai-question__actions">
            <div className="mn-ai-question__secondary">
              {index > 0 ? (
                <Button size="sm" variant="ghost" onClick={() => go(index - 1, drafts)}>
                  {m.back}
                </Button>
              ) : null}
              {question.required ? null : (
                <Button size="sm" variant="ghost" onClick={skip}>
                  {m.skip}
                </Button>
              )}
            </div>
            <Button size="sm" variant="primary" onClick={next}>
              {last ? m.submit(count) : m.next}
            </Button>
          </div>
        </>
      ) : (
        <>
          <dl className="mn-ai-question__summary">
            {questions.map((q) => (
              <div key={q.id} className="mn-ai-question__row">
                <dt className="mn-ai-question__asked" dir="auto">
                  {q.prompt}
                </dt>
                <dd className="mn-ai-question__given" dir="auto">
                  {open
                    ? m.waiting
                    : answerLine(
                        q,
                        answers?.find((a) => a.questionId === q.id),
                        state === 'cancelled' ? m.cancelled : m.skipped,
                      )}
                </dd>
              </div>
            ))}
          </dl>
          <p className="mn-ai-question__outcome" data-outcome={state}>
            <span className="mn-ai-question__outcome-icon" aria-hidden>
              {state === 'answered' ? <CheckGlyph /> : <DashGlyph />}
            </span>
            {open
              ? m.waiting
              : state === 'answered'
                ? m.answered
                : state === 'skipped'
                  ? m.skipped
                  : m.cancelled}
          </p>
        </>
      )}
      <span role="status" className="mn-visually-hidden">
        {open ? announcement : ''}
      </span>
    </div>
  );
});
