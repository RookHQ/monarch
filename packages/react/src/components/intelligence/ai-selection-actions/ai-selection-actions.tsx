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
  type FormEvent,
  type HTMLAttributes,
  type MouseEvent as ReactMouseEvent,
  type ReactNode,
} from 'react';
import { cx } from '../../../internal/cx.js';
import { useComposedRef } from '../../../internal/compose-refs.js';
import { useIsomorphicLayoutEffect } from '../../../internal/layout-effect.js';
import { useKeyboardInset } from '../../../internal/keyboard-inset.js';
import { useOverlayStage } from '../../../internal/overlay-stage.js';
import { CloseGlyph, ErrorGlyph, MoreGlyph, SuccessGlyph } from '../../../internal/icons.js';
import { Button, IconButton } from '../../actions/button/index.js';
import { CopyButton } from '../../actions/copy-button/index.js';
import { Spinner } from '../../feedback/spinner/index.js';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '../../overlays/dropdown-menu/index.js';
import { Popover, PopoverAnchor, PopoverContent } from '../../overlays/popover/index.js';
import { diffWords } from '../ai-edit-proposal/index.js';
import { AiInlineDiff } from '../ai-inline-diff/index.js';
import type { AiRewriteRequest } from '../ai-ghost-text/index.js';
import { AI_DEFAULT_TONES } from '../ai-tone-picker/index.js';
import {
  boundsOf,
  isEditableField,
  isTextField,
  readSelection,
  replaceInField,
  restoreSelection,
  selectionBoxes,
  type AiSelectionSnapshot,
  type Box,
} from './ai-selection-actions.selection.js';

/** One thing the assistant can do with the selected text. */
export interface AiSelectionAction {
  /** Stable id, passed to `onRequest`. */
  id: string;
  label: string;
  /**
   * `edit` (default): the result replaces the selection once the person accepts it.
   * `answer`: the result is shown to read and changes nothing.
   */
  kind?: 'edit' | 'answer' | undefined;
  /** What to ask the assistant. Default: the label. */
  instruction?: string | undefined;
  /** Heading the action is listed under in the menu, e.g. "Tone". */
  group?: string | undefined;
  /** Decorative icon before the label. */
  icon?: ReactNode;
}

/** The default actions: Explain, Improve, Shorten, Expand, Fix spelling, and four tones. */
export const AI_SELECTION_ACTIONS: readonly AiSelectionAction[] = [
  { id: 'explain', label: 'Explain', kind: 'answer' },
  { id: 'improve', label: 'Improve' },
  { id: 'shorten', label: 'Shorten' },
  { id: 'expand', label: 'Expand' },
  { id: 'spelling', label: 'Fix spelling' },
  ...AI_DEFAULT_TONES.map((tone) => ({
    id: `tone-${tone.id}`,
    label: tone.label,
    group: 'Tone',
    instruction: `Rewrite in this tone: ${tone.label}. ${tone.description}`,
  })),
];

/** What `onRequest` receives: the text, the selected part and what was asked. */
export interface AiSelectionRequest extends AiRewriteRequest {
  /** The action chosen, or null when the person described the edit in their own words. */
  action: AiSelectionAction | null;
}

/**
 * What the assistant came back with. A string is read by the action's kind:
 * new text for an edit, words to read for an answer. Return an object to say
 * which it is, e.g. when a typed request turned out to be a question.
 */
export type AiSelectionResult = string | { replacement: string } | { answer: string };

/** A change the person accepted or rejected. */
export interface AiSelectionChange {
  /** `field`: an input or textarea, already updated. `content`: any other text, for the app to update. */
  source: 'field' | 'content';
  /** The field, or the element around the content. */
  element: HTMLElement;
  /** The text the change was made for. */
  text: string;
  /** Where the changed part starts and ends in `text`. */
  start: number;
  end: number;
  before: string;
  after: string;
  /** The whole text with the change in it. */
  result: string;
  /** What was asked. */
  instruction: string;
}

