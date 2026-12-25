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
import { useComposedRef } from '../../../internal/compose-refs.js';
import { cx } from '../../../internal/cx.js';
import {
  CheckGlyph,
  ChevronDownGlyph,
  DashGlyph,
  PencilGlyph,
  PlusGlyph,
  WarningGlyph,
} from '../../../internal/icons.js';
import { useControllable } from '../../../internal/use-controllable.js';
import { Button } from '../../actions/button/index.js';
import { Checkbox } from '../../forms/checkbox/index.js';

/** The value of a cell. `null` is an empty cell. */
export type AiTableChangeValue = string | number | null;

/** What the assistant proposes for a row. `unchanged` rows are shown for context only. */
export type AiTableChangeKind = 'add' | 'remove' | 'edit' | 'unchanged';

/** One column of the table. */
export interface AiTableChangesColumn {
  /** The key of the column in `values` and `changes`. */
  id: string;
  /** The column's name. */
  header: string;
  /** `end` lines up numbers and amounts. Default `start`. */
  align?: 'start' | 'end' | undefined;
  /** Writes a value as text, e.g. an amount with its currency. Default: the value as it is. */
  format?: ((value: string | number) => string) | undefined;
}

/** One row of the proposal. */
export interface AiTableChangeRow {
  id: string;
  kind: AiTableChangeKind;
  /** The row as it is now; for `add`, the row to be added. Keyed by column id. */
  values: Readonly<Record<string, AiTableChangeValue>>;
  /** For `edit`: the new values, only for the cells that change. */
  changes?: Readonly<Record<string, AiTableChangeValue>> | undefined;
  /** Names the row for screen readers. Default: the text of its first cell. */
  name?: string | undefined;
  /** Why the assistant proposes this, shown when the person asks. */
  reason?: string | undefined;
  /** After applying: what happened to this row. Default `applied` for every row that was included. */
  result?: 'applied' | 'failed' | undefined;
  /** For a failed row: what went wrong, in plain words. */
  error?: string | undefined;
}

/**
 * `review`: the person picks rows. `applying`: the picked changes are being
 * made. `applied`: all of them were made. `partial`: some rows failed (see
 * `result` on each row). `undone`: the changes were taken back.
 */
export type AiTableChangesState = 'review' | 'applying' | 'applied' | 'partial' | 'undone';

/** Every visible and assistive-technology string. English defaults. */
export interface AiTableChangesMessages {
  /** Title of the card. Default "Suggested changes". */
  title: string;
  /** Header of the column that says what happens to a row. Default "Change". */
  change: string;
  /** What happens to a row, in one word. */
  kinds: Record<Exclude<AiTableChangeKind, 'unchanged'>, string>;
  /** Shown on a row the person left out. Default "Left out". */
  leftOut: string;
  applied: string;
  failed: string;
  /** Name of the checkbox of a row, e.g. "Remove: Norvale Paper". */
  include: (kind: string, name: string) => string;
  /** Name of the checkbox in the header. Default "Include all changes". */
  includeAll: string;
  /** Visible label of that checkbox when rows are stacked. Default "All". */
  all: string;
  /** Button that shows the reason of a row. Default "Why". */
  why: string;
  /** Its accessible name, e.g. "Why: Norvale Paper". */
  whyFor: (name: string) => string;
  /** Read before an old and a new value. */
  before: string;
  after: string;
  /** Shown for an empty cell inside a change. Default "Empty". */
  empty: string;
  /** The line under the table, from the rows that are included. */
  summary: (count: { add: number; remove: number; edit: number }) => string;
  /** Shown instead when no row is included. Default "Nothing selected". */
  noneSelected: string;
  /** The one main button, e.g. "Apply 3 changes". */
  apply: (count: number) => string;
  /** The same button while it works. */
  applying: (count: number) => string;
  /** Default "Discard". */
  discard: string;
  undo: string;
  retry: string;
  /** The outcome, e.g. "3 changes applied". */
  appliedCount: (count: number) => string;
  /** The outcome when rows failed, e.g. "2 applied, 1 not applied". */
  partialCount: (applied: number, failed: number) => string;
  undone: string;
  /** Shown when there is nothing to change. */
  noChanges: string;
}

