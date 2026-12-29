/**
 * An automation as data: one trigger, then steps, some of them conditions with
 * two branches. AiFlow draws it as a flow and AiAutomationSentence writes it as
 * a sentence; both read and return the same value, so an app stores one thing.
 */
import type { ReactNode } from 'react';
import {
  conditionOperatorTakesValue,
  validateCondition,
  type Condition,
  type ConditionField,
  type ConditionMatch,
  type ConditionOperator,
} from '../../workflow/condition-editor/index.js';

/** The value of one part of a step, such as a channel or a message. */
export type AiAutomationValue = string | number;

/** One part of a trigger or action the person fills in. */
export interface AiAutomationParam {
  id: string;
  /** Its name, e.g. "Channel". */
  label: string;
  /** Words that stand in for it in a sentence until it is set, e.g. "a channel". */
  placeholder: string;
  /** Words before it in a sentence, e.g. "to" or "in". */
  before?: string | undefined;
  /** What can be chosen. Without options the person types the value. */
  options?: readonly { value: string; label: string }[] | undefined;
  /** The kind of field when there are no options. Default `text`. */
  type?: 'text' | 'number' | undefined;
  /** Set to false when the step works without it. Default true. */
  required?: boolean | undefined;
}

/** A trigger or an action the app offers. */
export interface AiAutomationBlock {
  /** Stable id stored on the step, e.g. `message.send`. */
  type: string;
  /** Its name on a card or in a menu, e.g. "Send a message". */
  label: string;
  /** How it reads inside a sentence, e.g. "a form is submitted". Default: the label. */
  phrase?: string | undefined;
  /** One line about it, shown when it has nothing to fill in. */
  description?: string | undefined;
  /** Heading it is listed under. */
  group?: string | undefined;
  /** Other words people might type for it. */
  keywords?: string | undefined;
  /** Decorative icon. */
  icon?: ReactNode;
  params?: readonly AiAutomationParam[] | undefined;
}

/** What an automation can be made of. */
export interface AiAutomationCatalog {
  triggers: readonly AiAutomationBlock[];
  actions: readonly AiAutomationBlock[];
  /** What a condition can test. Without fields, conditions are not offered. */
  fields?: readonly ConditionField[] | undefined;
}

/** What starts the automation. */
export interface AiAutomationTrigger {
  id: string;
  /** The `type` of a trigger in the catalog. */
  type: string;
  params?: Readonly<Record<string, AiAutomationValue>> | undefined;
}

/** Something the automation does. */
export interface AiAutomationAction {
  id: string;
  kind: 'action';
  /** The `type` of an action in the catalog. */
  type: string;
  params?: Readonly<Record<string, AiAutomationValue>> | undefined;
}

/** A fork: one list of steps when the conditions hold, another when they do not. */
export interface AiAutomationCondition {
  id: string;
  kind: 'condition';
  /** Whether every condition must hold, or at least one. */
  match: ConditionMatch;
  conditions: readonly Condition[];
  then: readonly AiAutomationStep[];
  otherwise: readonly AiAutomationStep[];
}

export type AiAutomationStep = AiAutomationAction | AiAutomationCondition;

/** An automation. Shared by AiFlow and AiAutomationSentence. */
export interface AiAutomation {
  trigger: AiAutomationTrigger | null;
  /** In order. Steps after a condition run whichever branch was taken. */
  steps: readonly AiAutomationStep[];
  /** Whether it is turned on. */
  enabled?: boolean | undefined;
}

/** Where a step is in a run. */
export type AiAutomationRunState = 'waiting' | 'running' | 'done' | 'failed' | 'skipped';

/** How one step went. */
export interface AiAutomationStepRun {
  state: AiAutomationRunState;
  /** What it did, or why it failed, in plain words. */
  detail?: string | undefined;
  /** How long it took, already formatted, e.g. "1.2 s". */
  duration?: string | undefined;
}

/** A run or a test run, by step id. */
export type AiAutomationRun = Readonly<Record<string, AiAutomationStepRun>>;

/** An automation with nothing in it. */
export const EMPTY_AUTOMATION: AiAutomation = { trigger: null, steps: [] };

/** Something still missing. `paramId` is set when one part of a step is. */
export interface AiAutomationProblem {
  kind: 'trigger' | 'steps' | 'unknown' | 'param' | 'condition';
  /** The step it is about; none for a missing trigger or an automation with no steps. */
  stepId?: string | undefined;
  paramId?: string | undefined;
}

export function blockFor(
  catalog: AiAutomationCatalog,
  step: AiAutomationTrigger | AiAutomationAction,
): AiAutomationBlock | undefined {
  const list = 'kind' in step ? catalog.actions : catalog.triggers;
  return list.find((b) => b.type === step.type);
}