export interface AiSelectionActionsMessages {
  /** Accessible name of the floating bar. */
  label: string;
  /** Placeholder and accessible name of the field. */
  describe: string;
  /** Accessible name of the button that sends what was typed. */
  send: string;
  /** Accessible name of the button that opens the rest of the actions. */
  more: string;
  /** Shown while the assistant works, with the name of the action. */
  working: (action: string) => string;
  /** What a typed request is called while it runs. */
  typed: string;
  stop: string;
  failed: string;
  /** Shown when the text changed before the edit could be made or undone. */
  changed: string;
  /** Shown when the assistant proposes the same text. */
  same: string;
  retry: string;
  dismiss: string;
  /** Accessible name of the suggested change. */
  proposal: string;
  accept: string;
  reject: string;
  /** Shown once a change is made. */
  accepted: string;
  undo: string;
  copy: string;
  copied: string;
  done: string;
  /** Announced politely when the bar appears, for people who cannot see it. */
  announceOpen: string;
  /** Announced politely when a change or an answer is ready. */
  announceReady: string;
  /** Announced politely after Undo. */
  undone: string;
}

export const AI_SELECTION_ACTIONS_MESSAGES: AiSelectionActionsMessages = {
  label: 'Edit selection',
  describe: 'Describe a change',
  send: 'Send',
  more: 'More actions',
  working: (action) => `${action}…`,
  typed: 'Editing',
  stop: 'Stop',
  failed: 'That didn’t work.',
  changed: 'The text has changed since. Select it again.',
  same: 'No change needed.',
  retry: 'Try again',
  dismiss: 'Dismiss',
  proposal: 'Suggested change',
  accept: 'Accept',
  reject: 'Reject',
  accepted: 'Text updated',
  undo: 'Undo',
  copy: 'Copy',
  copied: 'Copied',
  done: 'Done',
  announceOpen: 'Text selected. Press Tab to edit it with the assistant.',
  announceReady: 'Ready to review. Press Tab to reach it.',
  undone: 'Change undone.',
};

/** Where the bar is: waiting for a request, working, showing a result, or after a decision. */
export type AiSelectionActionsStatus =
  'idle' | 'working' | 'failed' | 'answer' | 'proposal' | 'accepted';

export interface AiSelectionActionsProps extends Omit<HTMLAttributes<HTMLDivElement>, 'children'> {
  /** The text people can select from: paragraphs, or fields (inputs and textareas). */
  children: ReactNode;
  /**
   * Asks the assistant. Resolve with the new text, or with `{ answer }` to show
   * words that change nothing. Stop work when `signal` aborts.
   */
  onRequest: (
    request: AiSelectionRequest,
    signal: AbortSignal,
  ) => Promise<AiSelectionResult> | AiSelectionResult;
  /**
   * Called when the person accepts a change. A field is already updated (its
   * own `onChange` fires as if the person had typed). For any other text, put
   * `change.result` in place yourself; without this prop such text is read-only
   * and the suggestion can only be copied.
   */
  onAccept?: ((change: AiSelectionChange) => void) | undefined;
  /** Called on Undo. A field is already back; for other text, put `change.text` back. */
  onUndo?: ((change: AiSelectionChange) => void) | undefined;
  /** Called when the person rejects a change. Nothing was changed. */
  onReject?: ((change: AiSelectionChange) => void) | undefined;
  /** Called when a request fails (not when it is stopped). */
  onError?: ((error: unknown) => void) | undefined;
  /** What to offer. Default `AI_SELECTION_ACTIONS`. */
  actions?: readonly AiSelectionAction[] | undefined;
  /** How many actions are shown on the bar; the rest are in its menu. Default 2. */
  visibleActions?: number | undefined;
  /** Stops watching the selection. */
  disabled?: boolean | undefined;
  /** Text offsets to start with, for a tour or a preview. Counted in the text of `children`. */
  defaultSelection?: { start: number; end: number } | undefined;
  /** Replaces any of the English strings. */
  messages?: Partial<AiSelectionActionsMessages> | undefined;
}

type Ask = { label: string; instruction: string; action: AiSelectionAction | null };
type Phase =
  | { name: 'idle' }
  | { name: 'working'; ask: Ask }
  | { name: 'failed'; ask: Ask | null; text: string }
  | { name: 'answer'; ask: Ask; text: string }
  | { name: 'proposal'; ask: Ask; change: AiSelectionChange }
  | { name: 'accepted'; change: AiSelectionChange };

const IDLE: Phase = { name: 'idle' };
const PHONE = '(max-width: 30rem)';
/** The panel's first stop for the keyboard in each phase. */
const FIRST = '[data-first]';

function SendGlyph() {
  return (
    <svg
      width={16}
      height={16}
      viewBox="0 0 16 16"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.75}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden
      focusable={false}
    >
      <path d="M8 13V3M3.5 7.5 8 3l4.5 4.5" />
    </svg>
  );
}

