'use client';

import {
  Fragment,
  forwardRef,
  useEffect,
  useId,
  useMemo,
  useRef,
  useState,
  type CSSProperties,
  type HTMLAttributes,
  type KeyboardEvent as ReactKeyboardEvent,
  type ReactNode,
} from 'react';
import { cx } from '../../../internal/cx.js';
import { useComposedRef } from '../../../internal/compose-refs.js';
import { useDirection } from '../../../internal/direction.js';
import { useIsomorphicLayoutEffect } from '../../../internal/layout-effect.js';
import { useControllable } from '../../../internal/use-controllable.js';
import { freshId } from '../../../internal/unique-id.js';
import {
  ClockGlyph,
  DashGlyph,
  ErrorGlyph,
  SuccessGlyph,
  WarningGlyph,
} from '../../../internal/icons.js';
import { Button } from '../../actions/button/index.js';
import { Spinner } from '../../feedback/spinner/index.js';
import {
  Popover,
  PopoverAnchor,
  PopoverContent,
  PopoverTrigger,
} from '../../overlays/popover/index.js';
import {
  ConditionEditor,
  createCondition,
  type ConditionField,
} from '../../workflow/condition-editor/index.js';
import {
  AI_AUTOMATION_WORDS,
  aiAutomationModel,
  aiAutomationProblems,
  type AiAutomation,
  type AiAutomationAction,
  type AiAutomationBlock,
  type AiAutomationCatalog,
  type AiAutomationParam,
  type AiAutomationProblem,
  type AiAutomationRun,
  type AiAutomationRunState,
  type AiAutomationStep,
  type AiAutomationTrigger,
  type AiAutomationValue,
  type AiAutomationWords,
  type AiAutomationSlot,
} from '../ai-flow/index.js';
import {
  matching,
  nextRow,
  OptionPicker,
  OptionRows,
  type Option,
} from './ai-automation-sentence.options.js';

/** How a test run went. */
export interface AiAutomationTestResult {
  ok: boolean;
  /** One line about it. Default "The test worked." or "The test did not work." */
  message?: string | undefined;
  /** How each step went, by step id. */
  steps?: AiAutomationRun | undefined;
}

export interface AiAutomationSentenceMessages extends AiAutomationWords {
  /** Title of the card. */
  title: string;
  /** Accessible name of the sentence. */
  sentence: string;
  /** The words of the sentence itself. */
  when: string;
  if: string;
  /** Between one step and the next. */
  next: string;
  otherwise: string;
  /** Before a step that follows a condition whichever way it went. */
  either: string;
  /** Stands in for a missing trigger. */
  something: string;
  /** Stands in for a branch with nothing in it. */
  nothing: string;
  /** A condition that tests nothing yet. */
  anyCase: string;
  /** Accessible name of the field that adds to the sentence. */
  write: string;
  /** Placeholders: an empty sentence, one with only a trigger, and one that could go on. */
  start: string;
  act: string;
  more: string;
  /** Names of the suggestions. */
  triggers: string;
  actions: string;
  condition: string;
  /** Uses the words typed as they are. */
  use: (text: string) => string;
  noMatch: string;
  search: string;
  /** Read after the name of a tag that must still be filled in. */
  missingTag: string;
  /** What is still missing, in the footer. */
  missing: (names: string) => string;
  missingTrigger: string;
  missingAction: string;
  missingCondition: string;
  unknown: string;
  remove: string;
  clear: string;
  done: string;
  choose: string;
  /** Accessible name of the list of steps. */
  summary: string;
  yes: string;
  states: Record<AiAutomationRunState, string>;
  test: string;
  testing: string;
  stop: string;
  passed: string;
  failed: string;
  turnOn: string;
  turnOff: string;
  on: string;
  /** Shown when `onEnabledChange` rejects. */
  notSaved: string;
  /** Announced politely. */
  added: (name: string) => string;
  removed: (name: string) => string;
  undone: string;
  /** Words people type between parts; they are skipped when matching. */
  skip: readonly string[];
}

export const AI_AUTOMATION_SENTENCE_MESSAGES: AiAutomationSentenceMessages = {
  ...AI_AUTOMATION_WORDS,
  title: 'New automation',
  sentence: 'Automation',
  when: 'When',
  if: 'if',
  next: 'then',
  otherwise: 'otherwise',
  either: 'either way,',
  something: 'something happens',
  nothing: 'do nothing',
  anyCase: 'something is true',
  write: 'Add to the sentence',
  start: 'When this happens, do that…',
  act: 'do something…',
  more: 'and then…',
  triggers: 'When',
  actions: 'Do',
  condition: 'Only if…',
  use: (text) => `Use “${text}”`,
  noMatch: 'Nothing matches',
  search: 'Search',
  missingTag: 'missing',
  missing: (names) => `Still to fill in: ${names}`,
  missingTrigger: 'when it starts',
  missingAction: 'what it does',
  missingCondition: 'the condition',
  unknown: 'no longer available',
  remove: 'Remove',
  clear: 'Clear',
  done: 'Done',
  choose: 'Choose…',
  summary: 'What will happen',
  yes: 'Yes',
  states: {
    waiting: 'Waiting',
    running: 'Running',
    done: 'Done',
    failed: 'Failed',
    skipped: 'Skipped',
  },
  test: 'Test',
  testing: 'Testing…',
  stop: 'Stop',
  passed: 'The test worked.',
  failed: 'The test did not work.',
  turnOn: 'Turn on',
  turnOff: 'Turn off',
  on: 'On',
  notSaved: 'That didn’t work. Try again.',
  added: (name) => `Added: ${name}`,
  removed: (name) => `Removed: ${name}`,
  undone: 'Undone',
  skip: ['when', 'then', 'and', 'and then'],
};