export const isUnset = (value: AiAutomationValue | undefined) =>
  value === undefined || (typeof value === 'string' && !value.trim()) || Number.isNaN(value);

/** The value as people read it: an option's label, else the value itself. */
export function valueText(param: AiAutomationParam, value: AiAutomationValue | undefined): string {
  if (isUnset(value)) return '';
  return param.options?.find((o) => o.value === String(value))?.label ?? String(value);
}

export const missingParams = (
  block: AiAutomationBlock | undefined,
  params: Readonly<Record<string, AiAutomationValue>> | undefined,
) => (block?.params ?? []).filter((p) => p.required !== false && isUnset(params?.[p.id]));

/** Everything that must still be filled in, in reading order. Empty when the automation can run. */
export function aiAutomationProblems(
  automation: AiAutomation,
  catalog: AiAutomationCatalog,
): AiAutomationProblem[] {
  const out: AiAutomationProblem[] = [];
  const block = (step: AiAutomationTrigger | AiAutomationAction) => {
    const found = blockFor(catalog, step);
    if (!found) out.push({ kind: 'unknown', stepId: step.id });
    for (const p of missingParams(found, step.params))
      out.push({ kind: 'param', stepId: step.id, paramId: p.id });
  };
  const walk = (steps: readonly AiAutomationStep[]) => {
    for (const step of steps) {
      if (step.kind === 'action') {
        block(step);
        continue;
      }
      const fields = catalog.fields ?? [];
      if (!step.conditions.length || step.conditions.some((c) => validateCondition(c, fields)))
        out.push({ kind: 'condition', stepId: step.id });
      walk(step.then);
      walk(step.otherwise);
    }
  };
  if (automation.trigger) block(automation.trigger);
  else out.push({ kind: 'trigger' });
  if (!allSteps(automation).some((s) => s.kind === 'action')) out.push({ kind: 'steps' });
  walk(automation.steps);
  return out;
}

/** Words for conditions, shared by the flow and the sentence. */
export interface AiAutomationWords {
  /** Names of the comparisons, e.g. "is at least". */
  operators: Record<ConditionOperator, string>;
  /** Between conditions that must all hold. */
  and: string;
  /** Between conditions of which one must hold. */
  or: string;
  /** Stands in for a value not chosen yet. */
  anything: string;
}

export const AI_AUTOMATION_WORDS: AiAutomationWords = {
  operators: {
    eq: 'is',
    neq: 'is not',
    in: 'is any of',
    nin: 'is none of',
    contains: 'contains',
    not_contains: 'does not contain',
    gt: 'is more than',
    gte: 'is at least',
    lt: 'is less than',
    lte: 'is at most',
    before: 'is before',
    after: 'is after',
    is_true: 'is yes',
    is_false: 'is no',
    is_empty: 'is empty',
    is_not_empty: 'is not empty',
  },
  and: 'and',
  or: 'or',
  anything: '…',
};

/** One condition in words. */
export function conditionText(
  condition: Condition,
  fields: readonly ConditionField[] | undefined,
  words: AiAutomationWords,
): { field: string; operator: string; value: string } {
  const field = fields?.find((f) => f.value === condition.field);
  const name = (v: string) => field?.options?.find((o) => o.value === v)?.label ?? v;
  const { value } = condition;
  const list = Array.isArray(value) ? value : [value ?? ''];
  const shown = list
    .map((v) => name(String(v)))
    .filter(Boolean)
    .join(', ');
  return {
    field: field?.label ?? condition.field,
    operator: words.operators[condition.operator],
    value: conditionOperatorTakesValue(condition.operator) ? shown || words.anything : '',
  };
}

/** Every step of the automation, in reading order. */
export function allSteps(automation: Pick<AiAutomation, 'steps'>): AiAutomationStep[] {
  return automation.steps.flatMap((s) =>
    s.kind === 'condition'
      ? [s, ...allSteps({ steps: s.then }), ...allSteps({ steps: s.otherwise })]
      : [s],
  );
}

export const allIds = (automation: AiAutomation): string[] => [
  ...(automation.trigger ? [automation.trigger.id] : []),
  ...allSteps(automation).flatMap((s) =>
    s.kind === 'condition' ? [s.id, ...s.conditions.map((c) => c.id)] : [s.id],
  ),
];

/** A place a step can go: the main list (no `parent`) or one branch of a condition. */
export interface Slot {
  parent: string | null;
  branch: 'then' | 'otherwise';
  index: number;
}

export const slotKey = (s: Slot) => `${s.parent ?? ''}|${s.branch}|${s.index}`;
export const sameSlot = (a: Slot, b: Slot) => slotKey(a) === slotKey(b);

