package dev.monarchui.components.intelligence.aiconversation

import dev.monarchui.components.intelligence.aiplan.MonarchAiPlanDecision

/**
 * The steps the assistant intends to take.
 *
 * @property steps the steps, in order.
 * @property id a stable id, so a decision or an update can name the plan. A plan sent again with the same id
 * replaces the first, so its progress shows in place.
 * @property decision where the person is with the plan, when the service tracks it: `Pending` waits for Approve
 * or Reject. Without it `MonarchAiMessage` treats a plan whose steps have started as approved.
 * @property runState whether the approved plan is running, paused or stopped by the person. Without it the plan
 * counts as running until every step has ended.
 */
public data class MonarchAiPlanPart(
    public val steps: List<MonarchAiPlanStep>,
    public val id: String? = null,
    public val decision: MonarchAiPlanDecision? = null,
    public val runState: MonarchAiPlanRunState? = null,
) : MonarchAiPart {
    override val type: String get() = "plan"
}