export interface AiAutomationSentenceProps extends Omit<
  HTMLAttributes<HTMLDivElement>,
  'onChange' | 'defaultValue' | 'title' | 'children'
> {
  /** The automation (controlled). The same value AiFlow reads and returns. */
  value?: AiAutomation | undefined;
  /** The automation to start with when uncontrolled. Default: an empty one. */
  defaultValue?: AiAutomation | undefined;
  /** Called with the new automation after every edit, and when it is turned on or off. */
  onChange?: ((automation: AiAutomation) => void) | undefined;
  /** The triggers, actions and condition fields the app offers. */
  catalog: AiAutomationCatalog;
  /** Title of the card, e.g. the automation's name. Default "New automation". */
  title?: ReactNode;
  /**
   * Turns the automation on or off. Shows the button. Return a promise to show
   * it working; a rejection leaves the state as it was and says so.
   */
  onEnabledChange?:
    ((enabled: boolean, automation: AiAutomation) => void | Promise<void>) | undefined;
  /** Tries the automation without turning it on. Shows "Test". Stop when `signal` aborts. */
  onTest?:
    | ((automation: AiAutomation, signal: AbortSignal) => Promise<AiAutomationTestResult>)
    | undefined;
  /** Shows the sentence without any way to change it. Default false. */
  readOnly?: boolean | undefined;
  /** Makes the id of a new step. Default: a generated id. */
  createId?: (() => string) | undefined;
  /** Replaces any of the English strings. Records merge per key. */
  messages?:
    | (Partial<Omit<AiAutomationSentenceMessages, 'states' | 'operators'>> & {
        states?: Partial<AiAutomationSentenceMessages['states']>;
        operators?: Partial<AiAutomationSentenceMessages['operators']>;
      })
    | undefined;
}

const {
  allIds,
  allSteps,
  blockFor,
  conditionText,
  ConditionIcon,
  empty: EMPTY_AUTOMATION,
  insertStep,
  isUnset,
  ParamField,
  removeStep,
  replaceStep,
  valueText,
} = aiAutomationModel;

const NO_FIELDS: readonly ConditionField[] = [];
const HISTORY = 30;
const MARK = /^[,;]/;
const escaped = (text: string) => text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

const STATE_ICON: Record<AiAutomationRunState, ReactNode> = {
  waiting: <ClockGlyph />,
  running: <Spinner size="sm" />,
  done: <SuccessGlyph />,
  failed: <ErrorGlyph />,
  skipped: <DashGlyph />,
};

type Plain = AiAutomationTrigger | AiAutomationAction;

/** An editable part of the sentence. */
interface Tag {
  /** The step's id, with the part's id after a colon when it is one part of it. */
  key: string;
  text: string;
  missing: boolean;
  /** Optional and not set: its words say what happens without it. */
  quiet?: boolean;
  step: AiAutomationTrigger | AiAutomationStep | null;
  param?: AiAutomationParam | undefined;
}
type Piece = { word: string } | { tag: Tag };

/** Where the next step goes, when the person said so. */
type Tail = 'otherwise' | 'either' | null;

/** The place typing adds to: the end of the last open branch, else the end of the sentence. */
function endOf(steps: readonly AiAutomationStep[], tail: Tail): AiAutomationSlot {
  const last = steps[steps.length - 1];
  if (last?.kind === 'condition' && tail !== 'either') {
    const branch = tail || last.otherwise.length ? 'otherwise' : 'then';
    const inner = endOf(last[branch], null);
    return inner.parent ? inner : { parent: last.id, branch, index: last[branch].length };
  }
  return { parent: null, branch: 'then', index: steps.length };
}

/**
 * An automation written as one sentence. Type to add a trigger, conditions and
 * actions from suggestions; every part becomes a tag that opens to change it.
 * What is missing is marked in the sentence, the steps are listed once it is
 * complete, and it can be tested before it is turned on.
 */