/** Rebuilds every list of steps, innermost first. */
function mapLists(
  steps: readonly AiAutomationStep[],
  fn: (list: readonly AiAutomationStep[], at: Omit<Slot, 'index'>) => readonly AiAutomationStep[],
  at: Omit<Slot, 'index'> = { parent: null, branch: 'then' },
): readonly AiAutomationStep[] {
  const inner = steps.map((s) => {
    if (s.kind !== 'condition') return s;
    const then = mapLists(s.then, fn, { parent: s.id, branch: 'then' });
    const otherwise = mapLists(s.otherwise, fn, { parent: s.id, branch: 'otherwise' });
    return then === s.then && otherwise === s.otherwise ? s : { ...s, then, otherwise };
  });
  const same = inner.every((s, i) => s === steps[i]);
  return fn(same ? steps : inner, at);
}

export function insertStep(automation: AiAutomation, slot: Slot, step: AiAutomationStep) {
  const steps = mapLists(automation.steps, (list, at) =>
    at.parent === slot.parent && at.branch === slot.branch
      ? [...list.slice(0, slot.index), step, ...list.slice(slot.index)]
      : list,
  );
  return { ...automation, steps };
}

export function removeStep(automation: AiAutomation, id: string): AiAutomation {
  if (automation.trigger?.id === id) return { ...automation, trigger: null };
  const steps = mapLists(automation.steps, (list) =>
    list.some((s) => s.id === id) ? list.filter((s) => s.id !== id) : list,
  );
  return { ...automation, steps };
}

export function replaceStep(automation: AiAutomation, next: AiAutomationStep): AiAutomation {
  const steps = mapLists(automation.steps, (list) =>
    list.some((s) => s.id === next.id) ? list.map((s) => (s.id === next.id ? next : s)) : list,
  );
  return { ...automation, steps };
}

/** Where a step is now. */
export function slotOf(automation: AiAutomation, id: string): Slot | null {
  let found: Slot | null = null;
  mapLists(automation.steps, (list, at) => {
    const index = list.findIndex((s) => s.id === id);
    if (index >= 0) found = { ...at, index };
    return list;
  });
  return found;
}

/**
 * Every place `id` could move to, in reading order, counted without it. A step
 * never goes inside itself.
 */
export function slotsFor(automation: AiAutomation, id: string): Slot[] {
  const out: Slot[] = [];
  const walk = (list: readonly AiAutomationStep[], at: Omit<Slot, 'index'>) => {
    list.forEach((s, index) => {
      out.push({ ...at, index });
      if (s.kind !== 'condition') return;
      walk(s.then, { parent: s.id, branch: 'then' });
      walk(s.otherwise, { parent: s.id, branch: 'otherwise' });
    });
    out.push({ ...at, index: list.length });
  };
  walk(removeStep(automation, id).steps, { parent: null, branch: 'then' });
  return out;
}

/** Moves a step to a slot from `slotsFor` (an index counted without the step). */
export function moveStep(automation: AiAutomation, id: string, to: Slot): AiAutomation {
  const step = allSteps(automation).find((s) => s.id === id);
  return step ? insertStep(removeStep(automation, id), to, step) : automation;
}

const withParams = (
  phrase: string,
  block: AiAutomationBlock | undefined,
  params: Readonly<Record<string, AiAutomationValue>> | undefined,
) =>
  [
    phrase,
    ...(block?.params ?? []).flatMap((p) => {
      const value = valueText(p, params?.[p.id]);
      if (!value && p.required === false) return [];
      return [p.before, value || p.placeholder].filter(Boolean);
    }),
  ].join(' ');

/**
 * The automation as one line of plain English, for a list, a confirmation or a
 * log: "When a form is submitted, send a message to Sales".
 */
export function describeAiAutomation(
  automation: AiAutomation,
  catalog: AiAutomationCatalog,
  words: Partial<AiAutomationWords> = {},
): string {
  const w = { ...AI_AUTOMATION_WORDS, ...words };
  const list = (steps: readonly AiAutomationStep[]): string =>
    steps
      .map((step) => {
        if (step.kind === 'action') {
          const block = blockFor(catalog, step);
          return withParams(block?.phrase ?? block?.label ?? step.type, block, step.params);
        }
        const test = step.conditions
          .map((c) => {
            const t = conditionText(c, catalog.fields, w);
            return [t.field, t.operator, t.value].filter(Boolean).join(' ');
          })
          .join(` ${step.match === 'all' ? w.and : w.or} `);
        const no = step.otherwise.length ? `; otherwise ${list(step.otherwise)}` : '';
        return `if ${test}, ${list(step.then) || 'do nothing'}${no}`;
      })
      .join(', then ');
  const block = automation.trigger ? blockFor(catalog, automation.trigger) : undefined;
  const start = automation.trigger
    ? withParams(
        block?.phrase ?? block?.label ?? automation.trigger.type,
        block,
        automation.trigger.params,
      )
    : 'something happens';
  return `When ${start}, ${list(automation.steps) || 'do nothing'}`;
}
