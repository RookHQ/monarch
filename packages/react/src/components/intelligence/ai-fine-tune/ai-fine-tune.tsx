'use client';

import {
  forwardRef,
  useEffect,
  useId,
  useRef,
  useState,
  type FormEvent,
  type HTMLAttributes,
  type PointerEvent,
  type ReactNode,
} from 'react';
import { useComposedRef } from '../../../internal/compose-refs.js';
import { cx } from '../../../internal/cx.js';
import { useDirection } from '../../../internal/direction.js';
import { BotGlyph, CheckGlyph, CloseGlyph } from '../../../internal/icons.js';
import { useControllable } from '../../../internal/use-controllable.js';
import { Button, IconButton } from '../../actions/button/index.js';
import {
  NumberInput,
  parseNumber,
  stepValue,
  type NumberInputMessages,
} from '../../forms/number-input/index.js';
import { SegmentedControl } from '../../forms/segmented-control/index.js';
import { Select, SelectContent, SelectItem, SelectTrigger } from '../../forms/select/index.js';
import { Switch } from '../../forms/switch/index.js';
import { Input } from '../../forms/text-field/index.js';

/** A property's value: a number, a choice or colour by its value, on or off, or text. */
export type AiFineTuneValue = number | string | boolean;
/** Every property's value, by field id. */
export type AiFineTuneValues = Readonly<Record<string, AiFineTuneValue>>;

interface FieldBase {
  id: string;
  /** Short name, e.g. "Radius". */
  label: string;
}
/** A number: typed, stepped with the arrow keys, or dragged by its label. */
export interface AiFineTuneNumberField extends FieldBase {
  kind: 'number';
  min?: number | undefined;
  max?: number | undefined;
  /** One arrow key press, or two pixels of drag. Default 1. */
  step?: number | undefined;
  /** Shown after the number, e.g. "px" or "%". */
  unit?: string | undefined;
  formatOptions?: Intl.NumberFormatOptions | undefined;
}
/** One of a few options, as buttons side by side or as a menu. */
export interface AiFineTuneChoiceField extends FieldBase {
  kind: 'choice';
  /** With an `icon`, only the icon is drawn and the label becomes its name. */
  options: readonly { value: string; label: string; icon?: ReactNode }[];
  /** Default: `buttons` for up to four options, else `menu`. */
  display?: 'buttons' | 'menu' | undefined;
}
/** A colour from your design tokens, picked by name. */
export interface AiFineTuneColorField extends FieldBase {
  kind: 'color';
  /** `color` is the CSS value of the swatch, normally the token: `var(--mn-color-accent-solid)`. */
  options: readonly { value: string; label: string; color: string }[];
}
export interface AiFineTuneToggleField extends FieldBase {
  kind: 'toggle';
}
export interface AiFineTuneTextField extends FieldBase {
  kind: 'text';
  placeholder?: string | undefined;
  maxLength?: number | undefined;
}
export type AiFineTuneField =
  | AiFineTuneNumberField
  | AiFineTuneChoiceField
  | AiFineTuneColorField
  | AiFineTuneToggleField
  | AiFineTuneTextField;

/** A group of properties. */
export interface AiFineTuneSection {
  id: string;
  title?: string | undefined;
  fields: readonly AiFineTuneField[];
}

/** Changes the assistant suggests. A new `id` is a new suggestion. */
export interface AiFineTuneProposal {
  id: string;
  /** One sentence on what it did, e.g. "Softer corners and more room." */
  note?: string | undefined;
  /** The new values, by field id. */
  values: AiFineTuneValues;
}

/** What became of a suggested value. `replaced`: the person set their own. */
export type AiFineTuneDecision = 'accepted' | 'reverted' | 'replaced';

/** Every visible and assistive-technology string. English defaults. */
export interface AiFineTuneMessages {
  title: string;
  undo: string;
  reset: string;
  on: string;
  off: string;
  /** An empty text value, in "Was Empty". */
  empty: string;
  /** Read before a suggested field's old value. */
  suggested: string;
  /** The old value under a suggested field, e.g. "Was 28". */
  was: (value: string) => string;
  /** Names of the two buttons beside it. */
  accept: (label: string, value: string) => string;
  revert: (label: string, value: string) => string;
  /** The line above the buttons for all of them. */
  count: (count: number) => string;
  acceptAll: string;
  revertAll: string;
  /** Announced when a suggestion arrives. */
  announce: (count: number, changes: string[]) => string;
  /** One change in that announcement, e.g. "Radius 20 px, was 28 px". */
  change: (label: string, now: string, before: string) => string;
  accepted: (count: number) => string;
  reverted: (count: number) => string;
  undone: string;
  resetDone: string;
  /** Placeholder and name of the request field. */
  ask: string;
  /** Its button. */
  send: string;
  /** The button while the assistant works. */
  working: string;
}

