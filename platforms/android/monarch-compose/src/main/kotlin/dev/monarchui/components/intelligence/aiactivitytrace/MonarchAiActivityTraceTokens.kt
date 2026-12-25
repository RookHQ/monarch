package dev.monarchui.components.intelligence.aiactivitytrace

import androidx.annotation.StringRes
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.unit.Dp
import androidx.compose.ui.unit.dp
import dev.monarchui.R
import dev.monarchui.components.intelligence.aitoolcall.MonarchAiToolCallTokens
import dev.monarchui.theme.MonarchColors
import dev.monarchui.tokens.MonarchTokens

/** Where a trace stands as a whole. */
internal enum class AiActivityTraceState { Running, Failed, Done }

/** Component tokens and the pure logic of MonarchAiActivityTrace. */
internal object MonarchAiActivityTraceTokens {
    /** The gap between the icon and the text, and between the pieces of a line. */
    val Gap: Dp = MonarchTokens.Space.space2.dp

    /** The gap between the lines of the list. */
    val LineGap: Dp = MonarchTokens.Space.space3.dp

    /** The gap between a line and its detail. */
    val DetailGap: Dp = MonarchTokens.Space.space1.dp

    /** The least height of the summary: a full touch target. */
    val SummaryMinHeight: Dp = MonarchTokens.Control.xl.dp

    /** The turn of the chevron while the list is shown; the other way right to left. */
    fun expandedRotation(rtl: Boolean): Float =
        if (rtl) -MonarchAiToolCallTokens.EXPANDED_ROTATION else MonarchAiToolCallTokens.EXPANDED_ROTATION

    /** The state of the whole trace: working while any line runs, then failed if any line failed. */
    fun state(items: List<MonarchAiActivityItem>): AiActivityTraceState = when {
        items.any { it.state == MonarchAiActivityState.Running } -> AiActivityTraceState.Running
        items.any { it.state == MonarchAiActivityState.Failed } -> AiActivityTraceState.Failed
        else -> AiActivityTraceState.Done
    }

    /** How many lines failed. */
    fun failed(items: List<MonarchAiActivityItem>): Int = items.count { it.state == MonarchAiActivityState.Failed }

    /** The line the summary follows while the assistant works: the last one that runs. */
    fun current(items: List<MonarchAiActivityItem>): MonarchAiActivityItem? =
        items.lastOrNull { it.state == MonarchAiActivityState.Running }

    /** The time of the whole trace: [durationMs] when given, else the sum of the lines that know theirs. */
    fun total(items: List<MonarchAiActivityItem>, durationMs: Long?): Long? = durationMs
        ?: items.mapNotNull { it.durationMs }.takeIf { it.isNotEmpty() }?.sum()

    /** The colour of a line's icon: danger once failed, the thinking colour for reasoning, else the tool colour. */
    fun iconColor(item: MonarchAiActivityItem, colors: MonarchColors): Color = when {
        item.state == MonarchAiActivityState.Failed -> colors.dangerStrong
        item is MonarchAiActivityItem.Reasoning -> colors.aiThinking
        else -> colors.aiTool
    }

    /** The colour of the summary's icon. */
    fun summaryIconColor(state: AiActivityTraceState, colors: MonarchColors): Color =
        if (state == AiActivityTraceState.Failed) colors.dangerStrong else colors.aiTool

    /** The built-in word of a state. */
    @StringRes
    fun stateText(state: MonarchAiActivityState): Int = when (state) {
        MonarchAiActivityState.Running -> R.string.monarch_aiactivitytrace_state_running
        MonarchAiActivityState.Done -> R.string.monarch_aiactivitytrace_state_done
        MonarchAiActivityState.Failed -> R.string.monarch_aiactivitytrace_state_failed
    }
}
