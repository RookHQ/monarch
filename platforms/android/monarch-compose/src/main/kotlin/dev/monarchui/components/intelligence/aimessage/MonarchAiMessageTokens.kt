package dev.monarchui.components.intelligence.aimessage

import android.icu.text.DateFormat
import android.icu.util.TimeZone
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.unit.Dp
import androidx.compose.ui.unit.dp
import dev.monarchui.components.intelligence.aiconversation.MonarchAiConversationMessage
import dev.monarchui.components.intelligence.aiconversation.MonarchAiFinishReason
import dev.monarchui.components.intelligence.aiconversation.MonarchAiPart
import dev.monarchui.components.intelligence.aiconversation.MonarchAiPlanPart
import dev.monarchui.components.intelligence.aiconversation.MonarchAiPlanStepState
import dev.monarchui.components.intelligence.aiconversation.MonarchAiRole
import dev.monarchui.components.intelligence.aiconversation.MonarchAiTextPart
import dev.monarchui.components.intelligence.aiconversation.MonarchAiToolCallState
import dev.monarchui.components.intelligence.aiplan.MonarchAiPlanDecision
import dev.monarchui.internal.MonarchSurfaceColors
import dev.monarchui.internal.currentIcuTimeZone
import dev.monarchui.theme.MonarchColors
import dev.monarchui.tokens.MonarchTokens
import java.util.Date
import java.util.Locale

/** Component tokens and the pure logic of MonarchAiMessage. */
internal object MonarchAiMessageTokens {
    /** The gap between the header, the body and the footer. */
    val SectionGap: Dp = MonarchTokens.Space.space2.dp

    /** The gap between the parts of the body. */
    val PartGap: Dp = MonarchTokens.Space.space3.dp

    /** The gap inside the header and the footer. */
    val InlineGap: Dp = MonarchTokens.Space.space2.dp

    /** The horizontal padding of the person's bubble. */
    val BubblePaddingHorizontal: Dp = MonarchTokens.Space.space4.dp

    /** The vertical padding of the person's bubble. */
    val BubblePaddingVertical: Dp = MonarchTokens.Space.space3.dp

    /** The widest the person's bubble grows, as a share of the message width, as on the web. */
    const val BUBBLE_MAX_FRACTION: Float = 0.85f

    private val Running = setOf(
        MonarchAiToolCallState.Running,
        MonarchAiToolCallState.PendingApproval,
        MonarchAiToolCallState.AwaitingResult,
    )

    private val Notices = setOf(
        MonarchAiFinishReason.Length,
        MonarchAiFinishReason.ContentFilter,
        MonarchAiFinishReason.Refusal,
    )

    /** The fill and text of the person's bubble: the muted background, as on the web. */
    fun bubble(colors: MonarchColors): MonarchSurfaceColors =
        MonarchSurfaceColors(container = colors.bgMuted, content = colors.textDefault, border = null)

    /** The colour of the agent's role, the time and the queued note. */
    fun metaColor(colors: MonarchColors): Color = colors.textMuted

    /** The colour of the finish notice. */
    fun noticeColor(colors: MonarchColors): Color = colors.warningStrong

    /** Whether the reply as a whole is finished: no text streams and no tool call is still going. */
    fun replyDone(message: MonarchAiConversationMessage): Boolean =
        !message.streaming && message.toolCalls.none { it.state in Running }

    /** The index of the last text part, or -1. Only it may announce "Response complete". */
    fun lastTextIndex(parts: List<MonarchAiPart>): Int = parts.indexOfLast { it is MonarchAiTextPart }

    /** The finish reason that gets a notice under a finished assistant reply, or `null`. */
    fun finishNotice(message: MonarchAiConversationMessage): MonarchAiFinishReason? =
        message.finishReason?.takeIf {
            message.role == MonarchAiRole.Assistant && it in Notices && replyDone(message)
        }

    /**
     * The decision of a plan shown from history: a plan whose steps already moved was approved before this
     * composition, as on the web. `null` leaves the decision to the card.
     */
    fun planDecision(part: MonarchAiPlanPart): MonarchAiPlanDecision? = part.decision
        ?: MonarchAiPlanDecision.Approved.takeIf { part.steps.any { it.state != MonarchAiPlanStepState.Todo } }

    /**
     * The runs of tool calls that fold into one group: for the index where a run starts, the index after its
     * end. A run is [threshold] or more parts in a row (never fewer than two) that are [foldable]; a threshold
     * of 0 never groups.
     */
    fun toolRuns(count: Int, threshold: Int, foldable: (index: Int) -> Boolean): Map<Int, Int> {
        if (threshold <= 0) return emptyMap()
        val runs = LinkedHashMap<Int, Int>()
        var index = 0
        while (index < count) {
            var end = index
            while (end < count && foldable(end)) end++
            if (end - index >= maxOf(MIN_RUN, threshold)) runs[index] = end
            index = maxOf(end, index + 1)
        }
        return runs
    }

    private const val MIN_RUN = 2

    /** The default number of tool calls in a row that fold into a group. */
    const val DEFAULT_TOOL_GROUP_THRESHOLD: Int = 3

    /** Whether the person's message is still waiting to be sent. */
    fun queued(message: MonarchAiConversationMessage): Boolean =
        message.role == MonarchAiRole.User && message.queued

    /**
     * The time a message was created, "9:05 AM" or "09:05", in [timeZone] (an IANA id; `null` is the device's
     * zone).
     */
    fun time(millis: Long, locale: Locale, timeZone: String?, is24Hour: Boolean): String {
        val format = DateFormat.getInstanceForSkeleton(if (is24Hour) TIME_24 else TIME_12, locale)
        format.timeZone = timeZone?.let { TimeZone.getTimeZone(it) } ?: currentIcuTimeZone()
        return format.format(Date(millis))
    }

    private const val TIME_12 = "hmm"
    private const val TIME_24 = "Hmm"
}