export const AiAutomationSentence = forwardRef<HTMLDivElement, AiAutomationSentenceProps>(
  function AiAutomationSentence(
    {
      value: valueProp,
      defaultValue = EMPTY_AUTOMATION,
      onChange,
      catalog,
      title,
      onEnabledChange,
      onTest,
      readOnly = false,
      createId,
      messages: messagesProp,
      className,
      onKeyDown,
      ...rest
    },
    ref,
  ) {
    const m: AiAutomationSentenceMessages = {
      ...AI_AUTOMATION_SENTENCE_MESSAGES,
      ...messagesProp,
      states: { ...AI_AUTOMATION_SENTENCE_MESSAGES.states, ...messagesProp?.states },
      operators: { ...AI_AUTOMATION_SENTENCE_MESSAGES.operators, ...messagesProp?.operators },
    };
    const id = useId();
    const titleId = `${id}-title`;
    const listId = `${id}-list`;
    const rootRef = useRef<HTMLDivElement | null>(null);
    const setRoot = useComposedRef(rootRef, ref);
    const inputRef = useRef<HTMLInputElement | null>(null);
    const directionOf = useDirection();
    const counter = useRef(0);
    const [value, setValue] = useControllable<AiAutomation>(valueProp, defaultValue, onChange);
    const fields = catalog.fields ?? NO_FIELDS;

    const [query, setQuery] = useState('');
    const [listOpen, setListOpen] = useState(false);
    const [active, setActive] = useState(-1);
    /** The person typed "otherwise" or "either way": the next action goes there. */
    const [tail, setTail] = useState<Tail>(null);
    const [openTag, setOpenTag] = useState<string | null>(null);
    const [announcement, setAnnouncement] = useState('');
    const [asked, setAsked] = useState(false);
    const [saving, setSaving] = useState(false);
    const [saveFailed, setSaveFailed] = useState(false);
    const [test, setTest] = useState<{ running: true } | AiAutomationTestResult | null>(null);
    const testing = test !== null && 'running' in test;
    const controller = useRef<AbortController | null>(null);
    const history = useRef<AiAutomation[]>([]);
    useEffect(() => () => controller.current?.abort(), []);

    const problems = useMemo(() => aiAutomationProblems(value, catalog), [value, catalog]);
    const complete = problems.length === 0;

    // --- Edits ---
    const latest = useRef(value);
    latest.current = value;
    /** The field being typed in: its letters are undone together. */
    const typing = useRef('');
    const commit = (next: AiAutomation, field = '') => {
      if (!field || field !== typing.current)
        history.current = [...history.current.slice(1 - HISTORY), value];
      typing.current = field;
      // A test says how the automation was, not how it is now.
      controller.current?.abort();
      controller.current = null;
      setTest(null);
      setSaveFailed(false);
      setValue(next);
    };
    const undo = () => {
      const before = history.current.pop();
      if (!before) return false;
      controller.current?.abort();
      setTest(null);
      setTail(null);
      typing.current = '';
      setValue({ ...before, enabled: value.enabled });
      setAnnouncement(m.undone);
      return true;
    };
    const newId = () => createId?.() ?? freshId(`${id}s`, counter, allIds(value));

    const setParam = (step: Plain, param: string, next: AiAutomationValue | undefined) => {
      const params: Record<string, AiAutomationValue> = {};
      for (const [k, v] of Object.entries({ ...step.params, [param]: next }))
        if (v !== undefined) params[k] = v;
      const field = `${step.id}:${param}`;
      if ('kind' in step) commit(replaceStep(value, { ...step, params }), field);
      else commit({ ...value, trigger: { ...step, params } }, field);
    };
    /** Another trigger or action in the same place. Parts with the same id keep their value. */
    const swap = (step: Plain | null, block: AiAutomationBlock) => {
      const known = new Set(block.params?.map((p) => p.id));
      const params = Object.fromEntries(
        Object.entries(step?.params ?? {}).filter(([k]) => known.has(k)),
      );
      if (step && 'kind' in step) commit(replaceStep(value, { ...step, type: block.type, params }));
      else commit({ ...value, trigger: { id: step?.id ?? newId(), type: block.type, params } });
    };

    // --- The sentence, piece by piece ---
    const pieces: Piece[] = [];
    const phraseOf = (block: AiAutomationBlock | undefined) =>
      block?.phrase ?? block?.label ?? m.unknown;
    const addPlain = (step: Plain) => {
      const block = blockFor(catalog, step);
      pieces.push({ tag: { key: step.id, text: phraseOf(block), missing: !block, step } });
      for (const param of block?.params ?? []) {
        const unset = isUnset(step.params?.[param.id]);
        const required = param.required !== false;
        if (param.before) pieces.push({ word: param.before });
        pieces.push({
          tag: {
            key: `${step.id}:${param.id}`,
            text: unset ? param.placeholder : valueText(param, step.params?.[param.id]),
            missing: unset && required,
            quiet: unset && !required,
            step,
            param,
          },
        });
      }
    };
    const addSteps = (steps: readonly AiAutomationStep[], atEnd: boolean) =>
      steps.forEach((step, i) => {
        const after = steps[i - 1];
        if (after)
          pieces.push({ word: after.kind === 'condition' ? `; ${m.either}` : `, ${m.next}` });
        if (step.kind === 'action') {
          addPlain(step);
          return;
        }
        const missing = problems.some((p) => p.kind === 'condition' && p.stepId === step.id);
        const joined = step.conditions
          .map((c) => {
            const t = conditionText(c, fields, m);
            return [t.field, t.operator, t.value].filter(Boolean).join(' ');
          })
          .join(` ${step.match === 'all' ? m.and : m.or} `);
        pieces.push({ word: m.if });
        pieces.push({ tag: { key: step.id, text: joined || m.anyCase, missing, step } });
        const last = atEnd && i === steps.length - 1;
        // The end of the sentence is where typing goes on, so an empty branch there is not filled.
        const openThen = last && !step.otherwise.length && !tail && !readOnly;
        pieces.push({ word: ',' });
        if (step.then.length) addSteps(step.then, openThen);
        else if (!openThen) pieces.push({ word: m.nothing });
        if (step.otherwise.length || (last && tail === 'otherwise')) {
          pieces.push({ word: `; ${m.otherwise}` });
          addSteps(step.otherwise, last);
        }
      });

    const started = Boolean(value.trigger) || value.steps.length > 0;
    if (started) {
      pieces.push({ word: m.when });
      if (value.trigger) addPlain(value.trigger);
      else pieces.push({ tag: { key: 'trigger', text: m.something, missing: true, step: null } });
      if (value.steps.length || !readOnly) pieces.push({ word: ',' });
      addSteps(value.steps, true);
      if (tail === 'either') pieces.push({ word: `; ${m.either}` });
    }

    // --- Suggestions while typing ---
    interface Suggestion extends Option {
      pick: () => void;
    }
    const pattern = m.skip.map(escaped).join('|');
    const words = query
      .replace(new RegExp(`^[\\s,;]*(?:(?:${pattern || '$^'})\\s+)*`, 'i'), '')
      .trim();

    const suggestions = (): Suggestion[] => {
      const blocks = (list: readonly AiAutomationBlock[], group: string, trigger: boolean) =>
        list.map((block): Suggestion => ({
          id: `${trigger ? 't' : 'a'}-${block.type}`,
          label: phraseOf(block),
          keywords: `${block.label} ${block.keywords ?? ''}`,
          group: block.group ?? group,
          icon: block.icon,
          pick: () => {
            if (trigger) swap(null, block);
            else {
              const action: AiAutomationAction = { id: newId(), kind: 'action', type: block.type };
              commit(insertStep(value, endOf(value.steps, tail), action));
              setTail(null);
            }
            setAnnouncement(m.added(phraseOf(block)));
          },
        }));
      if (!value.trigger) return matching(blocks(catalog.triggers, m.triggers, true), words);
      const out: Suggestion[] = [];
      // First what is missing, the most recent step first: "send a message" asks for the channel.
      const gap = [...problems].reverse().find((p) => p.kind === 'param');
      const step = gap
        ? [value.trigger, ...allSteps(value)].find(
            (s): s is Plain => s.id === gap.stepId && !('kind' in s && s.kind === 'condition'),
          )
        : undefined;
      if (gap && step) {
        const param = blockFor(catalog, step)?.params?.find((p) => p.id === gap.paramId);
        const fill = (next: AiAutomationValue, text: string) => () => {
          setParam(step, param?.id ?? '', next);
          setAnnouncement(m.added(text));
        };
        const text = words.replace(
          new RegExp(`^${param?.before ? escaped(param.before) : '$^'}\\s+`, 'i'),
          '',
        );
        if (param?.options)
          out.push(
            ...matching(
              param.options.map((o): Suggestion => ({
                id: `p-${o.value}`,
                label: o.label,
                group: param.label,
                pick: fill(o.value, o.label),
              })),
              text,
            ),
          );
        else if (param && text && (param.type !== 'number' || !Number.isNaN(Number(text))))
          out.push({
            id: 'p-text',
            label: m.use(text),
            group: param.label,
            pick: fill(param.type === 'number' ? Number(text) : text, text),
          });
      }
      out.push(...matching(blocks(catalog.actions, m.actions, false), words));
      const last = value.steps[value.steps.length - 1];
      const extra: Suggestion[] = [];
      if (last?.kind === 'condition') {
        if (last.then.length && !last.otherwise.length && !tail)
          extra.push({
            id: 'otherwise',
            label: `${m.otherwise}…`,
            pick: () => setTail('otherwise'),
          });
        if (last.then.length && !tail)
          extra.push({
            id: 'either',
            label: `${m.either.replace(/[,،、]$/, '')}…`,
            pick: () => setTail('either'),
          });
      } else if (fields.length)
        extra.push({
          id: 'condition',
          label: m.condition,
          keywords: m.if,
          icon: <ConditionIcon />,
          pick: () => {
            const stepId = newId();
            const first = fields.find((f) => !f.disabled);
            commit(
              insertStep(value, endOf(value.steps, null), {
                id: stepId,
                kind: 'condition',
                match: 'all',
                conditions: [createCondition(`${stepId}-1`, first)],
                then: [],
                otherwise: [],
              }),
            );
            openNext.current = stepId;
          },
        });
      out.push(...matching(extra, words));
      return out;
    };
    const listed = readOnly ? [] : suggestions();
    const showList = listOpen && openTag === null && (listed.length > 0 || words !== '');

    const pick = (option: Option) => {
      (option as Suggestion).pick();
      setQuery('');
      setActive(-1);
      inputRef.current?.focus();
    };

    // A new condition opens at once, after its tag is on the page.
    const openNext = useRef<string | null>(null);
    const focusNext = useRef<string | null>(null);
    const tagFor = (key: string) =>
      rootRef.current?.querySelector<HTMLElement>(`[data-tag="${CSS.escape(key)}"]`);
    useIsomorphicLayoutEffect(() => {
      if (openNext.current) {
        setOpenTag(openNext.current);
        setListOpen(false);
        openNext.current = null;
      }
      if (focusNext.current !== null) {
        (tagFor(focusNext.current) ?? inputRef.current)?.focus();
        focusNext.current = null;
      }
    });

    // --- Tags ---
    const tags = pieces.flatMap((p) => ('tag' in p ? [p.tag] : []));
    const canRemove = (tag: Tag) =>
      tag.param ? !isUnset((tag.step as Plain).params?.[tag.param.id]) : tag.step !== null;

    const removeTag = (tag: Tag) => {
      if (!tag.step || !canRemove(tag)) return;
      const at = tags.indexOf(tag);
      setOpenTag(null);
      setAnnouncement(m.removed(tag.text));
      if (tag.param) {
        // The part goes back to its placeholder, and the tag stays.
        focusNext.current = tag.key;
        setParam(tag.step as Plain, tag.param.id, undefined);
        return;
      }
      const next = removeStep(value, tag.step.id);
      const isTrigger = value.trigger?.id === tag.step.id;
      focusNext.current = isTrigger && next.steps.length ? 'trigger' : (tags[at - 1]?.key ?? '');
      setTail(null);
      commit(next);
    };

    const onTagKeyDown = (event: ReactKeyboardEvent<HTMLElement>, tag: Tag) => {
      if (event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return;
      if (event.key === 'Backspace' || event.key === 'Delete') {
        event.preventDefault();
        if (canRemove(tag)) removeTag(tag);
        // An empty part cannot be emptied again: carry on to the one before it.
        else if (event.key === 'Backspace') tagFor(tags[tags.indexOf(tag) - 1]?.key ?? '')?.focus();
        return;
      }
      const rtl = directionOf(event.currentTarget) === 'rtl';
      const by =
        event.key === (rtl ? 'ArrowRight' : 'ArrowLeft')
          ? -1
          : event.key === (rtl ? 'ArrowLeft' : 'ArrowRight')
            ? 1
            : 0;
      const at = tags.indexOf(tag);
      if (by) {
        event.preventDefault();
        const to = tags[at + by];
        if (to) tagFor(to.key)?.focus();
        else if (by > 0) inputRef.current?.focus();
      } else if (event.key === 'Home') {
        event.preventDefault();
        tagFor(tags[0]?.key ?? '')?.focus();
      } else if (event.key === 'End') {
        event.preventDefault();
        inputRef.current?.focus();
      }
    };

    const onInputKeyDown = (event: ReactKeyboardEvent<HTMLInputElement>) => {
      if (event.nativeEvent.isComposing) return;
      const last = tags[tags.length - 1];
      const atStart =
        event.currentTarget.selectionStart === 0 && event.currentTarget.selectionEnd === 0;
      const back = directionOf(event.currentTarget) === 'rtl' ? 'ArrowRight' : 'ArrowLeft';
      const to = nextRow(event, active, listed.length);
      if (to !== null) {
        event.preventDefault();
        setListOpen(true);
        setActive(showList ? to : Math.max(0, active));
      } else if (event.key === 'Enter') {
        // Without words or a chosen row there is nothing to add.
        const option = listed[active] ?? (words ? listed[0] : undefined);
        event.preventDefault();
        if (showList && option) pick(option);
      } else if (event.key === 'Escape' && showList) {
        event.preventDefault();
        event.stopPropagation();
        setListOpen(false);
      } else if (query === '' && event.key === 'Backspace' && tail) {
        event.preventDefault();
        setTail(null);
      } else if (last && atStart && (event.key === back || (event.key === 'Backspace' && !query))) {
        event.preventDefault();
        setListOpen(false);
        tagFor(last.key)?.focus();
      }
    };

    const handleKeyDown = (event: ReactKeyboardEvent<HTMLDivElement>) => {
      onKeyDown?.(event);
      if (event.defaultPrevented || readOnly) return;
      const target = event.target as HTMLElement;
      // A field with words in it has an undo of its own.
      if (target instanceof HTMLInputElement && (target !== inputRef.current || query)) return;
      if (event.key.toLowerCase() !== 'z' || event.shiftKey || !(event.metaKey || event.ctrlKey))
        return;
      if (!undo()) return;
      event.preventDefault();
      inputRef.current?.focus();
    };

    const picker = (tag: Tag): ReactNode => {
      const close = () => setOpenTag(null);
      const { step, param } = tag;
      let body: ReactNode;
      let finish = false;
      if (param && step) {
        const plain = step as Plain;
        if (param.options)
          body = (
            <OptionPicker
              label={param.label}
              search={m.search}
              none={m.noMatch}
              options={param.options.map((o) => ({
                id: o.value,
                label: o.label,
                selected: String(plain.params?.[param.id]) === o.value,
              }))}
              onPick={(o) => {
                setParam(plain, param.id, o.id);
                close();
              }}
            />
          );
        else {
          finish = true;
          body = (
            <form
              className="mn-ai-automation-sentence__form"
              onSubmit={(e) => {
                e.preventDefault();
                e.stopPropagation();
                close();
              }}
            >
              <ParamField
                param={param}
                value={plain.params?.[param.id]}
                choose={m.choose}
                onChange={(next) => setParam(plain, param.id, next)}
              />
            </form>
          );
        }
      } else if (step && 'kind' in step && step.kind === 'condition') {
        finish = true;
        body = (
          <ConditionEditor
            fields={fields}
            value={step.conditions}
            onChange={(conditions) => commit(replaceStep(value, { ...step, conditions }))}
            match={step.match}
            onMatchChange={(match) => commit(replaceStep(value, { ...step, match }))}
            messages={{ operators: m.operators, choose: m.choose, empty: m.anyCase }}
          />
        );
      } else {
        const plain = step as Plain | null;
        const action = plain !== null && 'kind' in plain;
        const list = action ? catalog.actions : catalog.triggers;
        body = (
          <OptionPicker
            label={action ? m.actions : m.triggers}
            search={m.search}
            none={m.noMatch}
            options={list.map((b) => ({
              id: b.type,
              label: phraseOf(b),
              keywords: `${b.label} ${b.keywords ?? ''}`,
              group: b.group,
              icon: b.icon,
              selected: b.type === plain?.type,
            }))}
            onPick={(o) => {
              const block = list.find((b) => b.type === o.id);
              if (block && block.type !== plain?.type) swap(plain, block);
              close();
            }}
          />
        );
      }
      const removable = canRemove(tag);
      return (
        <PopoverContent
          align="start"
          collisionPadding={8}
          aria-label={tag.param?.label ?? tag.text}
          className="mn-ai-automation-sentence__popover"
          data-wide={(step && 'kind' in step && step.kind === 'condition') || undefined}
          onOpenAutoFocus={(e) => {
            const first = (e.currentTarget as HTMLElement).querySelector<HTMLElement>(
              '[data-first]',
            );
            if (!first) return;
            e.preventDefault();
            first.focus();
          }}
          onCloseAutoFocus={(e) => {
            // Focus was already sent somewhere: the tag is gone, or the person went on typing.
            if (!tagFor(tag.key)) e.preventDefault();
          }}
        >
          {body}
          {removable || finish ? (
            <div className="mn-ai-automation-sentence__popover-actions">
              {removable ? (
                <Button size="sm" variant="ghost" onClick={() => removeTag(tag)}>
                  {tag.param ? m.clear : m.remove}
                </Button>
              ) : null}
              {finish ? (
                <Button size="sm" className="mn-ai-automation-sentence__end" onClick={close}>
                  {m.done}
                </Button>
              ) : null}
            </div>
          ) : null}
        </PopoverContent>
      );
    };

    const renderTag = (tag: Tag) => {
      const props = {
        className: 'mn-ai-automation-sentence__tag',
        'data-missing': tag.missing || undefined,
        'data-quiet': tag.quiet || undefined,
      };
      const text = (
        <>
          <bdi>{tag.text}</bdi>
          {tag.missing ? <span className="mn-visually-hidden"> ({m.missingTag})</span> : null}
        </>
      );
      if (readOnly) return <span {...props}>{text}</span>;
      return (
        <Popover
          open={openTag === tag.key}
          onOpenChange={(open) => {
            setListOpen(false);
            setOpenTag(open ? tag.key : null);
          }}
        >
          <PopoverTrigger asChild>
            <button
              type="button"
              {...props}
              data-tag={tag.key}
              onKeyDown={(e) => onTagKeyDown(e, tag)}
            >
              {text}
            </button>
          </PopoverTrigger>
          {picker(tag)}
        </Popover>
      );
    };

    // --- Test, on and off ---
    const nameOf = (p: AiAutomationProblem) => {
      if (p.kind === 'trigger') return m.missingTrigger;
      if (p.kind === 'steps') return m.missingAction;
      if (p.kind === 'condition') return m.missingCondition;
      const tag = tags.find((t) => t.key === (p.paramId ? `${p.stepId}:${p.paramId}` : p.stepId));
      return tag?.param?.label.toLocaleLowerCase() ?? tag?.text ?? m.unknown;
    };
    const missing = complete ? '' : m.missing([...new Set(problems.map(nameOf))].join(', '));
    /** True when it is complete. Otherwise says what is missing and goes there. */
    const ready = () => {
      if (complete) return true;
      setAsked(true);
      setAnnouncement(missing);
      const first = problems[0];
      const key = first?.paramId
        ? `${first.stepId}:${first.paramId}`
        : (first?.stepId ?? 'trigger');
      (tagFor(key) ?? inputRef.current)?.focus();
      setListOpen(false);
      return false;
    };
    const resultText = (r: AiAutomationTestResult) => r.message ?? (r.ok ? m.passed : m.failed);
    const runTest = async () => {
      if (!onTest || !ready()) return;
      controller.current?.abort();
      const mine = new AbortController();
      controller.current = mine;
      setTest({ running: true });
      setAnnouncement(m.testing);
      let result: AiAutomationTestResult;
      try {
        result = await onTest(value, mine.signal);
      } catch {
        result = { ok: false };
      }
      if (mine.signal.aborted) return;
      controller.current = null;
      setTest(result);
      setAnnouncement(resultText(result));
    };
    const toggle = async () => {
      if (!onEnabledChange || saving) return;
      const enabled = !value.enabled;
      if (enabled && !ready()) return;
      const next = { ...value, enabled };
      setSaveFailed(false);
      setSaving(true);
      try {
        await onEnabledChange(enabled, next);
        // It may have been edited while this was saving.
        setValue({ ...latest.current, enabled });
        if (enabled) setAnnouncement(m.on);
      } catch {
        setSaveFailed(true);
      }
      setSaving(false);
    };

    // --- The steps in a list, once there is something to check ---
    const rows: { step: AiAutomationTrigger | AiAutomationStep; branch: string; depth: number }[] =
      [];
    if (complete && value.trigger) {
      rows.push({ step: value.trigger, branch: '', depth: 0 });
      const walk = (steps: readonly AiAutomationStep[], branch: string, depth: number) =>
        steps.forEach((step) => {
          rows.push({ step, branch, depth });
          if (step.kind !== 'condition') return;
          walk(step.then, m.yes, depth + 1);
          walk(step.otherwise, m.otherwise, depth + 1);
        });
      walk(value.steps, '', 0);
    }
    const runs = test && !('running' in test) ? test.steps : undefined;

    let note: ReactNode = null;
    if (saveFailed)
      note = (
        <span className="mn-ai-automation-sentence__note" data-tone="danger" role="alert">
          <ErrorGlyph />
          {m.notSaved}
        </span>
      );
    else if (missing && (asked || value.enabled))
      note = (
        <span className="mn-ai-automation-sentence__note" data-tone="warning">
          <WarningGlyph />
          {missing}
        </span>
      );
    else if (testing)
      note = (
        <span className="mn-ai-automation-sentence__note">
          <Spinner size="sm" />
          {m.testing}
        </span>
      );
    else if (test && !('running' in test))
      note = (
        <span
          className="mn-ai-automation-sentence__note"
          data-tone={test.ok ? 'success' : 'danger'}
        >
          {test.ok ? <SuccessGlyph /> : <ErrorGlyph />}
          {resultText(test)}
        </span>
      );

    const here = endOf(value.steps, tail);
    const placeholder = !started ? m.start : here.index > 0 && tail !== 'either' ? m.more : m.act;
    const typed = Math.max(query.length, placeholder.length) + 2;
    const footer = !readOnly && Boolean(onTest || onEnabledChange);

    return (
      // Undo pressed on any part of the sentence bubbles here.
      // eslint-disable-next-line jsx-a11y/no-noninteractive-element-interactions
      <div
        ref={setRoot}
        role="group"
        aria-labelledby={titleId}
        {...rest}
        className={cx('mn-ai-automation-sentence', className)}
        data-enabled={value.enabled || undefined}
        data-complete={complete || undefined}
        onKeyDown={handleKeyDown}
      >
        <div className="mn-ai-automation-sentence__header">
          <p id={titleId} className="mn-ai-automation-sentence__title" dir="auto">
            {title ?? m.title}
          </p>
          {value.enabled ? (
            <span className="mn-ai-automation-sentence__on">
              <SuccessGlyph />
              {m.on}
            </span>
          ) : null}
        </div>

        {/* A press anywhere on the line goes on writing it, as in any text field. */}
        {/* eslint-disable-next-line jsx-a11y/click-events-have-key-events, jsx-a11y/no-noninteractive-element-interactions */}
        <div
          role="group"
          aria-label={m.sentence}
          className="mn-ai-automation-sentence__line"
          onClick={(e) => {
            if (e.target === e.currentTarget) inputRef.current?.focus();
          }}
        >
          {pieces.map((piece, i) => {
            // A comma stays with the tag before it when the line wraps.
            if ('tag' in piece) {
              const next = pieces[i + 1];
              const mark = next && 'word' in next ? MARK.exec(next.word)?.[0] : undefined;
              return (
                <Fragment key={piece.tag.key}>
                  {' '}
                  <span className="mn-ai-automation-sentence__piece">
                    {renderTag(piece.tag)}
                    {mark}
                  </span>
                </Fragment>
              );
            }
            const before = pieces[i - 1];
            const word = before && 'tag' in before ? piece.word.replace(MARK, '') : piece.word;
            if (!word) return null;
            return <Fragment key={`w${i}`}>{MARK.test(word) ? word : ` ${word.trim()}`}</Fragment>;
          })}
          {readOnly ? null : (
            <>
              {' '}
              <Popover open={showList} onOpenChange={setListOpen}>
                <PopoverAnchor asChild>
                  <input
                    ref={inputRef}
                    dir="auto"
                    role="combobox"
                    aria-label={m.write}
                    aria-expanded={showList}
                    aria-autocomplete="list"
                    aria-controls={showList ? listId : undefined}
                    aria-activedescendant={
                      showList && listed[active] ? `${listId}-${active}` : undefined
                    }
                    autoComplete="off"
                    enterKeyHint="enter"
                    className="mn-ai-automation-sentence__input"
                    style={{ inlineSize: `${typed}ch` }}
                    placeholder={placeholder}
                    value={query}
                    onChange={(e) => {
                      setQuery(e.target.value);
                      setActive(e.target.value.trim() ? 0 : -1);
                      setListOpen(true);
                    }}
                    onClick={() => setListOpen(true)}
                    onBlur={() => setListOpen(false)}
                    onKeyDown={onInputKeyDown}
                  />
                </PopoverAnchor>
                <PopoverContent
                  align="start"
                  collisionPadding={8}
                  // The field keeps focus; the list is its popup.
                  role="presentation"
                  className="mn-ai-automation-sentence__popover"
                  onOpenAutoFocus={(e) => e.preventDefault()}
                  onCloseAutoFocus={(e) => e.preventDefault()}
                  onInteractOutside={(e) => {
                    if (e.target === inputRef.current) e.preventDefault();
                  }}
                >
                  {listed.length ? (
                    <OptionRows
                      id={listId}
                      label={m.write}
                      options={listed}
                      active={active}
                      onActive={setActive}
                      onPick={pick}
                    />
                  ) : (
                    <p id={listId} className="mn-ai-automation-sentence__none">
                      {m.noMatch}
                    </p>
                  )}
                </PopoverContent>
              </Popover>
            </>
          )}
        </div>

        {rows.length > 0 ? (
          <ol className="mn-ai-automation-sentence__steps" aria-label={m.summary}>
            {rows.map(({ step, branch, depth }) => {
              const plain = 'kind' in step && step.kind === 'condition' ? null : (step as Plain);
              const block = plain ? blockFor(catalog, plain) : undefined;
              const set = (block?.params ?? [])
                .map((p) => valueText(p, plain?.params?.[p.id]))
                .filter(Boolean);
              const run = runs?.[step.id];
              const text = plain ? block?.label : tags.find((t) => t.key === step.id)?.text;
              return (
                <li
                  key={step.id}
                  className="mn-ai-automation-sentence__step"
                  style={depth ? ({ '--_depth': Math.min(depth, 3) } as CSSProperties) : undefined}
                >
                  <span className="mn-ai-automation-sentence__what">
                    {branch ? <span>{branch}:</span> : null}
                    {plain ? null : <span>{m.if}</span>}
                    <b dir="auto">{text}</b>
                    {set.length ? <bdi> {set.join(' · ')}</bdi> : null}
                    {run?.detail ? (
                      <span className="mn-ai-automation-sentence__detail" dir="auto">
                        {run.detail}
                      </span>
                    ) : null}
                  </span>
                  {run ? (
                    <span className="mn-ai-automation-sentence__state" data-state={run.state}>
                      {STATE_ICON[run.state]}
                      {m.states[run.state]}
                    </span>
                  ) : null}
                </li>
              );
            })}
          </ol>
        ) : null}

        {footer ? (
          <div className="mn-ai-automation-sentence__footer">
            {note}
            <div className="mn-ai-automation-sentence__actions">
              {testing ? (
                <Button
                  size="sm"
                  variant="ghost"
                  onClick={() => {
                    controller.current?.abort();
                    setTest(null);
                  }}
                >
                  {m.stop}
                </Button>
              ) : onTest ? (
                <Button size="sm" variant="ghost" onClick={() => void runTest()}>
                  {m.test}
                </Button>
              ) : null}
              {onEnabledChange ? (
                <Button
                  size="sm"
                  variant={value.enabled ? 'secondary' : 'primary'}
                  loading={saving}
                  onClick={() => void toggle()}
                >
                  {value.enabled ? m.turnOff : m.turnOn}
                </Button>
              ) : null}
            </div>
          </div>
        ) : null}
        <span role="status" className="mn-visually-hidden">
          {announcement}
        </span>
      </div>
    );
  },
);