const changes = (n: number) => `${n} suggested ${n === 1 ? 'change' : 'changes'}`;

export const AI_FINE_TUNE_MESSAGES: AiFineTuneMessages = {
  title: 'Adjust',
  undo: 'Undo',
  reset: 'Reset',
  on: 'On',
  off: 'Off',
  empty: 'Empty',
  suggested: 'Suggested. ',
  was: (value) => `Was ${value}`,
  accept: (label, value) => `Accept ${label} ${value}`,
  revert: (label, value) => `Go back to ${label} ${value}`,
  count: (n) => (n === 1 ? '1 change' : `${n} changes`),
  acceptAll: 'Accept all',
  revertAll: 'Go back',
  announce: (count, list) => `${changes(count)}: ${list.join('; ')}`,
  change: (label, now, before) => `${label} ${now}, was ${before}`,
  accepted: (n) => (n === 1 ? 'Change accepted' : `${n} changes accepted`),
  reverted: (n) => (n === 1 ? 'Change taken back' : `${n} changes taken back`),
  undone: 'Undone',
  resetDone: 'Reset',
  ask: 'Ask for a change',
  send: 'Ask',
  working: 'Working',
};

export interface AiFineTuneProps extends Omit<
  HTMLAttributes<HTMLDivElement>,
  'children' | 'title'
> {
  /** What is being adjusted, e.g. "Notice card". Default "Adjust". */
  title?: ReactNode;
  /** The properties, in groups. */
  sections: readonly AiFineTuneSection[];
  /** Controlled values: what the person set or accepted, never a suggestion still in review. */
  values?: AiFineTuneValues | undefined;
  /** Uncontrolled initial values. */
  defaultValues?: AiFineTuneValues | undefined;
  /** Called with all values and the ids that changed, on every step, also while dragging. */
  onValuesChange?: ((values: AiFineTuneValues, changed: string[]) => void) | undefined;
  /**
   * Called with what the controls show now: the values with the suggestions
   * in review on top. Draw the live preview from it. Also called once on mount.
   */
  onPreview?: ((values: AiFineTuneValues) => void) | undefined;
  /** What Reset goes back to. Default: the values at first render. */
  resetValues?: AiFineTuneValues | undefined;
  /** Changes the assistant suggests. They show in place, marked, until the person decides. */
  proposal?: AiFineTuneProposal | undefined;
  /** Called when the person decides on suggested values. */
  onDecide?: ((decision: AiFineTuneDecision, fieldIds: string[]) => void) | undefined;
  /** Asks the assistant for a change in the person's words. Without it there is no request field. */
  onAsk?: ((request: string) => void) | undefined;
  /** The assistant is working on a request. */
  asking?: boolean | undefined;
  /** BCP 47 locale for numbers. Pass it when rendering on the server. */
  locale?: string | undefined;
  /** Replaces any of the English strings. */
  messages?: Partial<AiFineTuneMessages> | undefined;
  /** The number fields' own strings, such as "Enter a number." */
  numberMessages?: Partial<NumberInputMessages> | undefined;
}

/** Pixels of drag per step, and before a press on a label counts as a drag. */
const DRAG_STEP = 2;
const DRAG_START = 3;

const within = (n: number, field: AiFineTuneNumberField) =>
  Math.min(field.max ?? Infinity, Math.max(field.min ?? -Infinity, n));

