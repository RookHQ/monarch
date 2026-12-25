@file:OptIn(ExperimentalMonarchApi::class)

package dev.monarchui.components.intelligence.aitablechanges

import androidx.annotation.StringRes
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.BoxWithConstraints
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.FlowRow
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.width
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.saveable.rememberSaveable
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.res.pluralStringResource
import androidx.compose.ui.res.stringResource
import androidx.compose.ui.semantics.LiveRegionMode
import androidx.compose.ui.semantics.clearAndSetSemantics
import androidx.compose.ui.semantics.contentDescription
import androidx.compose.ui.semantics.heading
import androidx.compose.ui.semantics.isTraversalGroup
import androidx.compose.ui.semantics.liveRegion
import androidx.compose.ui.semantics.semantics
import androidx.compose.ui.semantics.stateDescription
import androidx.compose.ui.state.ToggleableState
import androidx.compose.ui.text.TextStyle
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextAlign
import androidx.compose.ui.text.style.TextDecoration
import dev.monarchui.ExperimentalMonarchApi
import dev.monarchui.R
import dev.monarchui.components.actions.button.MonarchButton
import dev.monarchui.components.actions.button.MonarchButtonSize
import dev.monarchui.components.actions.button.MonarchButtonVariant
import dev.monarchui.components.datadisplay.card.MonarchCard
import dev.monarchui.components.forms.checkbox.MonarchCheckbox
import dev.monarchui.components.intelligence.aitablechanges.MonarchAiTableChangesTokens.Mark
import dev.monarchui.components.layout.divider.MonarchDivider
import dev.monarchui.components.layout.divider.MonarchDividerVariant
import dev.monarchui.foundation.icon.MonarchIcon
import dev.monarchui.foundation.icon.MonarchIconSize
import dev.monarchui.internal.MonarchGlyphs
import dev.monarchui.internal.monarchString
import dev.monarchui.theme.MonarchTheme

/**
 * Changes the assistant proposes to a table: rows to add, rows to remove and
 * single cells to edit, with old and new values. The person includes or leaves
 * out each row and applies the rest with one button; nothing changes before
 * that. Rows say what happens in words, give a reason on request, and are a
 * stacked list on a narrow card and a table on a wide one.
 *
 * @param columns the columns; the first one names each row.
 * @param rows the rows in table order: what changes, and unchanged rows for context.
 * @param onApply called with the ids to apply: the included rows, or the failed rows after a partial failure.
 * @param modifier the modifier of the card.
 * @param title replaces "Suggested changes".
 * @param state where the proposal stands.
 * @param selected the ids to include, when the app controls them.
 * @param onSelectedChange called with the included ids, in row order.
 * @param onUndo takes applied changes back; shows Undo once changes were applied.
 * @param onDiscard drops the proposal; shows Discard while reviewing.
 * @param labels replacements for the built-in strings.
 */
