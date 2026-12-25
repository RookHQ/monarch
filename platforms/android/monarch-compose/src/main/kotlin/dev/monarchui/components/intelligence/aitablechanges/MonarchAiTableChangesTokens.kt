@file:OptIn(ExperimentalMonarchApi::class)

package dev.monarchui.components.intelligence.aitablechanges

import dev.monarchui.ExperimentalMonarchApi
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.unit.Dp
import androidx.compose.ui.unit.dp
import dev.monarchui.theme.MonarchColors
import dev.monarchui.tokens.MonarchTokens

/** Component tokens and the pure logic of MonarchAiTableChanges. */
internal object MonarchAiTableChangesTokens {
    val SectionGap: Dp = MonarchTokens.Space.space3.dp
    val RowPadding: Dp = MonarchTokens.Space.space2.dp
    val CellGap: Dp = MonarchTokens.Space.space2.dp
    val TextGap: Dp = MonarchTokens.Space.space1.dp

    /** The width of the checkbox column: one touch target. */
    val PickWidth: Dp = MonarchTokens.Control.xl.dp

    /** From this width the rows are a table; below it each row is stacked. */
    val WideWidth: Dp = (MonarchTokens.Space.space24 * 6).dp

    const val LABEL_WEIGHT: Float = 0.4f

    /** What a row's mark shows. */
    enum class Mark { Add, Remove, Edit, LeftOut, Applied, Failed }

    fun changed(rows: List<MonarchAiTableChangeRow>): List<MonarchAiTableChangeRow> =
        rows.filter { it.kind != MonarchAiTableChangeKind.Unchanged }

    fun finished(state: MonarchAiTableChangesState): Boolean =
        state == MonarchAiTableChangesState.Applied || state == MonarchAiTableChangesState.Partial

    fun reviewing(state: MonarchAiTableChangesState): Boolean =
        state == MonarchAiTableChangesState.Review || state == MonarchAiTableChangesState.Undone

    /** What a changed row shows: what is proposed, or what happened. */
    fun mark(row: MonarchAiTableChangeRow, included: Boolean, state: MonarchAiTableChangesState): Mark {
        val done = finished(state) ||
            (state == MonarchAiTableChangesState.Applying && row.result == MonarchAiTableChangeResult.Applied)
        return when {
            !included && finished(state) -> Mark.LeftOut
            included && done && row.result == MonarchAiTableChangeResult.Failed -> Mark.Failed
            included && done -> Mark.Applied
            row.kind == MonarchAiTableChangeKind.Add -> Mark.Add
            row.kind == MonarchAiTableChangeKind.Remove -> Mark.Remove
            else -> Mark.Edit
        }
    }

    /** The colour of a row's icon. The words beside it say the same. */
    fun markColor(mark: Mark, included: Boolean, colors: MonarchColors): Color = when {
        !included -> colors.textMuted
        mark == Mark.Add || mark == Mark.Applied -> colors.successStrong
        mark == Mark.Remove || mark == Mark.Failed -> colors.dangerStrong
        else -> colors.textMuted
    }
}
