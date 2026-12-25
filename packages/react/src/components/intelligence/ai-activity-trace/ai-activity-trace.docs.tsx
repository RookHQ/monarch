import {
  AiActivityTrace,
  aiActivityFromParts,
  type AiActivityItem,
  type AiPart,
} from '@rookcom/monarch-react/ai';
import type { ComponentDocs } from '../../../internal/component-docs.js';

const DONE: AiActivityItem[] = [
  {
    kind: 'reasoning',
    id: 'r1',
    text: 'The question is about last quarter, so start with the report and the forecast.',
    durationMs: 4000,
  },
  { kind: 'search', id: 's1', query: 'Q3 revenue report', sourceCount: 8, durationMs: 6000 },
  {
    kind: 'step',
    id: 'p1',
    label: 'Read the two newest reports',
    detail: '14 pages',
    durationMs: 18000,
  },
  {
    kind: 'edit',
    id: 'e1',
    path: 'docs/launch/summary.md',
    additions: 12,
    deletions: 3,
    durationMs: 9000,
  },
  {
    kind: 'tool',
    id: 't1',
    name: 'send_summary',
    label: 'Sent the summary to the team',
    durationMs: 5000,
  },
];

const WORKING: AiActivityItem[] = [
  DONE[0] as AiActivityItem,
  { kind: 'search', id: 's1', query: 'Q3 revenue report', state: 'running' },
];

const PARTS: AiPart[] = [
  { type: 'reasoning', text: 'Find the newest report first.', state: 'done', durationMs: 3000 },
  {
    type: 'tool-call',
    id: 'c1',
    name: 'search_documents',
    input: { query: 'newest report' },
    output: { hits: 5 },
    state: 'succeeded',
    startedAt: '2026-03-02T10:00:00.000Z',
    endedAt: '2026-03-02T10:00:04.000Z',
  },
  {
    type: 'tool-call',
    id: 'c2',
    name: 'write_file',
    input: { path: 'notes/summary.md' },
    state: 'failed',
    error: 'No access to that folder.',
    startedAt: '2026-03-02T10:00:04.000Z',
    endedAt: '2026-03-02T10:00:05.000Z',
  },
];