const sameBoxes = (a: Box[], b: Box[]) =>
  a.length === b.length &&
  a.every((box, i) => {
    const other = b[i] as Box;
    return (['left', 'top', 'width', 'height'] as const).every(
      (k) => Math.abs(box[k] - other[k]) < 0.5,
    );
  });

/**
 * Lets people hand selected text to the assistant. Select a passage in the
 * text or fields inside, and a bar appears beside it: describe a change, or
 * pick a quick action. The selection stays marked while the assistant works,
 * and the result is a suggestion to accept or reject, with undo.
 */
export const AiSelectionActions = forwardRef<HTMLDivElement, AiSelectionActionsProps>(
  function AiSelectionActions(
    {
      children,
      onRequest,
      onAccept,
      onUndo,
      onReject,
      onError,
      actions = AI_SELECTION_ACTIONS,
      visibleActions = 2,
      disabled = false,
      defaultSelection,
      messages: messagesProp,
      className,
      ...rest
    },
    ref,
  ) {
    const m = { ...AI_SELECTION_ACTIONS_MESSAGES, ...messagesProp };
    const id = useId();
    const staged = useOverlayStage();
    const rootRef = useRef<HTMLDivElement | null>(null);
    const setRoot = useComposedRef(rootRef, ref);
    const contentRef = useRef<HTMLDivElement | null>(null);
    const panelRef = useRef<HTMLDivElement | null>(null);
    // The panel mounts a moment after it opens (it is portalled), so its arrival is state.
    const [panelNode, setPanelNode] = useState<HTMLDivElement | null>(null);
    const setPanel = useCallback((node: HTMLDivElement | null) => {
      panelRef.current = node;
      setPanelNode(node);
    }, []);

    const [snap, setSnap] = useState<AiSelectionSnapshot | null>(null);
    const [phase, setPhase] = useState<Phase>(IDLE);
    const [text, setText] = useState('');
    const [boxes, setBoxes] = useState<Box[]>([]);
    /** Focus is in the bar, so the browser no longer paints the selection itself. */
    const [engaged, setEngaged] = useState(false);
    const [menuOpen, setMenuOpen] = useState(false);
    const [docked, setDocked] = useState(false);
    const [announcement, setAnnouncement] = useState('');

    const live = useRef({ snap, phase, menuOpen });
    live.current = { snap, phase, menuOpen };
    const controller = useRef<AbortController | null>(null);
    /** A selection the person closed the bar on: it stays closed until they select again. */
    const dismissed = useRef<AiSelectionSnapshot | null>(null);
    const open = snap !== null && !disabled;

    const abort = useCallback(() => {
      controller.current?.abort();
      controller.current = null;
    }, []);
    useEffect(() => abort, [abort]);

    const inPanel = () => Boolean(panelRef.current?.contains(document.activeElement));

    /** Shows a phase. Focus that was in the bar stays in the bar; focus elsewhere is left alone. */
    const follow = useRef(false);
    const show = (next: Phase) => {
      follow.current = inPanel() || live.current.menuOpen;
      setPhase(next);
    };
    useIsomorphicLayoutEffect(() => {
      if (!follow.current) return;
      follow.current = false;
      const panel = panelRef.current;
      (panel?.querySelector<HTMLElement>(FIRST) ?? panel)?.focus();
    }, [phase]);

    const close = useCallback(
      (restore: boolean) => {
        abort();
        const { snap: last, phase: was } = live.current;
        dismissed.current = last;
        const hadFocus = Boolean(panelRef.current?.contains(document.activeElement));
        setSnap(null);
        setPhase(IDLE);
        setText('');
        setBoxes([]);
        setEngaged(false);
        if (last && restore && (hadFocus || was.name !== 'idle')) restoreSelection(last);
      },
      [abort],
    );

    // Watch the selection. It is read once it settles: after the pointer is up,
    // or a moment after the last change from the keyboard or a touch handle.
    useEffect(() => {
      if (disabled) return;
      let timer: ReturnType<typeof setTimeout> | undefined;
      let pressed = false;
      const read = () => {
        const content = contentRef.current;
        if (!content || pressed) return;
        const now = live.current;
        const active = document.activeElement;
        if (now.phase.name !== 'idle' || now.menuOpen || panelRef.current?.contains(active)) return;
        const next = readSelection(content);
        if (!next?.selection.trim()) {
          dismissed.current = null;
          if (now.snap) setSnap(null);
          return;
        }
        const same = (a: AiSelectionSnapshot | null) =>
          a?.element === next.element &&
          a.start === next.start &&
          a.end === next.end &&
          a.text === next.text;
        if (same(dismissed.current) || same(now.snap)) return;
        dismissed.current = null;
        setText('');
        setSnap(next);
      };
      const settle = (wait: number) => {
        clearTimeout(timer);
        timer = setTimeout(read, wait);
      };
      const onChange = () => settle(280);
      const onDown = (e: PointerEvent) => {
        if (panelRef.current?.contains(e.target as Node)) return;
        pressed = e.pointerType === 'mouse';
      };
      const onUp = () => {
        pressed = false;
        settle(20);
      };
      document.addEventListener('selectionchange', onChange);
      // Fields report their own selection with `select` in browsers that do not on the document.
      document.addEventListener('select', onChange, true);
      document.addEventListener('pointerdown', onDown, true);
      document.addEventListener('pointerup', onUp, true);
      document.addEventListener('pointercancel', onUp, true);
      return () => {
        clearTimeout(timer);
        document.removeEventListener('selectionchange', onChange);
        document.removeEventListener('select', onChange, true);
        document.removeEventListener('pointerdown', onDown, true);
        document.removeEventListener('pointerup', onUp, true);
        document.removeEventListener('pointercancel', onUp, true);
      };
    }, [disabled]);

    useEffect(() => {
      const content = contentRef.current;
      if (!content || !defaultSelection) return;
      const field = content.querySelector('textarea, input');
      const element = isTextField(field) ? field : content;
      const all = isTextField(element) ? element.value : (element.textContent ?? '');
      const { start, end } = defaultSelection;
      setSnap({
        source: element === content ? 'content' : 'field',
        element,
        text: all,
        start,
        end,
        selection: all.slice(start, end),
      });
      setEngaged(true);
      // eslint-disable-next-line react-hooks/exhaustive-deps -- where it starts, not where it stays.
    }, []);

    // Tab goes from the selected text into the bar, as if the bar came next on the page.
    useEffect(() => {
      if (!open || staged) return;
      const onKey = (e: KeyboardEvent) => {
        if (e.key !== 'Tab' || e.shiftKey || e.altKey || e.ctrlKey || e.metaKey) return;
        const panel = panelRef.current;
        const active = document.activeElement;
        if (!panel || panel.contains(active) || live.current.menuOpen) return;
        if (active && active !== document.body && !contentRef.current?.contains(active)) return;
        e.preventDefault();
        (panel.querySelector<HTMLElement>(FIRST) ?? panel).focus();
      };
      document.addEventListener('keydown', onKey, true);
      return () => document.removeEventListener('keydown', onKey, true);
    }, [open, staged]);

    // After a change is accepted, typing on puts the bar away.
    useEffect(() => {
      const content = contentRef.current;
      if (phase.name !== 'accepted' || !content) return;
      const onInput = () => close(false);
      content.addEventListener('input', onInput);
      return () => content.removeEventListener('input', onInput);
    }, [phase.name, close]);

    useEffect(() => {
      if (typeof window.matchMedia !== 'function') return;
      const query = window.matchMedia(PHONE);
      const update = () => setDocked(query.matches);
      update();
      query.addEventListener('change', update);
      return () => query.removeEventListener('change', update);
    }, []);
    const atBottom = docked && !staged;
    useKeyboardInset(panelRef, { enabled: atBottom && panelNode !== null });

    // Where the marks go. Measured again when the text reflows or scrolls.
    const measure = useCallback(() => {
      const root = rootRef.current;
      const current = live.current.snap;
      if (!root || !current) return;
      const origin = root.getBoundingClientRect();
      const next = selectionBoxes(current).map((b) => ({
        ...b,
        left: b.left - origin.left,
        top: b.top - origin.top,
      }));
      setBoxes((was) => (sameBoxes(was, next) ? was : next));
    }, []);
    useIsomorphicLayoutEffect(() => {
      if (!open) return;
      measure();
      const root = rootRef.current;
      const observer =
        typeof ResizeObserver === 'function' && root ? new ResizeObserver(measure) : null;
      if (root) observer?.observe(root);
      root?.addEventListener('scroll', measure, true);
      return () => {
        observer?.disconnect();
        root?.removeEventListener('scroll', measure, true);
      };
    }, [open, snap, measure]);

    // The bottom bar must not sit on the selection: move the page up when it would.
    useEffect(() => {
      if (!open || !atBottom || !snap) return;
      const frame = requestAnimationFrame(() => {
        const panel = panelRef.current;
        if (!panel) return;
        const bottom = boundsOf(selectionBoxes(snap), snap.element).bottom;
        const over = bottom + 12 - panel.getBoundingClientRect().top;
        if (over > 0) window.scrollBy({ top: over });
      });
      return () => cancelAnimationFrame(frame);
    }, [open, atBottom, snap, phase.name, panelNode]);

    // Say that the bar is there; it is outside the reading order of the text.
    useEffect(() => {
      if (snap && phase.name === 'idle') setAnnouncement(m.announceOpen);
      if (phase.name === 'answer' || phase.name === 'proposal') setAnnouncement(m.announceReady);
      if (phase.name === 'accepted') setAnnouncement(m.accepted);
      if (phase.name === 'working') setAnnouncement(m.working(phase.ask.label));
      // eslint-disable-next-line react-hooks/exhaustive-deps -- once per phase, not per render.
    }, [snap, phase]);

    const run = async (ask: Ask) => {
      if (!snap) return;
      abort();
      const mine = new AbortController();
      controller.current = mine;
      show({ name: 'working', ask });
      try {
        const { text: whole, selection, start, end, source, element } = snap;
        const given = await onRequest(
          { text: whole, selection, start, end, instruction: ask.instruction, action: ask.action },
          mine.signal,
        );
        if (mine.signal.aborted) return;
        controller.current = null;
        const result =
          typeof given !== 'string'
            ? given
            : ask.action?.kind === 'answer'
              ? { answer: given }
              : { replacement: given };
        if ('answer' in result) show({ name: 'answer', ask, text: result.answer });
        else if (result.replacement === selection) show({ name: 'answer', ask, text: m.same });
        else {
          const after = result.replacement;
          show({
            name: 'proposal',
            ask,
            change: {
              source,
              element,
              text: whole,
              start,
              end,
              before: selection,
              after,
              result: whole.slice(0, start) + after + whole.slice(end),
              instruction: ask.instruction,
            },
          });
        }
      } catch (error) {
        if (mine.signal.aborted) return;
        controller.current = null;
        show({ name: 'failed', ask, text: m.failed });
        onError?.(error);
      }
    };

    const choose = (action: AiSelectionAction) =>
      void run({ label: action.label, instruction: action.instruction ?? action.label, action });

    const submit = (event: FormEvent) => {
      event.preventDefault();
      // React bubbles this through the portal: a form around the text must not submit.
      event.stopPropagation();
      const instruction = text.trim();
      if (instruction) void run({ label: m.typed, instruction, action: null });
    };

    const stop = () => {
      abort();
      show(IDLE);
    };

    /** The part of a field the change replaces must still hold the text it was made for. */
    const holds = (element: HTMLElement, start: number, expected: string) =>
      !isTextField(element) || element.value.slice(start, start + expected.length) === expected;

    const accept = (change: AiSelectionChange) => {
      const { element, start, end, before, after } = change;
      if (!holds(element, start, before)) {
        show({ name: 'failed', ask: null, text: m.changed });
        return;
      }
      if (isTextField(element)) replaceInField(element, start, end, after);
      onAccept?.(change);
      setSnap({
        source: change.source,
        element,
        text: change.result,
        start,
        end: start + after.length,
        selection: after,
      });
      show({ name: 'accepted', change });
    };

    const undo = (change: AiSelectionChange) => {
      const { element, start, before, after } = change;
      if (!holds(element, start, after)) {
        show({ name: 'failed', ask: null, text: m.changed });
        return;
      }
      if (isTextField(element)) replaceInField(element, start, start + after.length, before);
      onUndo?.(change);
      close(false);
      dismissed.current = null;
      setAnnouncement(m.undone);
    };

    const reject = (change: AiSelectionChange) => {
      onReject?.(change);
      close(true);
    };

    const anchor = useRef({
      getBoundingClientRect: (): DOMRect => {
        const current = live.current.snap;
        const element = current?.element ?? rootRef.current;
        if (!element) return new DOMRect();
        return boundsOf(current ? selectionBoxes(current) : [], element);
      },
      get contextElement() {
        return live.current.snap?.element ?? rootRef.current ?? undefined;
      },
    });

    // A press on the bar must not take the selection away from the text.
    const keepSelection = (event: ReactMouseEvent) => {
      if (!(event.target as HTMLElement).closest('input, .mn-ai-selection-actions__result'))
        event.preventDefault();
    };

    const shown = actions.slice(0, visibleActions);
    const others = actions.slice(visibleActions);
    const groups = useMemo(() => {
      const byName = new Map<string, AiSelectionAction[]>();
      for (const action of others)
        byName.set(action.group ?? '', [...(byName.get(action.group ?? '') ?? []), action]);
      return [...byName];
      // eslint-disable-next-line react-hooks/exhaustive-deps -- `others` is a slice of `actions`.
    }, [actions, visibleActions]);

    const writable = snap
      ? snap.source === 'field'
        ? isEditableField(snap.element)
        : Boolean(onAccept)
      : false;
    const marked = open && phase.name !== 'accepted' && (engaged || menuOpen || phase !== IDLE);

    let panel: ReactNode;
    if (phase.name === 'idle') {
      panel = (
        <form className="mn-ai-selection-actions__bar" onSubmit={submit}>
          <input
            data-first=""
            dir="auto"
            className="mn-ai-selection-actions__field"
            aria-label={m.describe}
            placeholder={m.describe}
            enterKeyHint="send"
            autoComplete="off"
            value={text}
            onChange={(e) => setText(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter' && e.nativeEvent.isComposing) e.preventDefault();
            }}
          />
          {text.trim() ? (
            <IconButton
              type="submit"
              size="sm"
              variant="primary"
              label={m.send}
              icon={<SendGlyph />}
            />
          ) : (
            <div className="mn-ai-selection-actions__quick">
              {shown.map((action) => (
                <Button
                  key={action.id}
                  size="sm"
                  variant="ghost"
                  leadingIcon={action.icon}
                  onClick={() => choose(action)}
                >
                  {action.label}
                </Button>
              ))}
              {others.length ? (
                <DropdownMenu modal={false} open={menuOpen} onOpenChange={setMenuOpen}>
                  <DropdownMenuTrigger asChild>
                    <IconButton size="sm" variant="ghost" label={m.more} icon={<MoreGlyph />} />
                  </DropdownMenuTrigger>
                  <DropdownMenuContent
                    align="end"
                    collisionPadding={8}
                    className="mn-ai-selection-actions__menu"
                    data-docked={atBottom || undefined}
                  >
                    {groups.map(([group, list], i) => (
                      <Fragment key={group}>
                        {i > 0 ? <DropdownMenuSeparator /> : null}
                        {group ? <DropdownMenuLabel>{group}</DropdownMenuLabel> : null}
                        {list.map((action) => (
                          <DropdownMenuItem
                            key={action.id}
                            icon={action.icon}
                            onSelect={() => choose(action)}
                          >
                            {action.label}
                          </DropdownMenuItem>
                        ))}
                      </Fragment>
                    ))}
                  </DropdownMenuContent>
                </DropdownMenu>
              ) : null}
            </div>
          )}
        </form>
      );
    } else if (phase.name === 'working') {
      panel = (
        <div className="mn-ai-selection-actions__bar">
          <span className="mn-ai-selection-actions__note">
            <Spinner size="sm" />
            {m.working(phase.ask.label)}
          </span>
          <Button data-first="" size="sm" variant="ghost" onClick={stop}>
            {m.stop}
          </Button>
        </div>
      );
    } else if (phase.name === 'failed') {
      const { ask } = phase;
      panel = (
        <div className="mn-ai-selection-actions__bar">
          <span className="mn-ai-selection-actions__note" role="alert" data-tone="danger">
            <ErrorGlyph />
            {phase.text}
          </span>
          {ask ? (
            <Button data-first="" size="sm" variant="secondary" onClick={() => void run(ask)}>
              {m.retry}
            </Button>
          ) : null}
          <IconButton
            data-first={ask ? undefined : ''}
            size="sm"
            variant="ghost"
            label={m.dismiss}
            icon={<CloseGlyph />}
            onClick={() => close(true)}
          />
        </div>
      );
    } else if (phase.name === 'accepted') {
      const { change } = phase;
      panel = (
        <div className="mn-ai-selection-actions__bar">
          <span className="mn-ai-selection-actions__note" data-tone="success">
            <SuccessGlyph />
            {m.accepted}
          </span>
          {change.source === 'field' || onUndo ? (
            <Button data-first="" size="sm" variant="ghost" onClick={() => undo(change)}>
              {m.undo}
            </Button>
          ) : null}
        </div>
      );
    } else {
      const proposal = phase.name === 'proposal' ? phase.change : null;
      const { ask } = phase;
      const words = phase.name === 'answer' ? phase.text : phase.change.after;
      panel = (
        <div className="mn-ai-selection-actions__result">
          {/* A long result scrolls inside the panel, so the keyboard needs a stop on it. */}
          {/* eslint-disable jsx-a11y/no-noninteractive-tabindex */}
          <div
            role="group"
            tabIndex={0}
            aria-label={proposal ? m.proposal : ask.label}
            className="mn-ai-selection-actions__text"
            dir="auto"
          >
            {proposal ? (
              <AiInlineDiff
                aria-label={m.proposal}
                showNavigation={false}
                className="mn-ai-selection-actions__diff"
                segments={diffWords(proposal.before, proposal.after)}
              />
            ) : (
              words
            )}
          </div>
          {/* eslint-enable jsx-a11y/no-noninteractive-tabindex */}
          <div className="mn-ai-selection-actions__actions">
            {proposal && writable ? (
              <>
                <Button size="sm" variant="ghost" onClick={() => void run(ask)}>
                  {m.retry}
                </Button>
                <Button
                  size="sm"
                  variant="ghost"
                  className="mn-ai-selection-actions__end"
                  onClick={() => reject(proposal)}
                >
                  {m.reject}
                </Button>
                <Button size="sm" variant="primary" onClick={() => accept(proposal)}>
                  {m.accept}
                </Button>
              </>
            ) : (
              <>
                <CopyButton
                  size="sm"
                  variant="ghost"
                  className="mn-ai-selection-actions__end"
                  value={words}
                  label={m.copy}
                  copiedLabel={m.copied}
                />
                <Button size="sm" variant="secondary" onClick={() => close(true)}>
                  {m.done}
                </Button>
              </>
            )}
          </div>
        </div>
      );
    }

    return (
      <div
        ref={setRoot}
        {...rest}
        className={cx('mn-ai-selection-actions', className)}
        data-status={open ? phase.name : undefined}
        data-marked={marked || undefined}
      >
        <div ref={contentRef} className="mn-ai-selection-actions__content">
          {children}
        </div>
        {marked ? (
          <div className="mn-ai-selection-actions__marks" aria-hidden>
            {boxes.map((b, i) => (
              <span
                key={i}
                style={{
                  // Measured from the physical left, whichever way the text runs.
                  left: b.left,
                  top: b.top,
                  width: b.width,
                  height: b.height,
                }}
              />
            ))}
          </div>
        ) : null}
        <Popover
          open={open}
          onOpenChange={(next) => {
            if (!next) close(true);
          }}
        >
          <PopoverAnchor virtualRef={anchor} />
          <PopoverContent
            ref={setPanel}
            id={`${id}-panel`}
            aria-label={m.label}
            tabIndex={-1}
            side="bottom"
            align="center"
            sideOffset={8}
            collisionPadding={8}
            hideWhenDetached={!atBottom && boxes.length > 0 && phase.name === 'idle'}
            className="mn-ai-selection-actions__panel"
            data-status={phase.name}
            data-docked={atBottom || undefined}
            onMouseDown={keepSelection}
            onFocus={() => setEngaged(true)}
            onBlur={(e) => {
              if (!e.currentTarget.contains(e.relatedTarget)) setEngaged(false);
            }}
            onOpenAutoFocus={(e) => e.preventDefault()}
            onCloseAutoFocus={(e) => e.preventDefault()}
            onFocusOutside={(e) => e.preventDefault()}
            onPointerDownOutside={(e) => {
              // A stray press must not throw away work in progress or a suggestion.
              if (phase.name === 'working' || phase.name === 'proposal') e.preventDefault();
            }}
          >
            <div key={phase.name} className="mn-ai-selection-actions__phase">
              {panel}
            </div>
          </PopoverContent>
        </Popover>
        <span role="status" className="mn-visually-hidden">
          {announcement}
        </span>
      </div>
    );
  },
);
