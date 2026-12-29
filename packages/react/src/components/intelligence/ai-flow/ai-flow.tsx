'use client';

import {
  Fragment,
  forwardRef,
  useCallback,
  useEffect,
  useId,
  useMemo,
  useRef,
  useState,
  type CSSProperties,
  type HTMLAttributes,
  type KeyboardEvent as ReactKeyboardEvent,
  type PointerEvent as ReactPointerEvent,
  type ReactNode,
} from 'react';
import { cx } from '../../../internal/cx.js';
import { useComposedRef } from '../../../internal/compose-refs.js';
import { elementDirection } from '../../../internal/direction.js';
import { useIsomorphicLayoutEffect } from '../../../internal/layout-effect.js';
import { useControllable } from '../../../internal/use-controllable.js';
import { freshId } from '../../../internal/unique-id.js';
import {
  ClockGlyph,
  DashGlyph,
  ErrorGlyph,
  MoreGlyph,
  PlusGlyph,
  SuccessGlyph,
  WarningGlyph,
} from '../../../internal/icons.js';
import { Button, IconButton } from '../../actions/button/index.js';
import { Skeleton } from '../../feedback/skeleton/index.js';
import { Spinner } from '../../feedback/spinner/index.js';
import { Field, FieldLabel, NativeSelect } from '../../forms/form-field/index.js';
import { Input } from '../../forms/text-field/index.js';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '../../overlays/dropdown-menu/index.js';
import {
  ConditionEditor,
  createCondition,
  type ConditionField,
} from '../../workflow/condition-editor/index.js';
import {
  AI_AUTOMATION_WORDS,
  aiAutomationProblems,
  allIds,
  allSteps,
  blockFor,
  conditionText,
  insertStep,
  missingParams,
  moveStep,
  removeStep,
  replaceStep,
  sameSlot,
  slotKey,
  slotOf,
  slotsFor,
  valueText,
  type AiAutomation,
  type AiAutomationBlock,
  type AiAutomationCatalog,
  type AiAutomationCondition,
  type AiAutomationParam,
  type AiAutomationRun,
  type AiAutomationRunState,
  type AiAutomationStep,
  type AiAutomationTrigger,
  type AiAutomationValue,
  type AiAutomationWords,
  type Slot,
} from './ai-flow.automation.js';
import {
  ActionGlyph,
  BoltGlyph,
  BranchGlyph,
  FitGlyph,
  GripGlyph,
  MinusGlyph,
} from './ai-flow.glyphs.js';

export interface AiFlowMessages extends AiAutomationWords {
  /** Accessible name of the flow. */
  label: string;
  /** Read before each step's name. */
  kinds: { trigger: string; action: string; condition: string };
  /** The empty first step, and the menu it opens. */
  chooseTrigger: string;
  /** Shown instead of it when the flow cannot be edited. */
  noTrigger: string;
  /** Starts a condition, e.g. "If". */
  if: string;
  /** Name of a condition in a menu and in announcements. */
  condition: string;
  /** The branch taken when the conditions hold, and the other one. */
  then: string;
  otherwise: string;
  /** A branch with no steps. */
  emptyBranch: string;
  /** A condition that tests nothing yet. */
  noConditions: string;
  /** What is still to be filled in, e.g. "Channel missing". */
  missing: (names: string) => string;
  /** A step whose type the catalog no longer has. */
  unknown: string;
  /** Accessible name of a button that adds a step. */
  add: string;
  addAfter: (step: string) => string;
  /** Accessible name of a step's menu. */
  options: (step: string) => string;
  moveUp: string;
  moveDown: string;
  remove: string;
  /** Label of the field that picks another trigger. */
  trigger: string;
  choose: string;
  states: Record<AiAutomationRunState, string>;
  /** Announced politely. */
  moved: (step: string, position: number, count: number, branch: string | null) => string;
  removed: (step: string) => string;
  undo: string;
  restored: string;
  zoomIn: string;
  zoomOut: string;
  fit: string;
  zoom: (percent: number) => string;
  loading: string;
  failed: string;
  retry: string;
}

export const AI_FLOW_MESSAGES: AiFlowMessages = {
  ...AI_AUTOMATION_WORDS,
  label: 'Automation',
  kinds: { trigger: 'Trigger', action: 'Action', condition: 'Condition' },
  chooseTrigger: 'Choose a trigger',
  noTrigger: 'No trigger yet',
  if: 'If',
  condition: 'If / otherwise',
  then: 'Yes',
  otherwise: 'Otherwise',
  emptyBranch: 'Nothing happens',
  noConditions: 'No conditions yet',
  missing: (names) => `${names} missing`,
  unknown: 'No longer available',
  add: 'Add the first step',
  addAfter: (step) => `Add a step after ${step}`,
  options: (step) => `Options for ${step}`,
  moveUp: 'Move up',
  moveDown: 'Move down',
  remove: 'Remove',
  trigger: 'When',
  choose: 'Choose…',
  states: {
    waiting: 'Waiting',
    running: 'Running',
    done: 'Done',
    failed: 'Failed',
    skipped: 'Skipped',
  },
  moved: (step, position, count, branch) =>
    `${step} moved to position ${position} of ${count}${branch ? `, under ${branch}` : ''}.`,
  removed: (step) => `${step} removed`,
  undo: 'Undo',
  restored: 'Step restored.',
  zoomIn: 'Zoom in',
  zoomOut: 'Zoom out',
  fit: 'Fit to view',
  zoom: (percent) => `${percent}%`,
  loading: 'Loading the automation',
  failed: 'The automation could not be loaded.',
  retry: 'Try again',
};