export default {
  id: 'ai-activity-trace',
  title: 'AiActivityTrace',
  summary: 'Everything the assistant did for one answer, in one disclosure.',
  sections: {
    purpose: {
      summary:
        'An answer that took reasoning, searches, steps and file edits can bury its own text under a stack of cards. The trace folds all of it into one line (the current step while it works, then “Worked for 42s”) that opens to a typed list: what it thought, what it searched for and how many sources came back, which files it changed.',
      useWhen: [
        'A reply does several things before it answers and the answer should stay first.',
        'You want one place that shows what happened, in order, across reasoning, tools and edits.',
      ],
      avoidWhen: [
        'One tool call whose input and output matter: use AiToolCall.',
        'A plan the person approves and watches: use AiPlan.',
        'A debugging view with spans, tokens and timings: use AiTraceView.',
        'A call that needs approval: it keeps its own AiToolApproval card.',
      ],
    },
    designPrinciples: {
      items: [
        'One line when closed. The answer is what the person came for; how it was made is one click away.',
        'Plain words: “Searched for “Q3 revenue report””, “Edited summary.md”, never a raw tool id as the line.',
        'Typed lines, so each kind shows what matters for it: a query and a source count, a file and its lines, a step and its result.',
        'Honest about time and failure: the summary gives the total and counts what failed.',
      ],
    },
    apiReference: {
      source: 'typescript',
      notes: [
        'Native `<div>` attributes pass through and the ref is forwarded to the root.',
        'An item is one of five kinds: `reasoning` (`text`, `redacted`), `step` (`label`, `detail`), `search` (`query`, `sourceCount`), `edit` (`path`, `action`, `additions`, `deletions`) and `tool` (`name`, `label`). Every item has an `id`, and optionally `state` (`running`, `done`, `failed`; default `done`) and `durationMs`.',
        '`aiActivityFromParts(parts, { classifyTool, toolLabels })` builds the items from a message’s reasoning, tool calls and plan steps. `classifyTool` returns a `search` or `edit` item for the tools you know; the rest become `tool` lines. A call waiting for approval is left out.',
        'The summary’s time is `durationMs`, else the sum of the items’ durations; without any it reads “Worked”.',
        'AiMessageView uses it with `activityVariant="trace"`.',
      ],
    },
    typedProperties: { source: 'typescript' },
    variants: {
      items: [
        {
          prop: 'items[].kind',
          values: ['reasoning', 'step', 'search', 'edit', 'tool'],
          description: 'The kind of a line: its icon and what it shows. Exposed as `data-kind`.',
        },
      ],
    },
    states: {
      items: [
        {
          name: 'Working',
          attribute: 'data-state="running"',
          description: 'A spinner and the current line (“Searching for “…”…”).',
        },
        {
          name: 'Done',
          attribute: 'data-state="done"',
          description: '“Worked for 42s”, or “Worked” without a duration.',
        },
        {
          name: 'Failed lines',
          attribute: 'data-state="failed"',
          description: 'The summary adds “1 failed”; the line says “Failed”.',
        },
        { name: 'Open', attribute: 'data-open', description: 'The list is shown.' },
      ],
    },
    interaction: {
      items: [
        'Clicking the summary opens or closes the list; `onOpenChange` reports it.',
        'It stays closed while the assistant works unless the person opens it; the summary line follows the current step.',
      ],
    },
    keyboard: {
      items: [{ keys: 'Enter / Space on the summary', action: 'Opens or closes the list.' }],
    },
    accessibility: {
      role: 'Native `<details>`/`<summary>` disclosure',
      name: 'The summary: a hidden “Assistant activity:” prefix and the summary text',
      items: [
        'The outcome is announced politely once, when the work ends (“Worked for 42s, 1 failed”), never line by line. Turn it off with `announce={false}` when the thread announces.',
        'Every line has its state in words: visible for running and failed lines, visually hidden for done ones. Icons are decorative.',
        'Lines added and removed are read as “12 lines added”, “3 lines removed”; the sign, not the colour, carries the meaning.',
        'Queries, steps and reasoning have `dir="auto"`; the chevron mirrors with `:dir(rtl)`.',
        'No motion except the chevron and the spinner, both still under `prefers-reduced-motion`.',
      ],
    },
    responsive: {
      items: [
        'Lines wrap; long queries and file names break. Nothing scrolls sideways at 320px.',
        'The summary is 44px tall on coarse pointers.',
      ],
    },
    theme: {
      items: [
        'Muted text; icons in `--mn-color-ai-tool` (`--mn-color-ai-thinking` for reasoning), failures in `--mn-color-danger-strong`.',
        'Forced colours: CanvasText icons and rule, Highlight focus ring.',
      ],
    },
    examples: {
      items: [
        {
          title: 'Finished',
          stack: true,
          render: () => <AiActivityTrace items={DONE} defaultOpen />,
        },
        { title: 'Working', stack: true, render: () => <AiActivityTrace items={WORKING} /> },
        {
          title: 'From a message’s parts',
          stack: true,
          render: () => (
            <AiActivityTrace
              defaultOpen
              items={aiActivityFromParts(PARTS, {
                classifyTool: (part) =>
                  part.name === 'search_documents'
                    ? {
                        kind: 'search',
                        id: part.id,
                        query: (part.input as { query: string }).query,
                        sourceCount: (part.output as { hits: number }).hits,
                      }
                    : part.name === 'write_file'
                      ? {
                          kind: 'edit',
                          id: part.id,
                          path: (part.input as { path: string }).path,
                          state: part.state === 'failed' ? 'failed' : 'done',
                        }
                      : undefined,
              })}
            />
          ),
        },
      ],
    },
    doDont: {
      do: [
        'Write lines as what happened, in the past tense once done.',
        'Give searches their source count and edits their file, so the trace can be checked.',
        'Keep a call that needs approval out of the trace.',
      ],
      dont: [
        'Do not put the answer itself in the trace.',
        'Do not hide a failure: a failed line stays in the list and in the summary.',
        'Do not use a sparkle icon for the assistant.',
      ],
    },
    related: {
      items: [
        { id: 'ai-message', reason: 'Uses it with `activityVariant="trace"`.' },
        { id: 'ai-reasoning', reason: 'Reasoning alone, with its text streaming.' },
        {
          id: 'ai-tool-call',
          reason: 'One call with its input and output; AiToolCallGroup for a run of calls.',
        },
        { id: 'ai-trace-view', reason: 'The debugging view with spans and timings.' },
      ],
    },
    dependencies: {
      packages: ['react'],
      components: ['spinner', 'ai-reasoning', 'ai-tool-call'],
    },
    testing: {
      unit: [
        'Closed, it is one line: “Worked for 36s” from the summed durations, or `durationMs`, or “Worked”.',
        'Open: a named list with one line per item, each kind with its text (query and source count, file with the path as title and lines in words, step detail, reasoning text, tool label) and its state in words.',
        'Working: the current line in the summary; the outcome is announced once when work ends, with failures counted; `announce={false}` renders no status.',
        '`aiActivityFromParts`: reasoning, tool calls (classified or not), plan steps; a call waiting for approval is left out.',
        'Translated strings, `onOpenChange`, ref and props forwarding.',
      ],
      axe: true,
      ssr: true,
    },
  },
} satisfies ComponentDocs;