/** A number in one compact box: label, value and unit. Dragging the label changes the value. */
function NumberControl({
  id,
  field,
  value,
  describedBy,
  locale,
  messages,
  onChange,
  onSettle,
}: {
  id: string;
  describedBy: string | undefined;
  field: AiFineTuneNumberField;
  value: number;
  locale: string | undefined;
  messages: Partial<NumberInputMessages> | undefined;
  onChange: (value: number) => void;
  /** The drag or the visit to the field is over. */
  onSettle: () => void;
}) {
  const readDir = useDirection();
  const drag = useRef<{ id: number; x: number; from: number; steps: number; moved: boolean }>(null);
  const step = field.step ?? 1;

  const move = (e: PointerEvent<HTMLLabelElement>) => {
    const d = drag.current;
    if (!d || d.id !== e.pointerId) return;
    const dx = (e.clientX - d.x) * (readDir(e.currentTarget) === 'rtl' ? -1 : 1);
    if (!d.moved && Math.abs(dx) < DRAG_START) return;
    d.moved = true;
    const steps = Math.trunc(dx / DRAG_STEP) * (e.shiftKey ? 10 : 1);
    if (steps === d.steps) return;
    d.steps = steps;
    // From where the drag began, so going back returns to exactly the same number.
    onChange(steps === 0 ? d.from : within(stepValue(d.from, step, steps, field.min ?? 0), field));
  };
  const end = () => {
    if (drag.current?.moved) onSettle();
  };

  return (
    <div className="mn-ai-fine-tune__number">
      {/* eslint-disable-next-line jsx-a11y/click-events-have-key-events, jsx-a11y/no-noninteractive-element-interactions -- dragging is an extra: the field itself takes typing and the arrow keys. */}
      <label
        htmlFor={id}
        className="mn-ai-fine-tune__drag"
        onPointerDown={(e) => {
          if (e.button !== 0) return;
          drag.current = { id: e.pointerId, x: e.clientX, from: value, steps: 0, moved: false };
          e.currentTarget.setPointerCapture?.(e.pointerId);
        }}
        onPointerMove={move}
        onPointerUp={end}
        onPointerCancel={() => {
          end();
          drag.current = null;
        }}
        onClick={(e) => {
          // A press goes to the field; a drag has already done its work.
          if (drag.current?.moved) e.preventDefault();
          drag.current = null;
        }}
      >
        <span dir="auto">{field.label}</span>
      </label>
      <NumberInput
        id={id}
        size="sm"
        steppers={false}
        value={value}
        min={field.min}
        max={field.max}
        step={step}
        locale={locale}
        formatOptions={field.formatOptions}
        // An emptied field goes back to its value: a property always has one.
        parse={(text) =>
          text.trim() === ''
            ? value
            : parseNumber(text, locale, { percent: field.formatOptions?.style === 'percent' })
        }
        messages={messages}
        aria-describedby={describedBy}
        aria-label={field.unit ? `${field.label} (${field.unit})` : field.label}
        onValueChange={(next) => {
          if (next !== null) onChange(next);
        }}
        onBlur={onSettle}
      />
      {field.unit ? (
        <span className="mn-ai-fine-tune__unit" aria-hidden>
          {field.unit}
        </span>
      ) : null}
    </div>
  );
}

interface Snapshot {
  values: AiFineTuneValues;
  /** The ids decided on, of the suggestion `proposal`. */
  decided: { proposal: string | undefined; ids: ReadonlySet<string> };
}
const NONE: ReadonlySet<string> = new Set();

/**
 * A compact inspector. The person adjusts properties directly (type, step
 * with the arrow keys, drag a label, pick) or asks the assistant to. What the
 * assistant suggests shows in place, each field marked with its old value and
 * a way to accept it or go back; nothing counts as set until the person
 * decides. Every step can be undone.
 */