@ExperimentalMonarchApi
@Composable
public fun MonarchAiTableChanges(
    columns: List<MonarchAiTableChangesColumn>,
    rows: List<MonarchAiTableChangeRow>,
    onApply: (ids: List<String>) -> Unit,
    modifier: Modifier = Modifier,
    title: String? = null,
    state: MonarchAiTableChangesState = MonarchAiTableChangesState.Review,
    selected: List<String>? = null,
    onSelectedChange: ((List<String>) -> Unit)? = null,
    onUndo: (() -> Unit)? = null,
    onDiscard: (() -> Unit)? = null,
    labels: MonarchAiTableChangesLabels = MonarchAiTableChangesLabels(),
) {
    val changed = MonarchAiTableChangesTokens.changed(rows)
    // An ArrayList is what saved state takes; it is replaced, never changed in place.
    @Suppress("MutableCollectionMutableState")
    var own by rememberSaveable { mutableStateOf(ArrayList(changed.map { it.id })) }
    val picked = selected ?: own
    val included = changed.filter { it.id in picked }
    val include: (Set<String>) -> Unit = { ids ->
        val ordered = changed.filter { it.id in ids }.map { it.id }
        if (selected == null) own = ArrayList(ordered)
        onSelectedChange?.invoke(ordered)
    }
    MonarchCard(modifier = modifier.semantics { isTraversalGroup = true }) {
        Column(
            modifier = Modifier.fillMaxWidth(),
            verticalArrangement = Arrangement.spacedBy(MonarchAiTableChangesTokens.SectionGap),
        ) {
            Text(
                text = title ?: monarchString(labels.title, R.string.monarch_aitablechanges_title),
                modifier = Modifier.semantics { heading() },
                style = MonarchTheme.typography.subheading,
                color = MonarchTheme.colors.textDefault,
            )
            if (changed.isEmpty()) {
                Text(
                    text = monarchString(labels.noChanges, R.string.monarch_aitablechanges_none),
                    style = MonarchTheme.typography.body,
                    color = MonarchTheme.colors.textMuted,
                )
            } else {
                BoxWithConstraints(Modifier.fillMaxWidth()) {
                    val wide = maxWidth >= MonarchAiTableChangesTokens.WideWidth
                    Column(Modifier.fillMaxWidth()) {
                        if (!MonarchAiTableChangesTokens.finished(state)) {
                            AllRow(columns, wide, included.size, changed, state, labels, include)
                        } else if (wide) {
                            HeaderRow(columns)
                        }
                        rows.forEach { row ->
                            MonarchDivider(variant = MonarchDividerVariant.Subtle)
                            ChangeRow(row, columns, wide, row.id in picked, state, labels) { on ->
                                include(if (on) picked.toSet() + row.id else picked.toSet() - row.id)
                            }
                        }
                        MonarchDivider(variant = MonarchDividerVariant.Subtle)
                    }
                }
                Footer(included, state, labels, onApply, onUndo, onDiscard)
            }
        }
    }
}

@Composable
private fun AllRow(
    columns: List<MonarchAiTableChangesColumn>,
    wide: Boolean,
    count: Int,
    changed: List<MonarchAiTableChangeRow>,
    state: MonarchAiTableChangesState,
    labels: MonarchAiTableChangesLabels,
    include: (Set<String>) -> Unit,
) {
    val name = monarchString(labels.includeAll, R.string.monarch_aitablechanges_include_all)
    val all = count == changed.size
    Row(verticalAlignment = Alignment.CenterVertically) {
        MonarchCheckbox(
            state = when {
                all -> ToggleableState.On
                count > 0 -> ToggleableState.Indeterminate
                else -> ToggleableState.Off
            },
            onClick = { include(if (all) emptySet() else changed.map { it.id }.toSet()) },
            modifier = Modifier.width(MonarchAiTableChangesTokens.PickWidth).semantics { contentDescription = name },
            enabled = MonarchAiTableChangesTokens.reviewing(state),
        )
        if (wide) {
            HeaderCells(columns)
        } else {
            Text(
                text = monarchString(labels.all, R.string.monarch_aitablechanges_all),
                modifier = Modifier.clearAndSetSemantics {},
                style = MonarchTheme.typography.caption,
                color = MonarchTheme.colors.textMuted,
            )
        }
    }
}

@Composable
private fun HeaderRow(columns: List<MonarchAiTableChangesColumn>) {
    Row(Modifier.padding(start = MonarchAiTableChangesTokens.PickWidth)) { HeaderCells(columns) }
}

@Composable
private fun androidx.compose.foundation.layout.RowScope.HeaderCells(columns: List<MonarchAiTableChangesColumn>) {
    columns.forEach { column ->
        Text(
            text = column.header,
            modifier = Modifier.weight(1f).padding(end = MonarchAiTableChangesTokens.CellGap),
            style = MonarchTheme.typography.caption,
            color = MonarchTheme.colors.textMuted,
            textAlign = if (column.alignEnd) TextAlign.End else TextAlign.Start,
        )
    }
    // Room for the word that says what happens.
    Text(text = "", modifier = Modifier.weight(1f))
}

