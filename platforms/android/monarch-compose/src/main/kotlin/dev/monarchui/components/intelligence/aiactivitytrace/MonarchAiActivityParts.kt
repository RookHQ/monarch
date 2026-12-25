package dev.monarchui.components.intelligence.aiactivitytrace

import dev.monarchui.components.intelligence.aiconversation.MonarchAiPart
import dev.monarchui.components.intelligence.aiconversation.MonarchAiPartState
import dev.monarchui.components.intelligence.aiconversation.MonarchAiPlanPart
import dev.monarchui.components.intelligence.aiconversation.MonarchAiPlanStepState
import dev.monarchui.components.intelligence.aiconversation.MonarchAiReasoningPart
import dev.monarchui.components.intelligence.aiconversation.MonarchAiToolCallPart
import dev.monarchui.components.intelligence.aiconversation.MonarchAiToolCallState
import dev.monarchui.components.intelligence.aitoolcall.MonarchAiToolCallTokens

/** Turns the parts of a message into activity lines. */
internal object MonarchAiActivityParts {
    /**
     * The indexes of the parts that go into the activity trace: every reasoning part and every tool call that
     * does not wait for approval, unless the app draws the part itself ([custom]). Empty unless [traced].
     */
    fun tracedParts(parts: List<MonarchAiPart>, traced: Boolean, custom: (index: Int) -> Boolean): List<Int> =
        if (!traced) {
            emptyList()
        } else {
            parts.indices.filter { index ->
                val part = parts[index]
                val call = part is MonarchAiToolCallPart && part.state != MonarchAiToolCallState.PendingApproval
                !custom(index) && (part is MonarchAiReasoningPart || call)
            }
        }

    private fun toolState(part: MonarchAiToolCallPart): MonarchAiActivityState = when (part.state) {
        MonarchAiToolCallState.Failed -> MonarchAiActivityState.Failed
        MonarchAiToolCallState.Running, MonarchAiToolCallState.AwaitingResult -> MonarchAiActivityState.Running
        else -> MonarchAiActivityState.Done
    }

    private fun toolLine(
        part: MonarchAiToolCallPart,
        toolLabels: Map<String, String>,
        classifyTool: ((MonarchAiToolCallPart) -> MonarchAiActivityItem?)?,
    ): MonarchAiActivityItem? {
        // A call that waits for approval needs its own card.
        if (part.state == MonarchAiToolCallState.PendingApproval) return null
        return classifyTool?.invoke(part) ?: MonarchAiActivityItem.Tool(
            id = part.id,
            name = part.name,
            state = toolState(part),
            durationMs = MonarchAiToolCallTokens.duration(part),
            label = toolLabels[part.name],
        )
    }

    private fun planLines(part: MonarchAiPlanPart, index: Int): List<MonarchAiActivityItem> = part.steps
        .filter { it.state != MonarchAiPlanStepState.Todo && it.state != MonarchAiPlanStepState.Skipped }
        .map { step ->
            MonarchAiActivityItem.Step(
                id = "plan-$index-${step.id}",
                label = step.label,
                state = when (step.state) {
                    MonarchAiPlanStepState.Failed -> MonarchAiActivityState.Failed
                    MonarchAiPlanStepState.Active -> MonarchAiActivityState.Running
                    else -> MonarchAiActivityState.Done
                },
            )
        }

    /** The reasoning, tool calls and plan steps of a message as activity lines, in order. */
    fun fromParts(
        parts: List<MonarchAiPart>,
        toolLabels: Map<String, String>,
        classifyTool: ((MonarchAiToolCallPart) -> MonarchAiActivityItem?)?,
    ): List<MonarchAiActivityItem> = parts.flatMapIndexed { index, part ->
        when (part) {
            is MonarchAiReasoningPart -> listOf(
                MonarchAiActivityItem.Reasoning(
                    id = "reasoning-$index",
                    text = part.text,
                    state = if (part.state == MonarchAiPartState.Streaming) {
                        MonarchAiActivityState.Running
                    } else {
                        MonarchAiActivityState.Done
                    },
                    durationMs = part.durationMs,
                    redacted = part.redacted,
                ),
            )
            is MonarchAiToolCallPart -> listOfNotNull(toolLine(part, toolLabels, classifyTool))
            is MonarchAiPlanPart -> planLines(part, index)
            else -> emptyList()
        }
    }
}
