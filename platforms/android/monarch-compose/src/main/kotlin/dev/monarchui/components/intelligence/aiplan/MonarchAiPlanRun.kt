package dev.monarchui.components.intelligence.aiplan

import dev.monarchui.components.intelligence.aiconversation.MonarchAiPlanPart
import dev.monarchui.components.intelligence.aiconversation.MonarchAiPlanRunState
import dev.monarchui.components.intelligence.aiconversation.MonarchAiPlanStep
import dev.monarchui.components.intelligence.aiconversation.MonarchAiPlanStepState

/** Where an approved plan stands. */
public enum class MonarchAiPlanRun {
    /** The assistant works through the steps. */
    Running,

    /** A step needs the person's go-ahead. */
    Waiting,

    /** The person paused the plan. */
    Paused,

    /** The person stopped the plan. */
    Stopped,

    /** Every step ended. */
    Done,

    /** Every step ended, and one of them failed. */
    Failed,
    ;

    /** Whether the plan no longer goes on: it is done, failed or stopped. */
    public val hasEnded: Boolean get() = this == Done || this == Failed || this == Stopped

    /** Works out where a plan stands. */
    public companion object {
        /**
         * Where an approved plan stands, from its steps and its run state.
         *
         * @param part the plan.
         * @param runState the run state, when the app keeps it; `null` uses the part's.
         */
        public fun of(part: MonarchAiPlanPart, runState: MonarchAiPlanRunState? = null): MonarchAiPlanRun {
            val state = runState ?: part.runState
            val steps = part.steps
            return when {
                state == MonarchAiPlanRunState.Stopped -> Stopped
                steps.isNotEmpty() && steps.all(::ended) ->
                    if (steps.any { it.state == MonarchAiPlanStepState.Failed }) Failed else Done
                steps.any(::waits) -> Waiting
                state == MonarchAiPlanRunState.Paused -> Paused
                else -> Running
            }
        }

        /** Whether a step is done, skipped or failed. */
        internal fun ended(step: MonarchAiPlanStep): Boolean =
            step.state == MonarchAiPlanStepState.Done ||
                step.state == MonarchAiPlanStepState.Skipped ||
                step.state == MonarchAiPlanStepState.Failed

        /** Whether a step waits for the person's go-ahead. */
        internal fun waits(step: MonarchAiPlanStep): Boolean = step.awaitingApproval && !ended(step)
    }
}