@Composable
private fun ChangeRow(
    row: MonarchAiTableChangeRow,
    columns: List<MonarchAiTableChangesColumn>,
    wide: Boolean,
    included: Boolean,
    state: MonarchAiTableChangesState,
    labels: MonarchAiTableChangesLabels,
    onInclude: (Boolean) -> Unit,
) {
    val first = columns.firstOrNull()
    val name = row.name ?: first?.let { row.values[it.id] }?.takeIf { it.isNotEmpty() } ?: row.id
    val changes = row.kind != MonarchAiTableChangeKind.Unchanged
    val mark = if (changes) MonarchAiTableChangesTokens.mark(row, included, state) else null
    Column(Modifier.fillMaxWidth().padding(vertical = MonarchAiTableChangesTokens.RowPadding)) {
        Row {
            Pick(row, name, mark, included, state, labels, onInclude)
            if (wide) {
                Row(Modifier.weight(1f).semantics(mergeDescendants = true) {}) {
                    columns.forEach { column ->
                        Cell(
                            row,
                            column,
                            included,
                            bold = column == first,
                            labels,
                            Modifier.weight(1f).padding(end = MonarchAiTableChangesTokens.CellGap),
                        )
                    }
                    Outcome(mark, included, state, labels, Modifier.weight(1f))
                }
            } else {
                Column(
                    modifier = Modifier.weight(1f).semantics(mergeDescendants = true) {},
                    verticalArrangement = Arrangement.spacedBy(MonarchAiTableChangesTokens.TextGap),
                ) {
                    Row(horizontalArrangement = Arrangement.spacedBy(MonarchAiTableChangesTokens.CellGap)) {
                        if (first != null) {
                            Cell(row, first, included, bold = true, labels, Modifier.weight(1f))
                        }
                        Outcome(mark, included, state, labels, Modifier)
                    }
                    columns.drop(1).forEach { column ->
                        Row(horizontalArrangement = Arrangement.spacedBy(MonarchAiTableChangesTokens.CellGap)) {
                            Text(
                                text = column.header,
                                modifier = Modifier.weight(MonarchAiTableChangesTokens.LABEL_WEIGHT),
                                style = MonarchTheme.typography.body,
                                color = MonarchTheme.colors.textMuted,
                            )
                            // Stacked values start under each other, numbers too.
                            Cell(
                                row,
                                column.copy(alignEnd = false),
                                included,
                                bold = false,
                                labels,
                                Modifier.weight(1f - MonarchAiTableChangesTokens.LABEL_WEIGHT),
                            )
                        }
                    }
                }
            }
        }
        Notes(row, name, included, state, labels)
    }
}

@Composable
private fun Pick(
    row: MonarchAiTableChangeRow,
    name: String,
    mark: Mark?,
    included: Boolean,
    state: MonarchAiTableChangesState,
    labels: MonarchAiTableChangesLabels,
    onInclude: (Boolean) -> Unit,
) {
    val width = Modifier.width(MonarchAiTableChangesTokens.PickWidth)
    when {
        mark == null -> Text(text = "", modifier = width)
        MonarchAiTableChangesTokens.finished(state) -> Row(width, horizontalArrangement = Arrangement.Center) {
            MarkIcon(mark, included)
        }
        else -> {
            val kind = kindName(row.kind, labels)
            val spoken = labels.include?.invoke(kind, name)
                ?: stringResource(R.string.monarch_aitablechanges_include, kind, name)
            MonarchCheckbox(
                checked = included,
                onCheckedChange = onInclude,
                modifier = width.semantics { contentDescription = spoken },
                enabled = MonarchAiTableChangesTokens.reviewing(state),
            )
        }
    }
}

