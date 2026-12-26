package dev.monarchui.components.intelligence.aiplan

import androidx.annotation.StringRes
import androidx.compose.ui.graphics.Color
import dev.monarchui.R
import dev.monarchui.components.intelligence.aiconversation.MonarchAiPlanStep
import dev.monarchui.components.intelligence.aiconversation.MonarchAiPlanStepState
import dev.monarchui.components.intelligence.aiconversation.MonarchAiTimestamp
import dev.monarchui.theme.MonarchColors

/** The pure logic of a plan that runs in its card. */
internal object MonarchAiPlanRunLogic {
    private const val MILLIS_PER_SECOND = 1000L
    private const val SECONDS_PER_MINUTE = 60L
    private const val SECONDS_PER_HOUR = 3600L

    /** How often the clocks are read while the plan runs. */
    const val TICK_MILLIS: Long = 1000L

    /** An elapsed time or a duration as `m:ss`, or `h:mm:ss` from an hour up. */
    fun elapsed(millis: Long): String {
        val total = maxOf(0L, millis / MILLIS_PER_SECOND)
        val hours = total / SECONDS_PER_HOUR
        val minutes = total % SECONDS_PER_HOUR / SECONDS_PER_MINUTE
        val seconds = (total % SECONDS_PER_MINUTE).toString().padStart(2, '0')
        return if (hours > 0) "$hours:${minutes.toString().padStart(2, '0')}:$seconds" else "$minutes:$seconds"
    }

    private fun time(text: String?): Long? = text?.let(MonarchAiTimestamp::millis)

    /** Where the run is, counted from 1: the step after those that ended, never past the last. */
    fun position(steps: List<MonarchAiPlanStep>): Int =
        minOf(steps.size, steps.count(MonarchAiPlanRun::ended) + 1)

    /**
     * The time of the whole run: from the first start to the last end once it [ended], else to [now]. `null`
     * when no step has started, or while it runs and the clock was not read yet.
     */
    fun totalMillis(steps: List<MonarchAiPlanStep>, ended: Boolean, now: Long?): Long? {
        val start = steps.mapNotNull { time(it.startedAt) }.minOrNull() ?: return null
        val end = if (ended) steps.mapNotNull { time(it.endedAt) }.maxOrNull() ?: start else now
        return end?.let { it - start }
    }

    /** The time of one step: its duration once it ended, the time so far while it is active, else `null`. */
    fun stepMillis(step: MonarchAiPlanStep, now: Long?): Long? {
        val start = time(step.startedAt) ?: return null
        val end = time(step.endedAt) ?: now.takeIf { step.state == MonarchAiPlanStepState.Active }
        return end?.let { it - start }
    }

    /** The steps as the run shows them: the approved labels with the state, times and detail of the live part. */
    fun live(shown: List<MonarchAiPlanStep>, part: List<MonarchAiPlanStep>): List<MonarchAiPlanStep> =
        shown.map { step -> part.firstOrNull { it.id == step.id }?.copy(label = step.label) ?: step }

    /** The first step that waits for the person, or `null`. */
    fun waiting(steps: List<MonarchAiPlanStep>): MonarchAiPlanStep? = steps.firstOrNull(MonarchAiPlanRun::waits)

    /** The colour of the run's icon and state: the warning colour while it waits for the person. */
    fun color(run: MonarchAiPlanRun, colors: MonarchColors): Color =
        if (run == MonarchAiPlanRun.Waiting) colors.warningStrong else colors.textMuted

    /** The built-in words of a run state. */
    @StringRes
    fun text(run: MonarchAiPlanRun): Int = when (run) {
        MonarchAiPlanRun.Running -> R.string.monarch_aiplan_run_running
        MonarchAiPlanRun.Waiting -> R.string.monarch_aiplan_run_waiting
        MonarchAiPlanRun.Paused -> R.string.monarch_aiplan_run_paused
        MonarchAiPlanRun.Stopped -> R.string.monarch_aiplan_run_stopped
        MonarchAiPlanRun.Done -> R.string.monarch_aiplan_run_done
        MonarchAiPlanRun.Failed -> R.string.monarch_aiplan_run_failed
    }
}