export const AiFineTune = forwardRef<HTMLDivElement, AiFineTuneProps>(function AiFineTune(
  {
    title,
    sections,
    values: valuesProp,
    defaultValues,
    onValuesChange,
    onPreview,
    resetValues,
    proposal,
    onDecide,
    onAsk,
    asking = false,
    locale,
    messages: messagesProp,
    numberMessages,
    className,
    ...rest
  },
  ref,
) {
  const m = { ...AI_FINE_TUNE_MESSAGES, ...messagesProp };
  const id = useId();
  const titleId = `${id}-title`;
  const rootRef = useRef<HTMLDivElement | null>(null);
  const setRoot = useComposedRef(rootRef, ref);
  const undoRef = useRef<HTMLButtonElement | null>(null);

  const [values, setValues] = useControllable<AiFineTuneValues>(valuesProp, defaultValues ?? {});
  const [first] = useState(values);
  const base = resetValues ?? first;

  const fields = sections.flatMap((s) => s.fields);
  const [decidedState, setDecided] = useState<Snapshot['decided']>({
    proposal: undefined,
    ids: NONE,
  });
  // Decisions belong to one suggestion: a new one starts undecided.
  const decided = decidedState.proposal === proposal?.id ? decidedState.ids : NONE;
  const inReview = proposal
    ? fields.filter((f) => {
        const next = proposal.values[f.id];
        return next !== undefined && next !== values[f.id] && !decided.has(f.id);
      })
    : [];
  const reviewed = new Set(inReview.map((f) => f.id));
  const shown = (fieldId: string) =>
    reviewed.has(fieldId) ? proposal?.values[fieldId] : values[fieldId];

  const valueText = (field: AiFineTuneField, value: AiFineTuneValue | undefined): string => {
    switch (field.kind) {
      case 'number': {
        const n = new Intl.NumberFormat(locale, {
          maximumFractionDigits: 3,
          ...field.formatOptions,
        }).format(Number(value ?? 0));
        return field.unit ? `${n}${field.unit === '%' ? '' : '\u00a0'}${field.unit}` : n;
      }
      case 'choice':
      case 'color':
        return field.options.find((o) => o.value === value)?.label ?? String(value ?? m.empty);
      case 'toggle':
        return value ? m.on : m.off;
      case 'text':
        return String(value ?? '') || m.empty;
    }
  };

  /* -- Undo -------------------------------------------------------------- */
  const [past, setPast] = useState<readonly Snapshot[]>([]);
  /** The field being dragged, stepped or typed in: all of it is one step back. */
  const gesture = useRef<string | null>(null);
  const remember = (during: string | null) => {
    if (during !== null && gesture.current === during) return;
    gesture.current = during;
    setPast((all) => [...all.slice(-99), { values, decided: decidedState }]);
  };
  const settle = () => {
    gesture.current = null;
  };
  const apply = (next: AiFineTuneValues, changed: string[]) => {
    setValues(next);
    onValuesChange?.(next, changed);
  };
  const decide = (ids: readonly string[]) =>
    setDecided({ proposal: proposal?.id, ids: new Set([...decided, ...ids]) });

  const [announcement, setAnnouncement] = useState('');

  const set = (field: AiFineTuneField, value: AiFineTuneValue) => {
    if (value === shown(field.id)) return;
    remember(field.kind === 'number' || field.kind === 'text' ? field.id : null);
    if (reviewed.has(field.id)) {
      decide([field.id]);
      onDecide?.('replaced', [field.id]);
    }
    if (value !== values[field.id]) apply({ ...values, [field.id]: value }, [field.id]);
  };

  // The buttons beside a suggestion go away with it: focus moves to the next one, else to the card.
  const focusFrom = useRef<number | null>(null);
  useEffect(() => {
    const from = focusFrom.current;
    if (from === null) return;
    focusFrom.current = null;
    const active = document.activeElement;
    if (active && active !== document.body) return;
    const left = rootRef.current?.querySelectorAll<HTMLElement>('[data-accept]') ?? [];
    (left[Math.min(from, left.length - 1)] ?? rootRef.current)?.focus();
  });
  const resolve = (decision: 'accepted' | 'reverted', which: readonly AiFineTuneField[]) => {
    if (!proposal || !which.length) return;
    const ids = which.map((f) => f.id);
    remember(null);
    focusFrom.current = which.length === 1 ? inReview.findIndex((f) => f.id === ids[0]) : 0;
    decide(ids);
    if (decision === 'accepted') {
      const next: Record<string, AiFineTuneValue> = { ...values };
      for (const fieldId of ids) {
        const value = proposal.values[fieldId];
        if (value !== undefined) next[fieldId] = value;
      }
      apply(next, ids);
    }
    onDecide?.(decision, ids);
    setAnnouncement(m[decision](ids.length));
  };

  const undo = () => {
    const last = past[past.length - 1];
    if (!last) return;
    settle();
    setPast(past.slice(0, -1));
    setDecided(last.decided);
    const changed = fields.map((f) => f.id).filter((f) => last.values[f] !== values[f]);
    if (changed.length) apply(last.values, changed);
    setAnnouncement(m.undone);
    // The button turns off at the first step: do not leave focus on it.
    if (past.length === 1) rootRef.current?.focus();
  };
  const dirty = fields.filter((f) => base[f.id] !== values[f.id]).map((f) => f.id);
  const reset = () => {
    remember(null);
    apply({ ...values, ...Object.fromEntries(dirty.map((f) => [f, base[f] ?? ''])) }, dirty);
    setAnnouncement(m.resetDone);
    // Reset turns itself off and Undo on, one render later.
    setTimeout(() => undoRef.current?.focus(), 0);
  };

  /* -- Live preview and arriving suggestions ----------------------------- */
  const effective: Record<string, AiFineTuneValue> = { ...values };
  for (const f of inReview) effective[f.id] = proposal?.values[f.id] as AiFineTuneValue;
  const previewKey = JSON.stringify(effective);
  useEffect(() => {
    onPreview?.(effective);
    // eslint-disable-next-line react-hooks/exhaustive-deps -- when what is shown changes.
  }, [previewKey]);

  useEffect(() => {
    settle();
    if (inReview.length)
      setAnnouncement(
        m.announce(
          inReview.length,
          inReview.map((f) =>
            m.change(f.label, valueText(f, shown(f.id)), valueText(f, values[f.id])),
          ),
        ),
      );
    // eslint-disable-next-line react-hooks/exhaustive-deps -- once per suggestion.
  }, [proposal?.id]);

  const [request, setRequest] = useState('');
  const ask = (e: FormEvent) => {
    e.preventDefault();
    const text = request.trim();
    if (!text || asking) return;
    setRequest('');
    onAsk?.(text);
  };

  const control = (field: AiFineTuneField, inputId: string, labelId: string) => {
    const value = shown(field.id);
    const describedBy = reviewed.has(field.id) ? `${inputId}-was` : undefined;
    switch (field.kind) {
      case 'number':
        return (
          <NumberControl
            id={inputId}
            field={field}
            describedBy={describedBy}
            value={Number(value ?? field.min ?? 0)}
            locale={locale}
            messages={numberMessages}
            onChange={(next) => set(field, next)}
            onSettle={settle}
          />
        );
      case 'choice':
        if ((field.display ?? (field.options.length <= 4 ? 'buttons' : 'menu')) === 'buttons')
          return (
            <SegmentedControl
              block
              size="sm"
              aria-labelledby={labelId}
              aria-describedby={describedBy}
              value={String(value ?? '')}
              options={field.options.map((o) => ({
                value: o.value,
                label: o.label,
                ...(o.icon ? { icon: o.icon, hideLabel: true } : {}),
              }))}
              onValueChange={(next) => set(field, next)}
            />
          );
        return (
          <Select value={String(value ?? '')} onValueChange={(next) => set(field, next)}>
            <SelectTrigger
              size="sm"
              id={inputId}
              aria-labelledby={labelId}
              aria-describedby={describedBy}
            />
            <SelectContent>
              {field.options.map((o) => (
                <SelectItem key={o.value} value={o.value}>
                  {o.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        );
      case 'color':
        return (
          <Select value={String(value ?? '')} onValueChange={(next) => set(field, next)}>
            <SelectTrigger
              size="sm"
              id={inputId}
              aria-labelledby={labelId}
              aria-describedby={describedBy}
            />
            <SelectContent>
              {field.options.map((o) => (
                <SelectItem key={o.value} value={o.value}>
                  <span className="mn-ai-fine-tune__color">
                    <span
                      className="mn-ai-fine-tune__swatch"
                      style={{ backgroundColor: o.color }}
                      aria-hidden
                    />
                    {o.label}
                  </span>
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        );
      case 'toggle':
        return (
          <Switch
            size="sm"
            id={inputId}
            aria-labelledby={labelId}
            aria-describedby={describedBy}
            checked={Boolean(value)}
            onCheckedChange={(next) => set(field, next)}
          />
        );
      case 'text':
        return (
          <Input
            size="sm"
            id={inputId}
            dir="auto"
            aria-describedby={describedBy}
            value={String(value ?? '')}
            placeholder={field.placeholder}
            maxLength={field.maxLength}
            onChange={(e) => set(field, e.currentTarget.value)}
            onBlur={settle}
          />
        );
    }
  };

  return (
    <div
      role="group"
      aria-labelledby={titleId}
      tabIndex={-1}
      {...rest}
      ref={setRoot}
      className={cx('mn-ai-fine-tune', className)}
      data-reviewing={inReview.length > 0 || undefined}
    >
      <div className="mn-ai-fine-tune__header">
        <p id={titleId} className="mn-ai-fine-tune__title" dir="auto">
          {title ?? m.title}
        </p>
        <div className="mn-ai-fine-tune__history">
          <Button
            ref={undoRef}
            size="xs"
            variant="ghost"
            disabled={past.length === 0}
            onClick={undo}
          >
            {m.undo}
          </Button>
          <Button size="xs" variant="ghost" disabled={dirty.length === 0} onClick={reset}>
            {m.reset}
          </Button>
        </div>
      </div>

      {sections.map((section, s) => {
        const sectionId = `${id}-section-${s}`;
        return (
          <div
            key={section.id}
            className="mn-ai-fine-tune__section"
            {...(section.title ? { role: 'group', 'aria-labelledby': sectionId } : {})}
          >
            {section.title ? (
              <p id={sectionId} className="mn-ai-fine-tune__section-title" dir="auto">
                {section.title}
              </p>
            ) : null}
            {section.fields.map((field) => {
              const key = `${id}-${field.id}`;
              const suggested = reviewed.has(field.id);
              const now = valueText(field, shown(field.id));
              const before = valueText(field, values[field.id]);
              return (
                <div
                  key={field.id}
                  className="mn-ai-fine-tune__field"
                  data-kind={field.kind}
                  data-suggested={suggested || undefined}
                >
                  {field.kind === 'number' ? (
                    control(field, `${key}-input`, `${key}-label`)
                  ) : (
                    <div className="mn-ai-fine-tune__row">
                      {field.kind === 'text' ? (
                        <label
                          htmlFor={`${key}-input`}
                          className="mn-ai-fine-tune__label"
                          dir="auto"
                        >
                          {field.label}
                        </label>
                      ) : (
                        <span id={`${key}-label`} className="mn-ai-fine-tune__label" dir="auto">
                          {field.label}
                        </span>
                      )}
                      <div className="mn-ai-fine-tune__control">
                        {control(field, `${key}-input`, `${key}-label`)}
                      </div>
                    </div>
                  )}
                  {suggested ? (
                    <div className="mn-ai-fine-tune__suggestion">
                      <span className="mn-ai-fine-tune__bot" aria-hidden>
                        <BotGlyph />
                      </span>
                      <span id={`${key}-input-was`} className="mn-ai-fine-tune__was">
                        <span className="mn-visually-hidden">{m.suggested}</span>
                        {m.was(before)}
                      </span>
                      <IconButton
                        size="xs"
                        label={m.revert(field.label, before)}
                        icon={<CloseGlyph />}
                        onClick={() => resolve('reverted', [field])}
                      />
                      <IconButton
                        size="xs"
                        data-accept=""
                        label={m.accept(field.label, now)}
                        icon={<CheckGlyph />}
                        onClick={() => resolve('accepted', [field])}
                      />
                    </div>
                  ) : null}
                </div>
              );
            })}
          </div>
        );
      })}

      {inReview.length ? (
        <div className="mn-ai-fine-tune__review">
          {proposal?.note ? (
            <p className="mn-ai-fine-tune__note" dir="auto">
              {proposal.note}
            </p>
          ) : null}
          <div className="mn-ai-fine-tune__review-row">
            <p className="mn-ai-fine-tune__count">{m.count(inReview.length)}</p>
            <div className="mn-ai-fine-tune__actions">
              <Button size="sm" variant="ghost" onClick={() => resolve('reverted', inReview)}>
                {m.revertAll}
              </Button>
              <Button size="sm" variant="primary" onClick={() => resolve('accepted', inReview)}>
                {m.acceptAll}
              </Button>
            </div>
          </div>
        </div>
      ) : null}

      {onAsk ? (
        <form className="mn-ai-fine-tune__ask" onSubmit={ask}>
          <Input
            size="sm"
            dir="auto"
            aria-label={m.ask}
            placeholder={m.ask}
            value={request}
            onChange={(e) => setRequest(e.currentTarget.value)}
          />
          <Button size="sm" type="submit" loading={asking}>
            {asking ? m.working : m.send}
          </Button>
        </form>
      ) : null}
      <span role="status" className="mn-visually-hidden">
        {announcement}
      </span>
    </div>
  );
});
