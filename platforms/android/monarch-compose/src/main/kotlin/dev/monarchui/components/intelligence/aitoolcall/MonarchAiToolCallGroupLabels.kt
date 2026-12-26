package dev.monarchui.components.intelligence.aitoolcall

import androidx.compose.runtime.Immutable
import dev.monarchui.components.intelligence.aiconversation.MonarchAiToolCallPart
import dev.monarchui.components.intelligence.aiconversation.MonarchAiToolCallState
import dev.monarchui.foundation.MonarchTone

/**
 * Replacements for the built-in strings of a `MonarchAiToolCallGroup`. Every `null` keeps the built-in string.
 *
 * @property ran the summary once every step ended, from the number of steps: "Ran 4 steps".
 * @property running the summary while steps run, from the position counted from 1, the count and the current
 * tool: "Running step 2 of 4: Search documents".
 * @property waiting the summary while a step waits for the person, "Waiting for you".
 * @property failed added to the summary when steps failed, from their number: "1 failed".
 * @property steps the TalkBack name of the list of steps, "Steps".
 * @property formatDuration writes the total time, from milliseconds. The built-in form is that of
 * `MonarchAiToolCall`.
 * @property expanded the state TalkBack reads on the header while the steps are shown, "Expanded".
 * @property collapsed the state TalkBack reads on the header while the steps are hidden, "Collapsed".
 */
@Immutable
public class MonarchAiToolCallGroupLabels(
    public val ran: ((count: Int) -> String)? = null,
    public val running: ((position: Int, count: Int, current: String) -> String)? = null,
    public val waiting: String? = null,
    public val failed: ((count: Int) -> String)? = null,
    public val steps: String? = null,
    public val formatDuration: ((millis: Long) -> String)? = null,
    public val expanded: String? = null,
    public val collapsed: String? = null,
)

/** Where a group of tool calls stands as a whole. */
internal enum class AiToolCallGroupState { Running, Waiting, Failed, Done }

/** The pure logic of MonarchAiToolCallGroup. */
internal object MonarchAiToolCallGroupTokens {
    private val Going = setOf(MonarchAiToolCallState.Running, MonarchAiToolCallState.AwaitingResult)

    /** The state of a run of tool calls as a whole: waiting for the person first, then running, failed, done. */
    fun state(parts: List<MonarchAiToolCallPart>): AiToolCallGroupState = when {
        parts.any { it.state == MonarchAiToolCallState.PendingApproval } -> AiToolCallGroupState.Waiting
        parts.any { it.state in Going } -> AiToolCallGroupState.Running
        parts.any { it.state == MonarchAiToolCallState.Failed } -> AiToolCallGroupState.Failed
        else -> AiToolCallGroupState.Done
    }

    /** How many steps failed. */
    fun failed(parts: List<MonarchAiToolCallPart>): Int = parts.count { it.state == MonarchAiToolCallState.Failed }

    /** The index of the step that runs now, or -1. */
    fun currentIndex(parts: List<MonarchAiToolCallPart>): Int = parts.indexOfFirst { it.state in Going }

    /** The time of all steps that have one, in milliseconds. */
    fun totalDuration(parts: List<MonarchAiToolCallPart>): Long =
        parts.sumOf { MonarchAiToolCallTokens.duration(it) ?: 0L }

    /** The tone of the state mark. */
    fun tone(state: AiToolCallGroupState): MonarchTone = when (state) {
        AiToolCallGroupState.Running -> MonarchTone.Info
        AiToolCallGroupState.Waiting -> MonarchTone.Warning
        AiToolCallGroupState.Failed -> MonarchTone.Danger
        AiToolCallGroupState.Done -> MonarchTone.Success
    }
}
