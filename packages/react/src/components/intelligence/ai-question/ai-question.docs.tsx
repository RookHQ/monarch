import { useState } from 'react';
import { AiQuestion, type AiQuestionAnswer, type AiQuestionPart } from '@rookcom/monarch-react/ai';
import type { ComponentDocs } from '../../../internal/component-docs.js';
// The scenario of the primary example, shared with iOS and Android (CROSS-PLATFORM.md section 8).
import fixture from './ai-question.fixture.json';

const ONE: AiQuestionPart = {
  type: 'question',
  id: fixture.data.id,
  title: fixture.data.title,
  state: 'pending',
  questions: [
    {
      id: fixture.data.question.id,
      prompt: fixture.data.question.prompt,
      kind: 'single',
      options: fixture.data.question.options,
    },
  ],
};

const SEVERAL: AiQuestionPart = {
  type: 'question',
  id: 'q2',
  title: 'A few details for the launch plan',
  state: 'pending',
  questions: [
    {
      id: 'when',
      prompt: 'When should it go out?',
      kind: 'single',
      required: true,
      options: [
        { id: 'today', label: 'Today' },
        { id: 'monday', label: 'Monday morning', description: 'Most people read it then.' },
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
    {
      id: 'notes',
      prompt: 'Anything I should leave out?',
      kind: 'text',
      placeholder: 'Optional',
    },
  ],
};

function Demo({ part }: { part: AiQuestionPart }) {
  const [current, setCurrent] = useState(part);
  return (
    <AiQuestion
      part={current}
      onAnswer={(answers: AiQuestionAnswer[]) =>
        setCurrent({ ...current, state: 'answered', answers })
      }
      onSkip={() => setCurrent({ ...current, state: 'skipped' })}
    />
  );
}

export default {
  id: 'ai-question',
  title: 'AiQuestion',
  summary: 'A question the assistant asks the person before it goes on.',
  sections: {
    purpose: {
      summary:
        'When the assistant needs something only the person knows, it asks instead of guessing: pick one option, pick several, or type an answer. Several questions show one at a time. The card renders a `question` part of the message model and gives the answers back as data.',
      useWhen: [
        'A `question` part arrives with `state: "pending"`: the reply has stopped and waits for the person.',
        'The assistant needs a choice between a few clear options, or a short piece of text, before it can continue.',
      ],
      avoidWhen: [
        'Approving something the assistant is about to do: use AiToolApproval or AiPlan.',
        'Offering what to ask next after an answer: use AiFollowUpSuggestions.',
        'A long form: use a form in the product, linked from the answer.',
      ],
    },
    designPrinciples: {
      items: [
        'The person decides. The assistant asks and waits; nothing is chosen for them and no option is selected in advance.',
        'One question in view at a time, with its position, so a phone never shows a wall of fields.',
        'Skipping is allowed unless the question is required, and skipping everything is reported as a skip, not as an empty answer.',
        'Once sent, the card is a record: every question with what was answered.',
      ],
    },
    apiReference: {
      source: 'typescript',
      notes: [
        'Native `<div>` attributes pass through and the ref is forwarded to the root.',
        'Wire it to the conversation: `onAnswer={(answers) => answerQuestion(part.id, answers)}` and `onSkip={() => skipQuestion(part.id)}`. AiMessageView does this with `onAnswerQuestion` and `onSkipQuestion` (set by `useAiMessageWiring`).',
        '`onAnswer` gets one `AiQuestionAnswer` per question, in order: `optionIds` for the chosen options, `text` for a typed answer (a text question, or “Something else”), `skipped: true` for a question left out.',
        'A part: `{ type: "question", id, title?, state, questions: [{ id, prompt, kind: "single" | "multiple" | "text", options?, allowOther?, required?, placeholder? }], answers? }`.',
        'After sending, the card shows the answers at once and keeps them until the part itself changes; a new `part.id` starts over.',
      ],
    },
    typedProperties: { source: 'typescript' },
    variants: {
      items: [
        {
          prop: 'part.questions[].kind',
          values: ['single', 'multiple', 'text'],
          description:
            'Radio buttons, checkboxes or a text area. `allowOther` adds “Something else” with a field for the person’s own answer. The kind in view is exposed as `data-kind`.',
        },
      ],
    },
    states: {
      items: [
        {
          name: 'Pending',
          attribute: 'data-state="pending"',
          description: 'The question in view with its choices or field, Skip and Next or Send.',
        },
        {
          name: 'Missing a required answer',
          attribute: 'aria-invalid on the field, role="alert" on the message',
          description: 'Next on a required question with no answer shows what is needed.',
        },
        {
          name: 'Answered',
          attribute: 'data-state="answered"',
          description: 'Every question with the answer given, and “Answered”.',
        },
        {
          name: 'Skipped',
          attribute: 'data-state="skipped"',
          description: 'The person skipped every question, or wrote something else instead.',
        },
        {
          name: 'Cancelled',
          attribute: 'data-state="cancelled"',
          description: 'The reply was stopped before the person answered: “No longer needed”.',
        },
        {
          name: 'Read-only',
          description:
            '`readOnly`: the questions with “Waiting for an answer” and no controls, for a shared or archived conversation.',
        },
      ],
    },
    interaction: {
      items: [
        'Next moves to the following question and Back to the one before; answers are kept while moving.',
        'Skip leaves the question in view out and moves on. It is not shown on a required question.',
        'The last page sends: `onAnswer` with every answer, or `onSkip` when all were skipped.',
        'Choosing “Something else” opens a field; what is typed there is the answer’s `text`.',
      ],
    },
    keyboard: {
      items: [
        {
          keys: 'Tab / Shift+Tab',
          action: 'Moves through the choices or field, Back, Skip and Next.',
        },
        { keys: 'Arrow keys', action: 'Move between the options of a single-choice question.' },
        { keys: 'Space', action: 'Selects the focused option or toggles the focused checkbox.' },
        { keys: 'Enter (in the text area)', action: 'Adds a new line; it never sends.' },
      ],
      notes: [
        'After Back, Next or Skip focus moves to the question now in view, so it is read out. Focus is not taken when the card appears unless `focusOnMount` is set.',
      ],
    },
    accessibility: {
      role: 'group',
      name: 'The title (`title`, `part.title` or “A question for you”), via aria-labelledby',
      items: [
        'Announced politely once when it appears: “The assistant has a question: Who is the update for?”.',
        'Each question names its radio group, checkbox group or text area; with several questions it is read as “Question 2 of 3: …”.',
        'A missing required answer is announced through `role="alert"` and linked to the field with aria-describedby.',
        'Questions, options and answers have `dir="auto"` (options in `<bdi>`), so a question written in a right-to-left language reads correctly in a left-to-right interface.',
        'After sending, focus stays on the card instead of being lost with the buttons.',
        'The question icon is decorative; state is always text, never colour alone.',
      ],
    },
    responsive: {
      items: [
        'The header and the actions wrap; choices stack. Nothing scrolls sideways at 320px.',
        'Buttons, radios and checkboxes meet the touch target on coarse pointers (from Button, RadioGroup and CheckboxGroup).',
      ],
    },
    theme: {
      items: [
        'Card on `--mn-color-bg-surface` with an AI border (`--mn-color-ai-border`) and a thicker inline-start edge; muted once answered.',
        'Forced colours: CanvasText borders and icons, Highlight focus rings.',
      ],
    },
    examples: {
      items: [
        { title: 'Pick one', stack: true, render: () => <Demo part={ONE} /> },
        {
          title: 'Several questions, one at a time',
          stack: true,
          render: () => <Demo part={SEVERAL} />,
        },
        {
          title: 'Answered',
          stack: true,
          render: () => (
            <AiQuestion
              part={{
                ...ONE,
                state: 'answered',
                answers: [{ questionId: 'audience', optionIds: ['leads'] }],
              }}
              onAnswer={() => {}}
            />
          ),
        },
      ],
    },
    doDont: {
      do: [
        'Ask only what the assistant cannot find out itself, in plain words, with a few clear options.',
        'Mark a question `required` only when the assistant truly cannot continue without it.',
        'Give the answers back to the service as data (`transport.respondToQuestion`), so the same reply continues.',
      ],
      dont: [
        'Do not preselect an option or rank the options for the person: the choice is theirs.',
        'Do not use it to approve an action; use AiToolApproval, which states the risk.',
        'Do not ask more than a few questions at once.',
      ],
    },
    related: {
      items: [
        { id: 'ai-message', reason: 'Renders `question` parts with this card.' },
        { id: 'ai-conversation', reason: '`answerQuestion` and `skipQuestion` send the answers.' },
        { id: 'ai-tool-approval', reason: 'For approving an action, not answering a question.' },
        { id: 'ai-follow-up-suggestions', reason: 'What to ask next, after an answer.' },
      ],
    },
    dependencies: {
      packages: ['react'],
      components: ['button', 'checkbox-group', 'radio-group', 'text-field'],
    },
    testing: {
      unit: [
        'Single choice: a named radio group with nothing preselected; sends `optionIds`; ref and props forwarding; polite announcement.',
        'Multiple choice with “Something else”: sends the checked options and the typed text.',
        'Free text: sends the trimmed text; Enter adds a line.',
        'Several questions: position, Next, Back with answers kept, focus on the question in view, one answer per question on send.',
        'Skip: a skipped question is `skipped: true`; skipping everything calls `onSkip`; a required question has no Skip and asks for an answer.',
        'Answered, skipped, cancelled and read-only cards show the record with no controls; focus stays on the card after sending.',
        'A new `part.id` starts over.',
      ],
      axe: true,
      ssr: true,
    },
  },
} satisfies ComponentDocs;