export interface AiFlowProps extends Omit<
  HTMLAttributes<HTMLDivElement>,
  'onChange' | 'onSelect' | 'children'
> {
  /** The automation. The same value AiAutomationSentence reads and returns. */
  value: AiAutomation;
  /** Called with the new automation after every edit. Without it the flow is read-only. */
  onChange?: ((automation: AiAutomation) => void) | undefined;
  /** The triggers, actions and condition fields the app offers. */
  catalog: AiAutomationCatalog;
  /** How each step went, by step id. While it is given, the flow shows the run and cannot be edited. */
  run?: AiAutomationRun | undefined;
  /** Shows the flow without any way to change it. Default false. */
  readOnly?: boolean | undefined;
  /** The step whose details are open (controlled). */
  selectedId?: string | null | undefined;
  /** The step whose details start open. */
  defaultSelectedId?: string | null | undefined;
  onSelectedChange?: ((id: string | null) => void) | undefined;
  /** More to show in an open step, below its fields: a preview, a log, a link. */
  renderDetail?: ((step: AiAutomationTrigger | AiAutomationStep) => ReactNode) | undefined;
  /** The automation is on its way: shows placeholders. */
  loading?: boolean | undefined;
  /** The automation could not be loaded: `true` for the default words, or your own. */
  error?: ReactNode;
  /** Shows "Try again" with the error. */
  onRetry?: (() => void) | undefined;
  /** Makes the id of a new step. Default: a generated id. */
  createId?: (() => string) | undefined;
  /** Replaces any of the English strings. Records merge per key. */
  messages?:
    | (Partial<Omit<AiFlowMessages, 'kinds' | 'states' | 'operators'>> & {
        kinds?: Partial<AiFlowMessages['kinds']>;
        states?: Partial<AiFlowMessages['states']>;
        operators?: Partial<AiFlowMessages['operators']>;
      })
    | undefined;
}

const MIN_ZOOM = 0.5;
const MAX_ZOOM = 1.5;
const clampZoom = (z: number) => Math.min(MAX_ZOOM, Math.max(MIN_ZOOM, Math.round(z * 100) / 100));
const NO_FIELDS: readonly ConditionField[] = [];

const STATE_ICON: Record<AiAutomationRunState, ReactNode> = {
  waiting: <ClockGlyph />,
  running: <Spinner size="sm" />,
  done: <SuccessGlyph />,
  failed: <ErrorGlyph />,
  skipped: <DashGlyph />,
};

interface Drag {
  id: string;
  x: number;
  y: number;
  target: Slot | null;
}

/** One part of a trigger or action: a select when it has options, else a text field. */
export function AiAutomationParamField({
  param,
  value,
  choose,
  onChange,
}: {
  param: AiAutomationParam;
  value: AiAutomationValue | undefined;
  choose: string;
  onChange: (value: AiAutomationValue | undefined) => void;
}) {
  return (
    <Field required={param.required !== false}>
      <FieldLabel>{param.label}</FieldLabel>
      {param.options ? (
        <NativeSelect
          size="sm"
          value={value === undefined ? '' : String(value)}
          placeholder={choose}
          onChange={(e) => onChange(e.target.value || undefined)}
        >
          {param.options.map((o) => (
            <option key={o.value} value={o.value}>
              {o.label}
            </option>
          ))}
        </NativeSelect>
      ) : (
        <Input
          size="sm"
          dir={param.type === 'number' ? undefined : 'auto'}
          type={param.type === 'number' ? 'number' : 'text'}
          placeholder={param.placeholder}
          value={value === undefined ? '' : String(value)}
          onChange={(e) => {
            const text = e.target.value;
            onChange(text === '' ? undefined : param.type === 'number' ? Number(text) : text);
          }}
        />
      )}
    </Field>
  );
}

