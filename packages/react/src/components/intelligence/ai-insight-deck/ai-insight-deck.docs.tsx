import { useState } from 'react';
import { AiInsightDeck, type AiInsight } from '@rookcom/monarch-react/ai';
import type { ComponentDocs } from '../../../internal/component-docs.js';

const WEEKS = ['3 Mar', '10 Mar', '17 Mar', '24 Mar', '31 Mar', '7 Apr', '14 Apr', '21 Apr'];
const weekly = (first: number[], second?: number[]) =>
  WEEKS.map((week, i) => ({ week, a: first[i], ...(second ? { b: second[i] } : {}) }));

const INSIGHTS: AiInsight[] = [
  {
    id: 'returning',
    text: [
      'Returning customers now place ',
      { figure: '61%' },
      ' of orders, up from ',
      { figure: '48%' },
      ' seven weeks ago.',
    ],
    figures: [
      {
        label: 'Returning',
        value: '61%',
        series: 'a',
        change: { value: 13, format: 'number', unit: 'pt' },
      },
      {
        label: 'New',
        value: '39%',
        series: 'b',
        change: { value: -13, format: 'number', unit: 'pt', goodDirection: 'neither' },
      },
    ],
    chart: {
      title: 'Share of orders by week',
      data: weekly(
        [0.48, 0.49, 0.52, 0.51, 0.55, 0.57, 0.6, 0.61],
        [0.52, 0.51, 0.48, 0.49, 0.45, 0.43, 0.4, 0.39],
      ),
      xKey: 'week',
      xLabel: 'Week of',
      series: [
        { key: 'a', label: 'Returning' },
        { key: 'b', label: 'New', dashed: true },
      ],
      valueFormat: { style: 'percent' },
      yDomain: [0, 1],
      curve: 'monotone',
    },
    question: 'What brought them back?',
    reason: 'Compared who placed each order since 3 March with everyone who had ordered before.',
    sources: [
      { type: 'source', id: 's1', title: 'Orders, 3 March to 27 April', kind: 'record' },
      { type: 'source', id: 's2', title: 'Customer list', kind: 'record' },
    ],
  },
  {
    id: 'reply',
    text: ['First replies take ', { figure: '2.1 hours' }, ', the fastest since the year began.'],
    figures: [
      {
        label: 'First reply',
        value: '2.1 h',
        change: { value: -1.3, format: 'number', unit: 'h', goodDirection: 'down' },
      },
    ],
    chart: {
      title: 'Hours to first reply by week',
      data: weekly([3.4, 3.6, 3.1, 2.9, 2.8, 2.4, 2.3, 2.1]),
      xKey: 'week',
      xLabel: 'Week of',
      series: [{ key: 'a', label: 'First reply' }],
      formatValue: (hours) => `${hours} h`,
      curve: 'monotone',
    },
    question: 'Which team changed the most?',
    reason: 'Measured from the moment a message arrives to the first answer from a person.',
  },
  {
    id: 'returns',
    text: ['Returns are steady at ', { figure: '3%' }, ' of orders.'],
    figures: [{ label: 'Returned', value: '3%', change: { value: 0 } }],
    chart: {
      title: 'Returned orders by week',
      data: weekly([0.031, 0.029, 0.03, 0.032, 0.03, 0.029, 0.031, 0.03]),
      xKey: 'week',
      xLabel: 'Week of',
      series: [{ key: 'a', label: 'Returned' }],
      valueFormat: { style: 'percent', maximumFractionDigits: 1 },
      curve: 'monotone',
    },
    question: 'What is returned most often?',
  },
];

function Deck() {
  const [insights, setInsights] = useState(INSIGHTS);
  return (
    <AiInsightDeck
      insights={insights}
      onAsk={() => {}}
      onDismiss={(gone) => setInsights((all) => all.filter((i) => i.id !== gone.id))}
    />
  );
}