/** One cell: an edit shows the old value struck through before the new one, and says "Was …, now …". */
@Composable
private fun Cell(
    row: MonarchAiTableChangeRow,
    column: MonarchAiTableChangesColumn,
    included: Boolean,
    bold: Boolean,
    labels: MonarchAiTableChangesLabels,
    modifier: Modifier,
) {
    val colors = MonarchTheme.colors
    val style = if (bold) MonarchTheme.typography.bodyStrong else MonarchTheme.typography.body
    val quiet = !included || row.kind == MonarchAiTableChangeKind.Unchanged
    val color = if (quiet) colors.textMuted else colors.textDefault
    val now = row.values[column.id].orEmpty()
    if (row.kind == MonarchAiTableChangeKind.Edit && row.changes.containsKey(column.id)) {
        EditedCell(now, row.changes[column.id], included, style, color, labels, modifier)
    } else {
        val struck = row.kind == MonarchAiTableChangeKind.Remove && included
        Text(
            text = now,
            modifier = modifier,
            style = style,
            color = if (struck) colors.textMuted else color,
            textDecoration = if (struck) TextDecoration.LineThrough else null,
            textAlign = if (column.alignEnd) TextAlign.End else TextAlign.Start,
        )
    }
}

@Composable
private fun EditedCell(
    now: String,
    next: String?,
    included: Boolean,
    style: TextStyle,
    color: Color,
    labels: MonarchAiTableChangesLabels,
    modifier: Modifier,
) {
    val colors = MonarchTheme.colors
    val empty = monarchString(labels.empty, R.string.monarch_aitablechanges_empty)
    val before = now.ifEmpty { empty }
    val after = next?.takeIf { it.isNotEmpty() } ?: empty
    val spoken = labels.change?.invoke(before, after)
        ?: stringResource(R.string.monarch_aitablechanges_was_now, before, after)
    FlowRow(
        modifier = modifier.clearAndSetSemantics { contentDescription = spoken },
        horizontalArrangement = Arrangement.spacedBy(MonarchAiTableChangesTokens.CellGap),
    ) {
        // Left out: the new value is the one that will not happen.
        Text(
            text = before,
            style = style,
            color = colors.textMuted,
            textDecoration = if (included) TextDecoration.LineThrough else null,
        )
        Text(
            text = after,
            style = style,
            color = color,
            fontWeight = if (included) FontWeight.SemiBold else null,
            textDecoration = if (included) null else TextDecoration.LineThrough,
        )
    }
}

@Composable
private fun MarkIcon(mark: Mark, included: Boolean) {
    MonarchIcon(
        when (mark) {
            Mark.Add -> MonarchGlyphs.Add
            Mark.Remove, Mark.LeftOut -> MonarchGlyphs.Remove
            Mark.Edit -> MonarchGlyphs.Edit
            Mark.Applied -> MonarchGlyphs.Check
            Mark.Failed -> MonarchGlyphs.Warning
        },
        contentDescription = null,
        size = MonarchIconSize.Sm,
        tint = MonarchAiTableChangesTokens.markColor(mark, included, MonarchTheme.colors),
    )
}

@Composable
private fun Outcome(
    mark: Mark?,
    included: Boolean,
    state: MonarchAiTableChangesState,
    labels: MonarchAiTableChangesLabels,
    modifier: Modifier,
) {
    if (mark == null) {
        Text(text = "", modifier = modifier)
        return
    }
    val word = when (mark) {
        Mark.Add -> kindName(MonarchAiTableChangeKind.Add, labels)
        Mark.Remove -> kindName(MonarchAiTableChangeKind.Remove, labels)
        Mark.Edit -> kindName(MonarchAiTableChangeKind.Edit, labels)
        Mark.LeftOut -> monarchString(labels.leftOut, R.string.monarch_aitablechanges_left_out)
        Mark.Applied -> monarchString(labels.applied, R.string.monarch_aitablechanges_applied)
        Mark.Failed -> monarchString(labels.failed, R.string.monarch_aitablechanges_failed)
    }
    Row(
        modifier = modifier,
        horizontalArrangement = Arrangement.spacedBy(MonarchAiTableChangesTokens.TextGap, Alignment.End),
        verticalAlignment = Alignment.CenterVertically,
    ) {
        if (!MonarchAiTableChangesTokens.finished(state)) MarkIcon(mark, included)
        Text(text = word, style = MonarchTheme.typography.label, color = MonarchTheme.colors.textMuted)
    }
}