/** Actions to choose from, under their headings, then "If / otherwise". */
function StepMenu({
  catalog,
  label,
  condition,
  disabled,
  onPick,
  onClosed,
}: {
  catalog: AiAutomationCatalog;
  label: string;
  condition: string;
  disabled: boolean;
  onPick: (block: AiAutomationBlock | null) => void;
  onClosed: (event: Event) => void;
}) {
  return (
    <DropdownMenu modal={false}>
      <DropdownMenuTrigger asChild>
        <IconButton
          size="xs"
          variant="secondary"
          className="mn-ai-flow__add"
          label={label}
          icon={<PlusGlyph />}
          disabled={disabled}
        />
      </DropdownMenuTrigger>
      <DropdownMenuContent
        align="center"
        collisionPadding={8}
        className="mn-ai-flow__menu"
        onCloseAutoFocus={onClosed}
      >
        <BlockItems blocks={catalog.actions} onPick={onPick} />
        {catalog.fields?.length ? (
          <>
            <DropdownMenuSeparator />
            <DropdownMenuItem icon={<BranchGlyph />} onSelect={() => onPick(null)}>
              {condition}
            </DropdownMenuItem>
          </>
        ) : null}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

function BlockItems({
  blocks,
  onPick,
}: {
  blocks: readonly AiAutomationBlock[];
  onPick: (block: AiAutomationBlock) => void;
}) {
  const groups = new Map<string, AiAutomationBlock[]>();
  for (const b of blocks) groups.set(b.group ?? '', [...(groups.get(b.group ?? '') ?? []), b]);
  return [...groups].map(([group, list]) => (
    <Fragment key={group}>
      {group ? <DropdownMenuLabel>{group}</DropdownMenuLabel> : null}
      {list.map((b) => (
        <DropdownMenuItem key={b.type} icon={b.icon} onSelect={() => onPick(b)}>
          {b.label}
        </DropdownMenuItem>
      ))}
    </Fragment>
  ));
}

/**
 * An automation drawn as a flow: a trigger, then actions and conditions with
 * two branches. It lays itself out, and in the page it is an ordered list, so
 * a screen reader follows it in the order it runs. Steps open in place, move
 * by pointer or keyboard, and show how a run went.
 */
export const AiFlow = forwardRef<HTMLDivElement, AiFlowProps>(function AiFlow(
  {
    value,
    onChange,
    catalog,
    run,
    readOnly = false,
    selectedId: selectedProp,
    defaultSelectedId = null,
    onSelectedChange,
    renderDetail,
    loading = false,
    error,
    onRetry,
    createId,
    messages: messagesProp,
    className,
    onKeyDown,
    ...rest
  },
  ref,
) {
  const m: AiFlowMessages = {
    ...AI_FLOW_MESSAGES,
    ...messagesProp,
    kinds: { ...AI_FLOW_MESSAGES.kinds, ...messagesProp?.kinds },
    states: { ...AI_FLOW_MESSAGES.states, ...messagesProp?.states },
    operators: { ...AI_FLOW_MESSAGES.operators, ...messagesProp?.operators },
  };
  const uid = useId();
  const counter = useRef(0);
  const rootRef = useRef<HTMLDivElement | null>(null);
  const setRoot = useComposedRef(rootRef, ref);
  const viewRef = useRef<HTMLDivElement | null>(null);
  const flowRef = useRef<HTMLDivElement | null>(null);
  const [selected, setSelected] = useControllable<string | null>(
    selectedProp,
    defaultSelectedId,
    onSelectedChange,
  );
  const editable = Boolean(onChange) && !readOnly && !run;
  const fields = catalog.fields ?? NO_FIELDS;
  const [announcement, setAnnouncement] = useState('');
  /** The automation before the last removal, offered back until something else changes. */
  const [undo, setUndo] = useState<{ before: AiAutomation; after: AiAutomation; text: string }>();
  const [drag, setDrag] = useState<Drag | null>(null);

  // --- Focus: after an edit it goes to the step that was added, moved or took the place ---
  const focusNext = useRef<string | null>(null);
  const focusStep = useCallback(() => {
    const id = focusNext.current;
    if (id === null) return false;
    const root = rootRef.current;
    const target =
      root?.querySelector<HTMLElement>(`[data-head="${CSS.escape(id)}"]`) ??
      root?.querySelector<HTMLElement>('.mn-ai-flow__add, [data-head]');
    focusNext.current = null;
    target?.focus();
    return true;
  }, []);
  /** Set while a menu is closing: its own focus handling runs after the render. */
  const fromMenu = useRef(false);
  useIsomorphicLayoutEffect(() => {
    if (!fromMenu.current) focusStep();
  });
  const onMenuClosed = (event: Event) => {
    fromMenu.current = false;
    if (focusNext.current === null) return;
    event.preventDefault();
    focusStep();
  };

  // --- Names ---
  const nameOf = (step: AiAutomationTrigger | AiAutomationStep): string =>
    'kind' in step && step.kind === 'condition'
      ? m.condition
      : (blockFor(catalog, step)?.label ?? m.unknown);

  // --- Edits ---
  const newId = () => createId?.() ?? freshId(`${uid}s`, counter, allIds(value));
  const change = (next: AiAutomation) => onChange?.(next);

  const add = (slot: Slot, block: AiAutomationBlock | null) => {
    const id = newId();
    const step: AiAutomationStep = block
      ? { id, kind: 'action', type: block.type }
      : {
          id,
          kind: 'condition',
          match: 'all',
          conditions: [
            createCondition(
              `${id}-1`,
              fields.find((f) => !f.disabled),
            ),
          ],
          then: [],
          otherwise: [],
        };
    fromMenu.current = true;
    focusNext.current = id;
    change(insertStep(value, slot, step));
    if (!block || block.params?.length) setSelected(id);
  };

  const pickTrigger = (type: string) => {
    const id = value.trigger?.id ?? newId();
    focusNext.current = id;
    change({ ...value, trigger: { id, type } });
    if (catalog.triggers.find((t) => t.type === type)?.params?.length) setSelected(id);
  };

  const remove = (step: AiAutomationTrigger | AiAutomationStep) => {
    const at = slotOf(value, step.id);
    const after = removeStep(value, step.id);
    // Focus the step that takes its place, else the one before it.
    const order = [value.trigger?.id, ...allSteps(value).map((s) => s.id)].filter(
      (id): id is string => Boolean(id),
    );
    const left = new Set(allIds(after));
    const from = order.indexOf(step.id);
    focusNext.current =
      order
        .slice(from + 1)
        .find((id) => left.has(id) && slotOf(after, id)?.parent === at?.parent) ??
      order
        .slice(0, Math.max(0, from))
        .reverse()
        .find((id) => left.has(id)) ??
      '';
    const text = m.removed(nameOf(step));
    setUndo({ before: value, after, text });
    setAnnouncement(text);
    if (selected === step.id) setSelected(null);
    change(after);
  };
  const canUndo = undo && undo.after === value ? undo : undefined;

  const moveTo = (id: string, to: Slot) => {
    const step = allSteps(value).find((s) => s.id === id);
    if (!step) return;
    const next = moveStep(value, id, to);
    focusNext.current = id;
    change(next);
    const parent = to.parent ? allSteps(next).find((s) => s.id === to.parent) : null;
    const list =
      parent?.kind === 'condition' ? parent[to.branch] : to.parent === null ? next.steps : [];
    const branch = parent ? (to.branch === 'then' ? m.then : m.otherwise) : null;
    setAnnouncement(m.moved(nameOf(step), to.index + 1, list.length, branch));
  };
  /** One place up or down, in and out of branches. Null at the ends. */
  const neighbour = (id: string, by: 1 | -1): Slot | null => {
    const now = slotOf(value, id);
    if (!now) return null;
    const all = slotsFor(value, id);
    return all[all.findIndex((s) => sameSlot(s, now)) + by] ?? null;
  };

  // --- Dragging a step by its icon ---
  const dragRef = useRef<Drag | null>(null);
  const updateDrag = (next: Drag | null) => {
    dragRef.current = next;
    setDrag(next);
  };
  const live = useRef({ moveTo, value });
  live.current = { moveTo, value };
  const startDrag = (event: ReactPointerEvent<HTMLElement>, id: string) => {
    if (event.button !== 0) return;
    const handle = event.currentTarget;
    const item = handle.closest<HTMLElement>('.mn-ai-flow__item');
    const root = rootRef.current;
    const view = viewRef.current;
    if (!item || !root) return;
    event.preventDefault();
    const { clientX, clientY, pointerId } = event;
    const from = { left: view?.scrollLeft ?? 0, top: view?.scrollTop ?? 0 };
    const own = slotOf(live.current.value, id);
    // The slots a step leaves in place: just before it and just after it.
    const still = own ? [slotKey(own), slotKey({ ...own, index: own.index + 1 })] : [];
    let frame = 0;
    const move = (e: PointerEvent) => {
      if (e.pointerId !== pointerId) return;
      const dx = e.clientX - clientX;
      const dy = e.clientY - clientY;
      if (!dragRef.current && Math.hypot(dx, dy) < 5) return;
      let best: { slot: Slot; far: number } | null = null;
      for (const el of root.querySelectorAll<HTMLElement>('[data-slot]')) {
        if (item.contains(el) && el !== item.firstElementChild) continue;
        const r = el.getBoundingClientRect();
        const far = Math.hypot(
          e.clientX - (r.left + r.width / 2),
          (e.clientY - (r.top + r.height / 2)) * 1.5,
        );
        const [parent = '', branch, index] = (el.dataset.slot ?? '').split('|');
        if (!best || far < best.far)
          best = {
            far,
            slot: {
              parent: parent || null,
              branch: branch === 'otherwise' ? 'otherwise' : 'then',
              index: Number(index),
            },
          };
      }
      const target = best && !still.includes(slotKey(best.slot)) ? best.slot : null;
      const scrolled = {
        x: (view?.scrollLeft ?? 0) - from.left,
        y: (view?.scrollTop ?? 0) - from.top,
      };
      updateDrag({ id, x: dx + scrolled.x, y: dy + scrolled.y, target });
      // Near an edge the canvas follows.
      cancelAnimationFrame(frame);
      if (view) {
        const box = view.getBoundingClientRect();
        const near = (at: number, start: number, end: number) =>
          at < start + 40 ? -12 : at > end - 40 ? 12 : 0;
        const sx = near(e.clientX, box.left, box.right);
        const sy = near(e.clientY, box.top, box.bottom);
        if (sx || sy)
          frame = requestAnimationFrame(() => {
            view.scrollLeft += sx;
            view.scrollTop += sy;
            if (dragRef.current) move(e);
          });
      }
    };
    const stop = (apply: boolean) => {
      cancelAnimationFrame(frame);
      window.removeEventListener('pointermove', move);
      window.removeEventListener('pointerup', up);
      window.removeEventListener('pointercancel', cancel);
      window.removeEventListener('keydown', key, true);
      const last = dragRef.current;
      updateDrag(null);
      if (!apply || !last?.target) return;
      const to = last.target;
      // Slots on the page count the step itself; moving takes it out first.
      const shift = own && own.parent === to.parent && own.branch === to.branch;
      live.current.moveTo(id, {
        ...to,
        index: shift && to.index > own.index ? to.index - 1 : to.index,
      });
    };
    const up = () => stop(true);
    const cancel = () => stop(false);
    const key = (e: KeyboardEvent) => {
      if (e.key !== 'Escape') return;
      e.preventDefault();
      e.stopPropagation();
      stop(false);
    };
    window.addEventListener('pointermove', move);
    window.addEventListener('pointerup', up);
    window.addEventListener('pointercancel', cancel);
    window.addEventListener('keydown', key, true);
  };

  // --- Zoom and pan. The canvas is a real scroller, so wheel, touch and focus pan it. ---
  const [zoom, setZoom] = useState(1);
  const zoomRef = useRef(1);
  /** The person has zoomed: do not change it under them when the size changes. */
  const chosen = useRef(false);
  const zoomTo = useCallback((next: number, at?: { x: number; y: number }) => {
    const view = viewRef.current;
    const was = zoomRef.current;
    const z = clampZoom(next);
    if (!view || z === was) return;
    // Keep the point under the pointer (or the middle) where it is.
    const box = view.getBoundingClientRect();
    // Right to left, a scroller counts from its right edge, in negative numbers.
    const sign = elementDirection(view) === 'rtl' ? -1 : 1;
    const px = at ? (sign > 0 ? at.x - box.left : box.right - at.x) : box.width / 2;
    const py = at ? at.y - box.top : box.height / 2;
    const x = ((sign * view.scrollLeft + px) / was) * z - px;
    const y = ((view.scrollTop + py) / was) * z - py;
    zoomRef.current = z;
    setZoom(z);
    requestAnimationFrame(() => {
      view.scrollLeft = sign * x;
      view.scrollTop = y;
    });
  }, []);
  const fit = useCallback((whole: boolean) => {
    const view = viewRef.current;
    const flow = flowRef.current;
    if (!view || !flow || !view.clientWidth) return;
    const box = flow.getBoundingClientRect();
    const wide = box.width / zoomRef.current;
    const tall = box.height / zoomRef.current;
    const z = Math.min(
      1,
      view.clientWidth / wide,
      whole ? view.clientHeight / tall : Math.max(0.85, view.clientHeight / tall),
    );
    // Rounded down, so the flow never ends up a pixel too wide.
    const next = clampZoom(Math.floor(Math.max(whole ? MIN_ZOOM : 0.75, z) * 100) / 100);
    zoomRef.current = next;
    setZoom(next);
    requestAnimationFrame(() => {
      const sign = elementDirection(view) === 'rtl' ? -1 : 1;
      view.scrollLeft = (sign * (view.scrollWidth - view.clientWidth)) / 2;
      view.scrollTop = 0;
    });
  }, []);
  const steps = allSteps(value).length;
  useIsomorphicLayoutEffect(() => {
    if (!chosen.current) fit(false);
  }, [steps, loading, fit]);
  useEffect(() => {
    const view = viewRef.current;
    if (!view) return;
    let width = view.clientWidth;
    const observer =
      typeof ResizeObserver === 'function'
        ? new ResizeObserver(() => {
            if (view.clientWidth === width) return;
            width = view.clientWidth;
            if (!chosen.current) fit(false);
          })
        : null;
    observer?.observe(view);
    // React listens to wheel passively; zooming must stop the page from zooming.
    const onWheel = (e: WheelEvent) => {
      if (!e.ctrlKey && !e.metaKey) return;
      if (getComputedStyle(view).overflowX === 'visible') return;
      e.preventDefault();
      chosen.current = true;
      zoomTo(zoomRef.current * Math.exp(-e.deltaY * 0.005), { x: e.clientX, y: e.clientY });
    };
    view.addEventListener('wheel', onWheel, { passive: false });
    return () => {
      observer?.disconnect();
      view.removeEventListener('wheel', onWheel);
    };
  }, [fit, zoomTo, loading, error]);
  const step = (by: number) => {
    chosen.current = true;
    zoomTo(zoomRef.current + by);
  };
  const fitAll = () => {
    chosen.current = false;
    fit(true);
  };

  const startPan = (event: ReactPointerEvent<HTMLDivElement>) => {
    const view = viewRef.current;
    if (!view || event.button !== 0 || event.pointerType !== 'mouse') return;
    if ((event.target as Element).closest('.mn-ai-flow__card, button, input, select, a')) return;
    const { clientX, clientY } = event;
    const { scrollLeft, scrollTop } = view;
    view.setAttribute('data-panning', '');
    const move = (e: PointerEvent) => {
      view.scrollLeft = scrollLeft - (e.clientX - clientX);
      view.scrollTop = scrollTop - (e.clientY - clientY);
    };
    const end = () => {
      view.removeAttribute('data-panning');
      window.removeEventListener('pointermove', move);
      window.removeEventListener('pointerup', end);
      window.removeEventListener('pointercancel', end);
    };
    window.addEventListener('pointermove', move);
    window.addEventListener('pointerup', end);
    window.addEventListener('pointercancel', end);
  };

  const handleKeyDown = (event: ReactKeyboardEvent<HTMLDivElement>) => {
    onKeyDown?.(event);
    if (event.defaultPrevented) return;
    const target = event.target as HTMLElement;
    const head = target.closest<HTMLElement>('[data-head]')?.dataset.head;
    if (head && editable && event.altKey && /^Arrow(Up|Down)$/.test(event.key)) {
      event.preventDefault();
      const to = neighbour(head, event.key === 'ArrowUp' ? -1 : 1);
      if (to) moveTo(head, to);
      return;
    }
    if (event.altKey || event.ctrlKey || event.metaKey || target.closest('input, select, textarea'))
      return;
    if (head && editable && (event.key === 'Delete' || event.key === 'Backspace')) {
      const found =
        value.trigger?.id === head ? value.trigger : allSteps(value).find((s) => s.id === head);
      if (found) {
        event.preventDefault();
        remove(found);
      }
    } else if (event.key === 'Escape' && selected && target.closest('.mn-ai-flow__card')) {
      event.preventDefault();
      focusNext.current = selected;
      setSelected(null);
    } else if (event.key === '+' || event.key === '=') step(0.1);
    else if (event.key === '-') step(-0.1);
    else if (event.key === '0') fitAll();
  };

  // --- Say how the run goes ---
  const spoken = useRef<AiAutomationRun | undefined>(run);
  useEffect(() => {
    const before = spoken.current;
    spoken.current = run;
    if (!run || before === run) return;
    const all = [...(value.trigger ? [value.trigger] : []), ...allSteps(value)];
    const news = all.flatMap((s) => {
      const now = run[s.id];
      if (!now || now.state === before?.[s.id]?.state) return [];
      if (now.state === 'waiting' || now.state === 'skipped') return [];
      const why = now.state === 'failed' && now.detail ? `. ${now.detail}` : '';
      return [`${nameOf(s)}: ${m.states[now.state]}${why}`];
    });
    if (news.length) setAnnouncement(news.join('. '));
    // eslint-disable-next-line react-hooks/exhaustive-deps -- only when the run moves on.
  }, [run]);

  const problems = useMemo(() => aiAutomationProblems(value, catalog), [value, catalog]);

  // --- Drawing ---
  const renderSlot = (slot: Slot, before: string | null) => (
    <div
      className="mn-ai-flow__slot"
      data-slot={slotKey(slot)}
      data-target={(drag?.target && sameSlot(drag.target, slot)) || undefined}
    >
      {editable ? (
        <StepMenu
          catalog={catalog}
          label={before ? m.addAfter(before) : m.add}
          condition={m.condition}
          disabled={drag !== null}
          onPick={(block) => add(slot, block)}
          onClosed={onMenuClosed}
        />
      ) : null}
    </div>
  );

  const renderCard = (item: AiAutomationTrigger | AiAutomationStep) => {
    const { id } = item;
    const condition = 'kind' in item && item.kind === 'condition' ? item : null;
    const plain = condition ? null : (item as AiAutomationTrigger);
    const kind = 'kind' in item ? item.kind : 'trigger';
    const block = plain ? blockFor(catalog, item as AiAutomationTrigger) : undefined;
    const name = nameOf(item);
    const status = run?.[id];
    const isOpen = selected === id;
    const detailId = `${uid}-${id}-detail`;
    const incomplete = !run && problems.some((p) => p.stepId === id);
    const params = block?.params ?? [];
    const setTo = params
      .map((p) => ({ param: p, text: valueText(p, plain?.params?.[p.id]) }))
      .filter((p) => p.text);
    const missing = plain ? missingParams(block, plain.params).map((p) => p.label) : [];

    const setParams = (paramId: string, next: AiAutomationValue | undefined) => {
      if (!plain) return;
      const all: Record<string, AiAutomationValue> = {};
      for (const [k, v] of Object.entries({ ...plain.params, [paramId]: next }))
        if (v !== undefined) all[k] = v;
      if (kind === 'trigger') change({ ...value, trigger: { ...plain, params: all } });
      else change(replaceStep(value, { ...plain, params: all } as AiAutomationStep));
    };

    let line: ReactNode = null;
    if (status?.state === 'failed' && status.detail) line = status.detail;
    else if (plain && !block) line = null;
    else if (setTo.length) line = setTo.map((p) => p.text).join(' · ');
    else if (block?.description && !missing.length) line = block.description;

    return (
      <div
        className="mn-ai-flow__card"
        data-kind={kind}
        data-selected={isOpen || undefined}
        data-run={status?.state}
      >
        <div className="mn-ai-flow__row">
          {/* The icon is also the handle. Moving by keyboard is on the step itself and in its menu. */}
          <span
            className="mn-ai-flow__tile"
            aria-hidden
            data-handle={(editable && kind !== 'trigger') || undefined}
            onPointerDown={
              editable && kind !== 'trigger' ? (event) => startDrag(event, id) : undefined
            }
          >
            <span className="mn-ai-flow__icon">
              {condition ? (
                <BranchGlyph />
              ) : (
                (block?.icon ?? (kind === 'trigger' ? <BoltGlyph /> : <ActionGlyph />))
              )}
            </span>
            {editable && kind !== 'trigger' ? <GripGlyph className="mn-ai-flow__grip" /> : null}
          </span>
          <button
            type="button"
            className="mn-ai-flow__head"
            data-head={id}
            aria-expanded={isOpen}
            aria-controls={isOpen ? detailId : undefined}
            onClick={() => setSelected(isOpen ? null : id)}
          >
            <span className="mn-visually-hidden">{m.kinds[kind]}: </span>
            {condition ? (
              condition.conditions.length ? (
                condition.conditions.map((c, i) => {
                  const text = conditionText(c, fields, m);
                  return (
                    <span key={c.id} className="mn-ai-flow__test">
                      <span className="mn-ai-flow__word">
                        {i === 0 ? m.if : condition.match === 'all' ? m.and : m.or}
                      </span>{' '}
                      <span className="mn-ai-flow__words">
                        <b dir="auto">{text.field}</b> {text.operator}{' '}
                        {text.value ? <b dir="auto">{text.value}</b> : null}
                      </span>{' '}
                    </span>
                  );
                })
              ) : (
                <span className="mn-ai-flow__test">
                  <span className="mn-ai-flow__word">{m.if}</span>
                </span>
              )
            ) : (
              <span className="mn-ai-flow__title" dir="auto">
                {name}
              </span>
            )}
            {line ? (
              <span className="mn-ai-flow__line" dir="auto">
                {line}
              </span>
            ) : null}
            {incomplete ? (
              <span className="mn-ai-flow__missing">
                <WarningGlyph />
                {condition
                  ? condition.conditions.length
                    ? m.missing(
                        condition.conditions
                          .filter((c) => conditionText(c, fields, m).value === m.anything)
                          .map((c) => conditionText(c, fields, m).field)
                          .join(', ') || m.condition,
                      )
                    : m.noConditions
                  : missing.length
                    ? m.missing(missing.join(', '))
                    : m.unknown}
              </span>
            ) : null}
          </button>
          {status ? (
            <span className="mn-ai-flow__status" data-state={status.state}>
              {STATE_ICON[status.state]}
              {m.states[status.state]}
            </span>
          ) : null}
          {editable ? renderMenu(item, name) : null}
        </div>
        {isOpen ? (
          <div id={detailId} className="mn-ai-flow__detail" role="group" aria-label={name}>
            {status && (status.duration || (status.detail && status.state !== 'failed')) ? (
              <p className="mn-ai-flow__outcome">
                {status.detail && status.state !== 'failed' ? (
                  <span dir="auto">{status.detail}</span>
                ) : null}
                {status.duration ? (
                  <span className="mn-ai-flow__duration">{status.duration}</span>
                ) : null}
              </p>
            ) : null}
            {editable ? (
              <>
                {kind === 'trigger' ? (
                  <Field>
                    <FieldLabel>{m.trigger}</FieldLabel>
                    <NativeSelect
                      size="sm"
                      value={plain?.type}
                      onChange={(e) => pickTrigger(e.target.value)}
                    >
                      {block ? null : <option value={plain?.type}>{m.unknown}</option>}
                      {catalog.triggers.map((t) => (
                        <option key={t.type} value={t.type}>
                          {t.label}
                        </option>
                      ))}
                    </NativeSelect>
                  </Field>
                ) : null}
                {params.map((p) => (
                  <AiAutomationParamField
                    key={p.id}
                    param={p}
                    value={plain?.params?.[p.id]}
                    choose={m.choose}
                    onChange={(next) => setParams(p.id, next)}
                  />
                ))}
                {condition ? (
                  <ConditionEditor
                    className="mn-ai-flow__conditions"
                    fields={fields}
                    value={condition.conditions}
                    onChange={(conditions) =>
                      change(replaceStep(value, { ...condition, conditions }))
                    }
                    match={condition.match}
                    onMatchChange={(match) => change(replaceStep(value, { ...condition, match }))}
                    messages={{ empty: m.noConditions, choose: m.choose, operators: m.operators }}
                  />
                ) : null}
              </>
            ) : setTo.length ? (
              <dl className="mn-ai-flow__facts">
                {setTo.map(({ param, text }) => (
                  <div key={param.id}>
                    <dt>{param.label}</dt>
                    <dd dir="auto">{text}</dd>
                  </div>
                ))}
              </dl>
            ) : block?.description ? (
              <p className="mn-ai-flow__outcome">{block.description}</p>
            ) : null}
            {renderDetail?.(item)}
          </div>
        ) : null}
      </div>
    );
  };

  const renderMenu = (item: AiAutomationTrigger | AiAutomationStep, name: string) => {
    const movable = 'kind' in item;
    const up = movable ? neighbour(item.id, -1) : null;
    const down = movable ? neighbour(item.id, 1) : null;
    const act = (fn: () => void) => () => {
      fromMenu.current = true;
      fn();
    };
    return (
      <DropdownMenu modal={false}>
        <DropdownMenuTrigger asChild>
          <IconButton
            size="xs"
            variant="ghost"
            className="mn-ai-flow__more"
            label={m.options(name)}
            icon={<MoreGlyph />}
          />
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end" onCloseAutoFocus={onMenuClosed}>
          {movable ? (
            <>
              <DropdownMenuItem
                disabled={!up}
                shortcut="Alt ↑"
                onSelect={act(() => up && moveTo(item.id, up))}
              >
                {m.moveUp}
              </DropdownMenuItem>
              <DropdownMenuItem
                disabled={!down}
                shortcut="Alt ↓"
                onSelect={act(() => down && moveTo(item.id, down))}
              >
                {m.moveDown}
              </DropdownMenuItem>
              <DropdownMenuSeparator />
            </>
          ) : null}
          <DropdownMenuItem onSelect={act(() => remove(item))}>{m.remove}</DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
    );
  };

  const renderList = (
    list: readonly AiAutomationStep[],
    at: Omit<Slot, 'index'>,
    label: string,
    first?: ReactNode,
  ): ReactNode => {
    const last = list[list.length - 1];
    return (
      <>
        {list.length || first ? (
          <ol className="mn-ai-flow__list" aria-label={label}>
            {first}
            {list.map((item, index) => {
              const dragged = drag?.id === item.id;
              const previous = list[index - 1];
              const before = previous
                ? nameOf(previous)
                : at.parent === null && value.trigger
                  ? nameOf(value.trigger)
                  : null;
              return (
                <li key={item.id} className="mn-ai-flow__item">
                  {renderSlot({ ...at, index }, before)}
                  <div
                    className="mn-ai-flow__block"
                    data-dragging={dragged || undefined}
                    style={
                      dragged
                        ? ({
                            transform: `translate(${drag.x / zoom}px, ${drag.y / zoom}px)`,
                          } as CSSProperties)
                        : undefined
                    }
                  >
                    {renderCard(item)}
                    {item.kind === 'condition'
                      ? renderBranches(item, editable || index < list.length - 1)
                      : null}
                  </div>
                </li>
              );
            })}
          </ol>
        ) : null}
        {editable && (list.length || at.parent !== null || value.trigger) ? (
          renderSlot(
            { ...at, index: list.length },
            last
              ? nameOf(last)
              : at.parent === null && value.trigger
                ? nameOf(value.trigger)
                : null,
          )
        ) : list.length === 0 && at.parent !== null ? (
          <p className="mn-ai-flow__nothing">{m.emptyBranch}</p>
        ) : null}
      </>
    );
  };

  const renderBranches = (item: AiAutomationCondition, joins: boolean) => (
    <ul className="mn-ai-flow__branches" data-joins={joins || undefined}>
      {(['then', 'otherwise'] as const).map((branch) => {
        const name = branch === 'then' ? m.then : m.otherwise;
        const list = item[branch];
        const skipped = list.length > 0 && list.every((s) => run?.[s.id]?.state === 'skipped');
        return (
          <li key={branch} className="mn-ai-flow__branch" data-skipped={skipped || undefined}>
            <span className="mn-ai-flow__label">{name}</span>
            {renderList(list, { parent: item.id, branch }, name)}
            {joins ? <span className="mn-ai-flow__fill" aria-hidden /> : null}
          </li>
        );
      })}
    </ul>
  );

  let body: ReactNode;
  if (loading) {
    body = (
      <div className="mn-ai-flow__canvas" role="status" aria-label={m.loading}>
        <div ref={flowRef} className="mn-ai-flow__steps" aria-hidden>
          {[0, 1, 2].map((i) => (
            <Fragment key={i}>
              {i ? <div className="mn-ai-flow__slot" /> : null}
              <div className="mn-ai-flow__card">
                <div className="mn-ai-flow__row">
                  <Skeleton className="mn-ai-flow__tile" />
                  <span className="mn-ai-flow__ghost">
                    <Skeleton />
                    <Skeleton />
                  </span>
                </div>
              </div>
            </Fragment>
          ))}
        </div>
      </div>
    );
  } else if (error) {
    body = (
      <div className="mn-ai-flow__canvas">
        <div className="mn-ai-flow__error" role="alert">
          <span className="mn-ai-flow__status" data-state="failed">
            <ErrorGlyph />
          </span>
          <span>{error === true ? m.failed : error}</span>
          {onRetry ? (
            <Button size="sm" onClick={onRetry}>
              {m.retry}
            </Button>
          ) : null}
        </div>
      </div>
    );
  } else {
    const trigger = (
      <li className="mn-ai-flow__item">
        {value.trigger ? (
          renderCard(value.trigger)
        ) : editable ? (
          <DropdownMenu modal={false}>
            <DropdownMenuTrigger asChild>
              <button type="button" className="mn-ai-flow__empty" data-head="">
                <PlusGlyph />
                {m.chooseTrigger}
              </button>
            </DropdownMenuTrigger>
            <DropdownMenuContent
              align="center"
              className="mn-ai-flow__menu"
              onCloseAutoFocus={onMenuClosed}
            >
              <BlockItems
                blocks={catalog.triggers}
                onPick={(b) => {
                  fromMenu.current = true;
                  pickTrigger(b.type);
                }}
              />
            </DropdownMenuContent>
          </DropdownMenu>
        ) : (
          <p className="mn-ai-flow__empty">{m.noTrigger}</p>
        )}
      </li>
    );
    body = (
      <div
        className="mn-ai-flow__canvas"
        style={{ '--mn-ai-flow-zoom': zoom } as CSSProperties}
        onPointerDown={startPan}
      >
        <div ref={flowRef} className="mn-ai-flow__steps">
          {renderList(value.steps, { parent: null, branch: 'then' }, m.label, trigger)}
        </div>
      </div>
    );
  }

  return (
    // Keys pressed on the steps and buttons inside bubble here.
    // eslint-disable-next-line jsx-a11y/no-noninteractive-element-interactions
    <div
      ref={setRoot}
      role="group"
      aria-label={m.label}
      aria-busy={loading || undefined}
      {...rest}
      className={cx('mn-ai-flow', className)}
      data-editable={editable || undefined}
      data-dragging={drag ? '' : undefined}
      onKeyDown={handleKeyDown}
    >
      <div ref={viewRef} className="mn-ai-flow__view">
        {body}
      </div>
      {canUndo ? (
        <div className="mn-ai-flow__undo">
          <span>{canUndo.text}</span>
          <Button
            size="sm"
            variant="ghost"
            onClick={() => {
              setAnnouncement(m.restored);
              focusNext.current =
                allIds(canUndo.before).find((id) => !allIds(value).includes(id)) ?? null;
              setUndo(undefined);
              change(canUndo.before);
            }}
          >
            {m.undo}
          </Button>
        </div>
      ) : null}
      {loading || error ? null : (
        <div className="mn-ai-flow__zoom">
          <IconButton
            size="xs"
            variant="ghost"
            label={m.zoomOut}
            icon={<MinusGlyph />}
            disabled={zoom <= MIN_ZOOM}
            onClick={() => step(-0.1)}
          />
          <span className="mn-ai-flow__percent">{m.zoom(Math.round(zoom * 100))}</span>
          <IconButton
            size="xs"
            variant="ghost"
            label={m.zoomIn}
            icon={<PlusGlyph />}
            disabled={zoom >= MAX_ZOOM}
            onClick={() => step(0.1)}
          />
          <IconButton
            size="xs"
            variant="ghost"
            label={m.fit}
            icon={<FitGlyph />}
            onClick={fitAll}
          />
        </div>
      )}
      <span role="status" className="mn-visually-hidden">
        {announcement}
      </span>
    </div>
  );
});
