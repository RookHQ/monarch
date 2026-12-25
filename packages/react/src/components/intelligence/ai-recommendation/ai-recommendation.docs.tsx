import { AiRecommendation } from '@rookcom/monarch-react/ai';
import type { ComponentDocs } from '../../../internal/component-docs.js';

const VENUE = {
  option: { id: 'harbour', label: 'Harbour Hall', description: 'Seats 80, step-free, 12 May' },
  alternatives: [
    { id: 'loft', label: 'The Loft', description: 'Seats 45, closer to the station, 12 May' },
    { id: 'garden', label: 'Garden Room', description: 'Seats 100, outdoors, 14 May' },
  ],
};

export default {
  id: 'ai-recommendation',
  title: 'AiRecommendation',
  summary: 'One suggestion with its reason, how sure it is in words, and other options on request.',
  sections: {
    purpose: {
      summary:
        'The assistant looked into something and proposes one way forward. The person sees why, how sure it is and what else is possible, then decides. Nothing happens before that.',
      useWhen: [
        'The assistant has one clear proposal, and the person should be the one to accept it.',
        'There are two or three real alternatives worth offering.',
      ],
      avoidWhen: [
        'The assistant is about to run a tool: use AiToolApproval, which shows exactly what will be sent.',
        'It needs information only the person has: use AiQuestion.',
        'Choosing between people, such as applicants: gather and summarise, and leave the ranking out.',
      ],
    },
    designPrinciples: {
      items: [
        'The person decides. Accept is the only filled button and nothing is applied before it is pressed.',
        'Confidence is said in words, with what it rests on. No percentage pretends to be exact.',
        'Alternatives stay out of sight until asked for, then sit beside the suggestion as equal choices.',
        'Once decided, the card is a quiet record of what was chosen.',
      ],
    },
    apiReference: {
      source: 'typescript',
      notes: [
        'Native `<div>` attributes pass through and the ref is forwarded to the root.',
        '`onAccept(id)` gets the chosen option: `option.id` unless the person picked an alternative.',
        'Leave `confidence` out when the assistant cannot say; do not invent one.',
      ],
    },
    typedProperties: { source: 'typescript' },
    variants: {
      items: [
        {
          prop: 'confidence',
          values: ['high', 'medium', 'low'],
          description: 'Said in words after three rising bars. `confidenceReason` adds the basis.',
        },
      ],
    },
    states: {
      items: [
        {
          name: 'Pending',
          attribute: 'data-decision="pending"',
          description: 'The suggestion with Accept, and Alternatives and Dismiss when offered.',
        },
        {
          name: 'Alternatives open',
          attribute: 'aria-expanded on the button',
          description: 'The suggestion and the other options as radio buttons.',
        },
        {
          name: 'Accepted',
          attribute: 'data-decision="accepted"',
          description: '“Accepted: The Loft”, with no buttons.',
        },
        {
          name: 'Dismissed',
          attribute: 'data-decision="dismissed"',
          description: '“Dismissed”, with no buttons.',
        },
      ],
    },
    interaction: {
      items: [
        'Alternatives opens and closes the list; a choice is kept while it is closed.',
        'Accept takes the selected option; Dismiss turns the suggestion down.',
      ],
    },
    keyboard: {
      items: [
        { keys: 'Tab / Shift+Tab', action: 'Moves through the options and the buttons.' },
        { keys: 'Arrow keys', action: 'Move between the options.' },
        { keys: 'Enter / Space', action: 'Presses the focused button.' },
      ],
      notes: ['After a decision focus stays on the card instead of being lost with the buttons.'],
    },
    accessibility: {
      role: 'group',
      name: 'The title, via aria-labelledby; the reason is its description',
      items: [
        'The bars are decorative; the words carry the confidence.',
        'The options are a named radio group and “Suggested” is part of the option’s name.',
        'The decision is announced politely.',
      ],
    },
    responsive: {
      items: ['Confidence and buttons share a line and wrap under each other when narrow.'],
    },
    theme: {
      items: [
        'Neutral card on `--mn-color-bg-surface`; bars in `--mn-color-text-default` on `--mn-color-bg-emphasis`.',
        'Forced colours: CanvasText borders and bars.',
      ],
    },
    examples: {
      items: [
        {
          title: 'A suggestion with alternatives',
          stack: true,
          render: () => (
            <AiRecommendation
              title="Book Harbour Hall for 12 May?"
              confidence="high"
              confidenceReason="fits all 64 replies"
              {...VENUE}
              onAccept={() => {}}
            >
              <strong>Harbour Hall</strong> seats 80, is step-free and is free all day. It costs{' '}
              <strong>$420</strong>, within your budget.
            </AiRecommendation>
          ),
        },
        {
          title: 'Alternatives open',
          stack: true,
          render: () => (
            <AiRecommendation
              title="Book Harbour Hall for 12 May?"
              confidence="medium"
              {...VENUE}
              defaultOpen
              onAccept={() => {}}
              onDismiss={() => {}}
            />
          ),
        },
        {
          title: 'Accepted',
          stack: true,
          render: () => (
            <AiRecommendation
              title="Book Harbour Hall for 12 May?"
              {...VENUE}
              decision="accepted"
              acceptedOption="loft"
              onAccept={() => {}}
            />
          ),
        },
      ],
    },
    doDont: {
      do: [
        'Name what the confidence rests on, in the person’s own terms.',
        'Offer only alternatives that would really work.',
      ],
      dont: [
        'Do not accept on the person’s behalf after a delay.',
        'Do not write the reason as pressure; say what is known.',
      ],
    },
    related: {
      items: [
        { id: 'ai-tool-approval', reason: 'Approves one exact action before it runs.' },
        { id: 'ai-question', reason: 'Asks for something only the person knows.' },
        { id: 'ai-confidence-meter', reason: 'Confidence of a value in a field or table.' },
      ],
    },
    dependencies: {
      packages: ['react'],
      components: ['button', 'radio-group'],
    },
    testing: {
      unit: [
        'Named and described group; Accept passes the suggested id; ref and props forwarding.',
        'Alternatives by keyboard: open, pick another, Accept passes its id and the record names it.',
        'Dismiss; focus stays on the card; controlled decision; translated strings.',
      ],
      axe: true,
      ssr: true,
    },
  },
} satisfies ComponentDocs;