@Composable
private fun Notes(
    row: MonarchAiTableChangeRow,
    name: String,
    included: Boolean,
    state: MonarchAiTableChangesState,
    labels: MonarchAiTableChangesLabels,
) {
    var open by rememberSaveable(row.id) { mutableStateOf(false) }
    val failed = MonarchAiTableChangesTokens.finished(state) && included &&
        row.result == MonarchAiTableChangeResult.Failed
    Column(Modifier.padding(start = MonarchAiTableChangesTokens.PickWidth)) {
        if (failed && row.error != null) Note(row.error)
        if (row.reason != null) {
            val spoken = labels.whyFor?.invoke(name) ?: stringResource(R.string.monarch_aitablechanges_why_for, name)
            val expanded = stringResource(
                if (open) R.string.monarch_aitablechanges_open else R.string.monarch_aitablechanges_closed,
            )
            MonarchButton(
                text = monarchString(labels.why, R.string.monarch_aitablechanges_why),
                onClick = { open = !open },
                modifier = Modifier.semantics {
                    contentDescription = spoken
                    stateDescription = expanded
                },
                variant = MonarchButtonVariant.Ghost,
                size = MonarchButtonSize.Sm,
                trailingIcon = {
                    MonarchIcon(
                        if (open) MonarchGlyphs.KeyboardArrowUp else MonarchGlyphs.KeyboardArrowDown,
                        contentDescription = null,
                        size = MonarchIconSize.Sm,
                    )
                },
            )
            if (open) Note(row.reason)
        }
    }
}

@Composable
private fun Note(text: String) {
    Text(text = text, style = MonarchTheme.typography.body, color = MonarchTheme.colors.textMuted)
}

@Composable
private fun kindName(kind: MonarchAiTableChangeKind, labels: MonarchAiTableChangesLabels): String =
    labels.kind?.invoke(kind) ?: stringResource(
        when (kind) {
            MonarchAiTableChangeKind.Add -> R.string.monarch_aitablechanges_add
            MonarchAiTableChangeKind.Remove -> R.string.monarch_aitablechanges_remove
            MonarchAiTableChangeKind.Edit, MonarchAiTableChangeKind.Unchanged -> R.string.monarch_aitablechanges_edit
        },
    )

@Composable
private fun plural(id: Int, count: Int): String = pluralStringResource(id, count, count)

@Composable
private fun summaryText(
    included: List<MonarchAiTableChangeRow>,
    failed: Int,
    state: MonarchAiTableChangesState,
    labels: MonarchAiTableChangesLabels,
): String = when {
    state == MonarchAiTableChangesState.Undone ->
        monarchString(labels.undone, R.string.monarch_aitablechanges_undone)
    MonarchAiTableChangesTokens.finished(state) && failed > 0 ->
        labels.partialCount?.invoke(included.size - failed, failed)
            ?: stringResource(R.string.monarch_aitablechanges_partial, included.size - failed, failed)
    MonarchAiTableChangesTokens.finished(state) -> labels.appliedCount?.invoke(included.size)
        ?: plural(R.plurals.monarch_aitablechanges_applied_count, included.size)
    included.isEmpty() -> monarchString(labels.noneSelected, R.string.monarch_aitablechanges_none_selected)
    else -> {
        val count = { kind: MonarchAiTableChangeKind -> included.count { it.kind == kind } }
        val add = count(MonarchAiTableChangeKind.Add)
        val remove = count(MonarchAiTableChangeKind.Remove)
        val edit = count(MonarchAiTableChangeKind.Edit)
        labels.summary?.invoke(add, remove, edit) ?: listOfNotNull(
            if (remove > 0) plural(R.plurals.monarch_aitablechanges_removals, remove) else null,
            if (edit > 0) plural(R.plurals.monarch_aitablechanges_edits, edit) else null,
            if (add > 0) plural(R.plurals.monarch_aitablechanges_additions, add) else null,
        ).joinToString(" · ")
    }
}