export default {
  id: 'ai-insight-deck',
  title: 'AiInsightDeck',
  summary: 'Several insights in one card, each with its figures, a chart and a next question.',
  sections: {
    purpose: {
      summary:
        'What the assistant noticed, one thing at a time: a sentence, its key figures, a small chart to look into, and one question to ask next. Several insights share one card, so a page stays quiet however many there are.',
      useWhen: [
        'The assistant has two to about seven findings about the same data.',
        'Each finding rests on a trend the person may want to look into.',
      ],
      avoidWhen: [
        'One finding that needs action now: use AiInsightCallout.',
        'A row of figures with nothing to explain: use InsightStrip.',
        'A long analysis: use AiStructuredAnswer.',
      ],
    },
    designPrinciples: {
      items: [
        'The sentence comes first and stands on its own; figures and chart are the evidence.',
        'Every value can be read as words: over the chart, along it from the keyboard, or as a table.',
        'One question at the end of each insight, never a list.',
        'Pages turn when the person turns them. The deck never moves by itself.',
      ],
    },
    apiReference: {
      source: 'typescript',
      notes: [
        'Native `<section>` attributes pass through and the ref is forwarded to the root.',
        'An insight: `{ id, text, figures?, chart?, question?, reason?, sources? }`. In `text`, pieces written as `{ figure: "61%" }` stand out.',
        '`chart` takes the data and formatting props of LineChart, plus a `title`.',
        'A figure with `series` shows that line’s marker. When every line has a figure, the figures are the legend.',
        '`onDismiss` reports the insight; remove it from `insights`. The deck moves to the next one.',
      ],
    },
    typedProperties: { source: 'typescript' },
    variants: {
      items: [
        {
          prop: 'insights[].chart.variant',
          values: ['line', 'area'],
          description: 'The line alone, or with a soft fill to the baseline.',
        },
      ],
    },
    states: {
      items: [
        { name: 'Ready', attribute: 'data-status="ready"', description: 'One insight in view.' },
        {
          name: 'Loading',
          attribute: 'data-status="loading", aria-busy="true"',
          description: 'Placeholders in the shape of an insight, announced once.',
        },
        {
          name: 'Empty',
          attribute: 'data-status="empty"',
          description: '“No insights right now”, also after the last one is dismissed.',
        },
        {
          name: 'Error',
          attribute: 'data-status="error"',
          description: 'What failed, with Try again when `onRetry` is set.',
        },
      ],
    },
    interaction: {
      items: [
        'Previous and Next turn the page, and after the last comes the first; so does a sideways swipe. A swipe that starts on the chart reads the chart instead.',
        'Moving over the chart replaces its period with the point in words, such as “14 Apr: Returning 60%, New 40%”.',
        'View as table swaps the chart for its numbers.',
        'Why this opens the reason and the sources; a new page starts with it closed.',
      ],
    },
    keyboard: {
      items: [
        {
          keys: 'Left / Right arrow',
          action:
            'Previous or next insight, from any button in the card. Mirrored in right-to-left.',
        },
        {
          keys: 'Left / Right arrow (on the chart)',
          action: 'Moves along the points and reads each one. Home and End jump, Escape leaves.',
        },
        { keys: 'Tab', action: 'Moves through the buttons, the chart and the question.' },
      ],
      notes: ['Focus stays where it is when the page turns.'],
    },
    accessibility: {
      role: 'region',
      name: 'The title, via aria-labelledby',
      items: [
        'Turning the page is announced politely: “Insight 2 of 3”, then the sentence.',
        'The chart has a text summary as its name, reads each point from the keyboard, and always has its data table in the page.',
        'Changes are read with their direction and whether they are good, such as “down 1.3 h, better”.',
        'The second line is dashed as well as a different colour.',
        'After the last insight comes the first, so the button in use never goes dead under focus.',
      ],
    },
    responsive: {
      items: [
        'Everything fits a 320px screen; figures wrap and the question grows taller instead of being cut.',
        'Buttons grow to 44px on coarse pointers.',
        'Swiping never blocks vertical scrolling.',
      ],
    },
    theme: {
      items: [
        'One neutral surface; the chart has no frame of its own. Lines use the chart palette (`--mn-color-data-*`).',
        'Under reduced motion pages change in place.',
        'Forced colours: CanvasText lines, Highlight focus ring.',
      ],
    },
    examples: {
      items: [
        { title: 'Three insights', stack: true, render: () => <Deck /> },
        {
          title: 'Loading',
          stack: true,
          render: () => <AiInsightDeck title="Reply insights" insights={[]} status="loading" />,
        },
        {
          title: 'Nothing to show',
          stack: true,
          render: () => <AiInsightDeck title="Order insights" insights={[]} />,
        },
        {
          title: 'Did not load',
          stack: true,
          render: () => (
            <AiInsightDeck
              title="Return insights"
              insights={[]}
              status="error"
              onRetry={() => {}}
            />
          ),
        },
      ],
    },
    doDont: {
      do: [
        'Write the sentence so it makes sense without the chart.',
        'Give the period and the unit in the chart title.',
        'Say in `reason` what was compared, and link what it came from.',
      ],
      dont: [
        'Do not tell the person what to decide; offer a question to look into.',
        'Do not draw more than two or three lines in a chart this small.',
        'Do not turn the pages on a timer.',
      ],
    },
    related: {
      items: [
        { id: 'ai-insight-callout', reason: 'One insight that may need action.' },
        { id: 'insight-strip', reason: 'Key figures in a row, without explanation.' },
        { id: 'line-chart', reason: 'The chart inside, at full size.' },
        { id: 'ai-source-list', reason: 'The sources shown under the reason.' },
      ],
    },
    dependencies: {
      packages: ['react'],
      components: [
        'button',
        'delta-indicator',
        'line-chart',
        'inline-error-retry',
        'skeleton',
        'ai-source-list',
      ],
    },
    testing: {
      unit: [
        'One insight in view with its figures, chart, table and question; ref and props forwarding.',
        'Buttons and arrow keys turn the page, go round at the ends, mirror in right-to-left and announce the position.',
        'A swipe turns the page; a short, vertical or mouse drag, or one on the chart, does not.',
        'The arrow keys on the chart read each point in words and do not turn the page.',
        'The reason and sources open, and close on a new page.',
        'Dismissing moves on and keeps focus in the card, down to the empty state.',
        'Loading, empty and error with retry.',
      ],
      axe: true,
      ssr: true,
    },
  },
} satisfies ComponentDocs;
