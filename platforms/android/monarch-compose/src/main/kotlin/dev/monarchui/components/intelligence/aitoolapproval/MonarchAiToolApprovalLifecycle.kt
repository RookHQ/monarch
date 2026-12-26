package dev.monarchui.components.intelligence.aitoolapproval

import androidx.annotation.StringRes
import androidx.compose.ui.graphics.Color
import dev.monarchui.R
import dev.monarchui.components.intelligence.aiconversation.MonarchAiToolApprovalOutcome
import dev.monarchui.components.intelligence.aiconversation.MonarchAiToolApprovalScope
import dev.monarchui.theme.MonarchColors

/** The pure logic of an approval's lifecycle: its deadline, its outcomes, its scope choice and its queue. */
internal object MonarchAiToolApprovalLifecycle {
    /** The call in view of a queue of [count] calls: [index] kept inside the list. */
    fun queueIndex(index: Int, count: Int): Int = index.coerceIn(0, maxOf(0, count - 1))

    /** Whole seconds until [deadline], 0 once passed. */
    fun secondsLeft(deadline: Long, now: Long): Long =
        maxOf(0L, (deadline - now + MILLIS_PER_SECOND - 1) / MILLIS_PER_SECOND)

    /** The time left as `m:ss`, or `h:mm:ss` from an hour up. */
    fun timeLeft(seconds: Long): String {
        val hours = seconds / SECONDS_PER_HOUR
        val minutes = seconds % SECONDS_PER_HOUR / SECONDS_PER_MINUTE
        val rest = (seconds % SECONDS_PER_MINUTE).toString().padStart(2, '0')
        return if (hours > 0) "$hours:${minutes.toString().padStart(2, '0')}:$rest" else "$minutes:$rest"
    }

    /**
     * The moment to announce at [left] seconds, or `null`: one minute, 30 and 10 seconds left, each within the
     * five seconds after it, so a card that appears late still says it. Never every second.
     */
    fun announceMark(left: Long): Int? = AnnounceAt.firstOrNull { left <= it && left > it - ANNOUNCE_WINDOW }

    /** Whether the countdown is in its last seconds, shown in the warning colour and still as text. */
    fun urgent(left: Long): Boolean = left <= URGENT_SECONDS

    /** The colour of the countdown line. */
    fun expiryColor(left: Long, colors: MonarchColors): Color =
        if (urgent(left)) colors.warningStrong else colors.textMuted

    /** The built-in text of a scope choice. */
    @StringRes
    fun scopeText(scope: MonarchAiToolApprovalScope): Int = when (scope) {
        MonarchAiToolApprovalScope.Once -> R.string.monarch_aitoolapproval_scope_once
        MonarchAiToolApprovalScope.Session -> R.string.monarch_aitoolapproval_scope_session
        MonarchAiToolApprovalScope.Always -> R.string.monarch_aitoolapproval_scope_always
    }

    /** The built-in text of an outcome. */
    @StringRes
    fun outcomeText(outcome: AiToolApprovalOutcome): Int = when (outcome) {
        AiToolApprovalOutcome.Approved -> R.string.monarch_aitoolapproval_approved
        AiToolApprovalOutcome.Denied -> R.string.monarch_aitoolapproval_denied
        AiToolApprovalOutcome.Cancelled -> R.string.monarch_aitoolapproval_cancelled
        AiToolApprovalOutcome.Expired -> R.string.monarch_aitoolapproval_expired
        AiToolApprovalOutcome.TimedOut -> R.string.monarch_aitoolapproval_timed_out
        AiToolApprovalOutcome.Failed -> R.string.monarch_aitoolapproval_failed
    }

    /** The built-in line that explains an outcome nobody decided, or `null`. */
    @StringRes
    fun outcomeDetail(outcome: AiToolApprovalOutcome): Int? = when (outcome) {
        AiToolApprovalOutcome.Expired -> R.string.monarch_aitoolapproval_outcome_detail_expired
        AiToolApprovalOutcome.TimedOut -> R.string.monarch_aitoolapproval_outcome_detail_timed_out
        AiToolApprovalOutcome.Failed -> R.string.monarch_aitoolapproval_outcome_detail_failed
        else -> null
    }

    /** The public outcome behind an outcome nobody decided, for the labels. */
    fun ended(outcome: AiToolApprovalOutcome): MonarchAiToolApprovalOutcome? = when (outcome) {
        AiToolApprovalOutcome.Expired -> MonarchAiToolApprovalOutcome.Expired
        AiToolApprovalOutcome.TimedOut -> MonarchAiToolApprovalOutcome.TimedOut
        AiToolApprovalOutcome.Failed -> MonarchAiToolApprovalOutcome.Failed
        else -> null
    }

    private val AnnounceAt = listOf(60, 30, 10)
    private const val ANNOUNCE_WINDOW = 5
    private const val URGENT_SECONDS = 10L
    private const val MILLIS_PER_SECOND = 1000L
    private const val SECONDS_PER_MINUTE = 60L
    private const val SECONDS_PER_HOUR = 3600L
}