const plural = (n: number, one: string, many: string) => `${n} ${n === 1 ? one : many}`;

export const AI_TABLE_CHANGES_MESSAGES: AiTableChangesMessages = {
  title: 'Suggested changes',
  change: 'Change',
  kinds: { add: 'Add', remove: 'Remove', edit: 'Edit' },
  leftOut: 'Left out',
  applied: 'Applied',
  failed: 'Not applied',
  include: (kind, name) => `${kind}: ${name}`,
  includeAll: 'Include all changes',
  all: 'All',
  why: 'Why',
  whyFor: (name) => `Why: ${name}`,
  before: 'Was ',
  after: ', now ',
  empty: 'Empty',
  summary: ({ add, remove, edit }) =>
    [
      remove ? plural(remove, 'removal', 'removals') : '',
      edit ? plural(edit, 'edit', 'edits') : '',
      add ? plural(add, 'addition', 'additions') : '',
    ]
      .filter(Boolean)
      .join(' · '),
  noneSelected: 'Nothing selected',
  apply: (n) => (n === 0 ? 'Apply changes' : `Apply ${plural(n, 'change', 'changes')}`),
  applying: (n) => `Applying ${plural(n, 'change', 'changes')}`,
  discard: 'Discard',
  undo: 'Undo',
  retry: 'Try again',
  appliedCount: (n) => `${plural(n, 'change', 'changes')} applied`,
  partialCount: (applied, failed) => `${applied} applied, ${failed} not applied`,
  undone: 'Changes undone',
  noChanges: 'Nothing to change',
};

export interface AiTableChangesProps extends Omit<
  HTMLAttributes<HTMLDivElement>,
  'children' | 'title'
> {
  /** The table's columns. The first one names each row. */
  columns: readonly AiTableChangesColumn[];
  /** The rows in table order: what changes, and any unchanged rows that give context. */
  rows: readonly AiTableChangeRow[];
  /** Replaces the title "Suggested changes". */
  title?: ReactNode;
  /** Where the proposal stands. Default `review`. Exposed as `data-state`. */
  state?: AiTableChangesState | undefined;
  /** Controlled ids of the rows to include. */
  selected?: readonly string[] | undefined;
  /** Uncontrolled initial ids. Default: every changed row. */
  defaultSelected?: readonly string[] | undefined;
  /** Called with the included ids, in row order, when the person changes them. */
  onSelectedChange?: ((ids: string[]) => void) | undefined;
  /**
   * Called with the ids to apply: the included rows, or after a partial
   * failure the rows that failed. Nothing changes until the person presses it.
   */
  onApply: (ids: string[]) => void;
  /** Takes applied changes back. Shows Undo once changes were applied. */
  onUndo?: (() => void) | undefined;
  /** Drops the whole proposal. Shows Discard while reviewing. */
  onDiscard?: (() => void) | undefined;
  /** Replaces any of the English strings. `kinds` merges per key. */
  messages?:
    | (Partial<Omit<AiTableChangesMessages, 'kinds'>> & {
        kinds?: Partial<AiTableChangesMessages['kinds']> | undefined;
      })
    | undefined;
}

const KIND_ICON = { add: PlusGlyph, remove: DashGlyph, edit: PencilGlyph } as const;

/**
 * Changes the assistant proposes to a table: rows to add, rows to remove and
 * single cells to edit, each with its old and new value. The person includes
 * or leaves out each row and applies the rest with one button; nothing
 * changes before that. Rows say what happens in words, give a reason on
 * request, and stack into a list where the card is narrow.
 */
