package dev.monarchui.components.intelligence.aiconversation

/**
 * One step of a plan.
 *
 * @property id the id of the step.
 * @property label what the step does.
 * @property state where the step is.
 * @property startedAt the ISO 8601 time the step started, for the elapsed time of a running step.
 * @property endedAt the ISO 8601 time the step ended, for the duration of a finished one.
 * @property detail one more line under the step once it runs: a result, a count, why it failed.
 * @property awaitingApproval the step does not start, or go on, until the person says so. `MonarchAiPlan` shows
 * the gate.
 */
public data class MonarchAiPlanStep(
    public val id: String,
    public val label: String,
    public val state: MonarchAiPlanStepState = MonarchAiPlanStepState.Todo,
    public val startedAt: String? = null,
    public val endedAt: String? = null,
    public val detail: String? = null,
    public val awaitingApproval: Boolean = false,
)