@Composable
private fun Footer(
    included: List<MonarchAiTableChangeRow>,
    state: MonarchAiTableChangesState,
    labels: MonarchAiTableChangesLabels,
    onApply: (List<String>) -> Unit,
    onUndo: (() -> Unit)?,
    onDiscard: (() -> Unit)?,
) {
    val finished = MonarchAiTableChangesTokens.finished(state)
    val failed = if (state == MonarchAiTableChangesState.Partial) {
        included.filter { it.result == MonarchAiTableChangeResult.Failed }
    } else {
        emptyList()
    }
    Row(
        modifier = Modifier.fillMaxWidth().semantics(mergeDescendants = true) { liveRegion = LiveRegionMode.Polite },
        horizontalArrangement = Arrangement.spacedBy(MonarchAiTableChangesTokens.CellGap),
        verticalAlignment = Alignment.CenterVertically,
    ) {
        if (finished) MarkIcon(if (failed.isEmpty()) Mark.Applied else Mark.Failed, included = true)
        Text(
            text = summaryText(included, failed.size, state, labels),
            style = MonarchTheme.typography.body,
            color = MonarchTheme.colors.textMuted,
        )
    }
    FlowRow(
        modifier = Modifier.fillMaxWidth(),
        horizontalArrangement = Arrangement.spacedBy(MonarchAiTableChangesTokens.CellGap, Alignment.End),
    ) {
        if (MonarchAiTableChangesTokens.reviewing(state) && onDiscard != null) {
            Action(labels.discard, R.string.monarch_aitablechanges_discard, onDiscard)
        }
        if (finished && onUndo != null && included.size > failed.size) {
            Action(
                labels.undo,
                R.string.monarch_aitablechanges_undo,
                onUndo,
                if (failed.isEmpty()) MonarchButtonVariant.Secondary else MonarchButtonVariant.Ghost,
            )
        }
        if (!finished) {
            ApplyButton(included, state, labels, onApply)
        } else if (failed.isNotEmpty()) {
            Action(
                labels.retry,
                R.string.monarch_aitablechanges_retry,
                { onApply(failed.map { it.id }) },
                MonarchButtonVariant.Primary,
            )
        }
    }
}

@Composable
private fun Action(
    label: String?,
    @StringRes default: Int,
    onClick: () -> Unit,
    variant: MonarchButtonVariant = MonarchButtonVariant.Ghost,
) {
    MonarchButton(
        text = monarchString(label, default),
        onClick = onClick,
        variant = variant,
        size = MonarchButtonSize.Sm,
    )
}

@Composable
private fun ApplyButton(
    included: List<MonarchAiTableChangeRow>,
    state: MonarchAiTableChangesState,
    labels: MonarchAiTableChangesLabels,
    onApply: (List<String>) -> Unit,
) {
    val applying = state == MonarchAiTableChangesState.Applying
    // After a partial failure only the rows that are not yet applied are counted.
    val working = included.count { it.result != MonarchAiTableChangeResult.Applied }
    val count = if (applying) working else included.size
    val text = when {
        applying -> labels.applying?.invoke(count) ?: plural(R.plurals.monarch_aitablechanges_applying, count)
        count == 0 -> labels.apply?.invoke(0) ?: stringResource(R.string.monarch_aitablechanges_apply_none)
        else -> labels.apply?.invoke(count) ?: plural(R.plurals.monarch_aitablechanges_apply, count)
    }
    MonarchButton(
        text = text,
        onClick = { onApply(included.map { it.id }) },
        variant = MonarchButtonVariant.Primary,
        size = MonarchButtonSize.Sm,
        enabled = included.isNotEmpty(),
        loading = applying,
        loadingLabel = text,
    )
}