export const AiTableChanges = forwardRef<HTMLDivElement, AiTableChangesProps>(
  function AiTableChanges(
    {
      columns,
      rows,
      title,
      state = 'review',
      selected: selectedProp,
      defaultSelected,
      onSelectedChange,
      onApply,
      onUndo,
      onDiscard,
      messages: messagesProp,
      className,
      ...rest
    },
    ref,
  ) {
    const m: AiTableChangesMessages = {
      ...AI_TABLE_CHANGES_MESSAGES,
      ...messagesProp,
      kinds: { ...AI_TABLE_CHANGES_MESSAGES.kinds, ...messagesProp?.kinds },
    };
    const id = useId();
    const titleId = `${id}-title`;
    const rootRef = useRef<HTMLDivElement | null>(null);
    const setRoot = useComposedRef(rootRef, ref);

    const changed = rows.filter((r) => r.kind !== 'unchanged');
    const [picked, setPicked] = useControllable<readonly string[]>(
      selectedProp,
      defaultSelected ?? changed.map((r) => r.id),
      onSelectedChange as ((ids: readonly string[]) => void) | undefined,
    );
    // Row order, and only rows that are still there.
    const included = changed.filter((r) => picked.includes(r.id));
    const isIncluded = (row: AiTableChangeRow) => picked.includes(row.id);
    const setIncluded = (ids: ReadonlySet<string>) =>
      setPicked(changed.filter((r) => ids.has(r.id)).map((r) => r.id));

    const [openReasons, setOpenReasons] = useState<ReadonlySet<string>>(() => new Set());
    const toggleReason = (rowId: string) =>
      setOpenReasons((open) => {
        const next = new Set(open);
        if (!next.delete(rowId)) next.add(rowId);
        return next;
      });

    const reviewing = state === 'review' || state === 'undone';
    const finished = state === 'applied' || state === 'partial';
    const failed = state === 'partial' ? included.filter((r) => r.result === 'failed') : [];
    const count = { add: 0, remove: 0, edit: 0 };
    for (const r of included) if (r.kind !== 'unchanged') count[r.kind] += 1;
    // After a partial failure only the rows that failed are tried again.
    const working = included.filter((r) => r.result !== 'applied').length;

    // The button that was pressed goes away when the state changes, maybe much later:
    // keep focus in the card instead of dropping it on the page.
    const pressed = useRef<Element | null>(null);
    useEffect(() => {
      const button = pressed.current;
      if (!button) return;
      const active = document.activeElement;
      if (button.isConnected) {
        if (active !== button) pressed.current = null;
        return;
      }
      pressed.current = null;
      if (!active || active === document.body) rootRef.current?.focus();
    });

    // Say how it went once it is over; the first render says nothing.
    const [announcement, setAnnouncement] = useState('');
    const seen = useRef(state);
    useEffect(() => {
      if (seen.current === state) return;
      seen.current = state;
      setAnnouncement(
        state === 'applying'
          ? m.applying(working)
          : state === 'applied'
            ? m.appliedCount(included.length)
            : state === 'partial'
              ? m.partialCount(included.length - failed.length, failed.length)
              : state === 'undone'
                ? m.undone
                : '',
      );
      // eslint-disable-next-line react-hooks/exhaustive-deps -- once per state.
    }, [state]);

    const text = (column: AiTableChangesColumn, value: AiTableChangeValue | undefined) =>
      value === null || value === undefined || value === ''
        ? ''
        : column.format
          ? column.format(value)
          : String(value);
    const first = columns[0];
    const nameOf = (row: AiTableChangeRow) =>
      row.name ?? ((first ? text(first, row.values[first.id]) : '') || row.id);

    const cell = (row: AiTableChangeRow, column: AiTableChangesColumn) => {
      const now = text(column, row.values[column.id]);
      const edited =
        row.kind === 'edit' && row.changes !== undefined && Object.hasOwn(row.changes, column.id);
      if (edited) {
        return (
          <span className="mn-ai-table-changes__edit">
            <del className="mn-ai-table-changes__old">
              <span className="mn-visually-hidden">{m.before}</span>
              <bdi>{now || m.empty}</bdi>
            </del>
            <ins className="mn-ai-table-changes__new">
              <span className="mn-visually-hidden">{m.after}</span>
              <bdi>{text(column, row.changes?.[column.id]) || m.empty}</bdi>
            </ins>
          </span>
        );
      }
      return row.kind === 'remove' && now ? (
        <del className="mn-ai-table-changes__old">
          <bdi>{now}</bdi>
        </del>
      ) : (
        <bdi>{now}</bdi>
      );
    };

    /** What happens to the row, or what did: a word and its icon. */
    const outcome = (row: AiTableChangeRow) => {
      if (row.kind === 'unchanged') return null;
      let tone: string = row.kind;
      let label = m.kinds[row.kind];
      let Icon: typeof CheckGlyph = KIND_ICON[row.kind];
      if (!isIncluded(row)) {
        tone = 'left-out';
        if (finished) {
          label = m.leftOut;
          Icon = DashGlyph;
        }
      } else if (finished || (state === 'applying' && row.result === 'applied')) {
        const ok = row.result !== 'failed';
        tone = ok ? 'applied' : 'failed';
        label = ok ? m.applied : m.failed;
        Icon = ok ? CheckGlyph : WarningGlyph;
      }
      const icon = (
        <span className="mn-ai-table-changes__outcome-icon" data-tone={tone} aria-hidden>
          <Icon />
        </span>
      );
      return { icon, label };
    };

    const all = changed.length > 0 && included.length === changed.length;
    const anyReason = changed.some((r) => r.reason);
    const span = columns.length + 2 + (anyReason ? 1 : 0);

    return (
      <div
        role="group"
        aria-labelledby={titleId}
        aria-busy={state === 'applying' || undefined}
        tabIndex={-1}
        {...rest}
        ref={setRoot}
        className={cx('mn-ai-table-changes', className)}
        data-state={state}
      >
        <p id={titleId} className="mn-ai-table-changes__title" dir="auto">
          {title ?? m.title}
        </p>

        {changed.length === 0 ? (
          <p className="mn-ai-table-changes__none">{m.noChanges}</p>
        ) : (
          <>
            {/* Roles are written out: the stacked layout changes `display`, which drops them. */}
            <div className="mn-ai-table-changes__scroll">
              {/* eslint-disable jsx-a11y/no-redundant-roles, jsx-a11y/no-interactive-element-to-noninteractive-role */}
              <table role="table" aria-labelledby={titleId} className="mn-ai-table-changes__table">
                <thead role="rowgroup">
                  <tr
                    role="row"
                    className="mn-ai-table-changes__head"
                    data-finished={finished || undefined}
                  >
                    <th role="columnheader" scope="col" className="mn-ai-table-changes__pick">
                      {finished ? (
                        <span className="mn-visually-hidden">{m.change}</span>
                      ) : (
                        <>
                          <Checkbox
                            aria-label={m.includeAll}
                            disabled={!reviewing}
                            checked={all ? true : included.length > 0 ? 'indeterminate' : false}
                            onCheckedChange={() =>
                              setIncluded(all ? new Set() : new Set(changed.map((r) => r.id)))
                            }
                          />
                          <span className="mn-ai-table-changes__all" aria-hidden>
                            {m.all}
                          </span>
                        </>
                      )}
                    </th>
                    {columns.map((c) => (
                      <th key={c.id} role="columnheader" scope="col" data-align={c.align}>
                        {c.header}
                      </th>
                    ))}
                    <th role="columnheader" scope="col">
                      {m.change}
                    </th>
                    {anyReason ? (
                      <th role="columnheader" scope="col">
                        <span className="mn-visually-hidden">{m.why}</span>
                      </th>
                    ) : null}
                  </tr>
                </thead>
                <tbody role="rowgroup">
                  {rows.map((row, r) => {
                    const name = nameOf(row);
                    const what = outcome(row);
                    const noteId = `${id}-note-${r}`;
                    const rowFailed = finished && isIncluded(row) && row.result === 'failed';
                    const showReason = Boolean(row.reason) && openReasons.has(row.id);
                    const showError = rowFailed && Boolean(row.error);
                    const isChange = row.kind !== 'unchanged';
                    return [
                      <tr
                        key={row.id}
                        role="row"
                        className="mn-ai-table-changes__row"
                        data-kind={row.kind}
                        data-included={isChange ? isIncluded(row) : undefined}
                        data-noted={showReason || showError || undefined}
                      >
                        <td role="cell" className="mn-ai-table-changes__pick">
                          {finished ? (
                            what?.icon
                          ) : row.kind !== 'unchanged' ? (
                            <Checkbox
                              aria-label={m.include(m.kinds[row.kind], name)}
                              disabled={!reviewing}
                              checked={isIncluded(row)}
                              onCheckedChange={(next) => {
                                const ids = new Set(picked);
                                if (next === true) ids.add(row.id);
                                else ids.delete(row.id);
                                setIncluded(ids);
                              }}
                            />
                          ) : null}
                        </td>
                        {columns.map((c, i) =>
                          i === 0 ? (
                            <th
                              key={c.id}
                              role="rowheader"
                              scope="row"
                              className="mn-ai-table-changes__name"
                              data-align={c.align}
                            >
                              {cell(row, c)}
                            </th>
                          ) : (
                            <td
                              key={c.id}
                              role="cell"
                              className="mn-ai-table-changes__cell"
                              data-align={c.align}
                            >
                              <span className="mn-ai-table-changes__label" aria-hidden>
                                {c.header}
                              </span>
                              {cell(row, c)}
                            </td>
                          ),
                        )}
                        <td role="cell" className="mn-ai-table-changes__change">
                          {what ? (
                            <span className="mn-ai-table-changes__outcome">
                              {finished ? null : what.icon}
                              {what.label}
                            </span>
                          ) : null}
                        </td>
                        {anyReason ? (
                          <td role="cell" className="mn-ai-table-changes__why">
                            {row.reason ? (
                              <Button
                                size="xs"
                                variant="ghost"
                                aria-label={m.whyFor(name)}
                                aria-expanded={showReason}
                                aria-controls={showReason ? noteId : undefined}
                                trailingIcon={<ChevronDownGlyph />}
                                onClick={() => toggleReason(row.id)}
                              >
                                {m.why}
                              </Button>
                            ) : null}
                          </td>
                        ) : null}
                      </tr>,
                      showReason || showError ? (
                        <tr
                          key={`${row.id}-note`}
                          id={noteId}
                          role="row"
                          className="mn-ai-table-changes__note"
                        >
                          <td role="cell" colSpan={span}>
                            {showError ? <p dir="auto">{row.error}</p> : null}
                            {showReason ? <p dir="auto">{row.reason}</p> : null}
                          </td>
                        </tr>
                      ) : null,
                    ];
                  })}
                </tbody>
              </table>
              {/* eslint-enable jsx-a11y/no-redundant-roles, jsx-a11y/no-interactive-element-to-noninteractive-role */}
            </div>

            <div className="mn-ai-table-changes__footer">
              <p className="mn-ai-table-changes__summary" data-state={state}>
                {finished ? (
                  <>
                    <span className="mn-ai-table-changes__summary-icon" aria-hidden>
                      {failed.length ? <WarningGlyph /> : <CheckGlyph />}
                    </span>
                    {failed.length
                      ? m.partialCount(included.length - failed.length, failed.length)
                      : m.appliedCount(included.length)}
                  </>
                ) : state === 'undone' ? (
                  m.undone
                ) : included.length === 0 ? (
                  m.noneSelected
                ) : (
                  m.summary(count)
                )}
              </p>
              <div className="mn-ai-table-changes__actions">
                {reviewing && onDiscard ? (
                  <Button size="sm" variant="ghost" onClick={onDiscard}>
                    {m.discard}
                  </Button>
                ) : null}
                {finished && onUndo && included.length > failed.length ? (
                  <Button
                    size="sm"
                    variant={failed.length ? 'ghost' : 'secondary'}
                    onClick={(e) => {
                      pressed.current = e.currentTarget;
                      onUndo();
                    }}
                  >
                    {m.undo}
                  </Button>
                ) : null}
                {!finished ? (
                  <Button
                    size="sm"
                    variant="primary"
                    loading={state === 'applying'}
                    disabled={included.length === 0}
                    onClick={(e) => {
                      pressed.current = e.currentTarget;
                      onApply(included.map((r) => r.id));
                    }}
                  >
                    {state === 'applying' ? m.applying(working) : m.apply(included.length)}
                  </Button>
                ) : failed.length ? (
                  <Button
                    size="sm"
                    variant="primary"
                    onClick={(e) => {
                      pressed.current = e.currentTarget;
                      onApply(failed.map((r) => r.id));
                    }}
                  >
                    {m.retry}
                  </Button>
                ) : null}
              </div>
            </div>
          </>
        )}
        <span role="status" className="mn-visually-hidden">
          {announcement}
        </span>
      </div>
    );
  },
);
