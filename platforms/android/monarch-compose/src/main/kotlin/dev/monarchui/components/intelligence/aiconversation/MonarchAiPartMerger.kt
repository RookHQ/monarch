package dev.monarchui.components.intelligence.aiconversation

/** Parts that are sent again with the id of an earlier part replace it in place. */
internal object MonarchAiPartMerger {
    /** The parts with [incoming] merged into the earlier part of the same id, or `null` when it is new. */
    fun merge(parts: List<MonarchAiPart>, incoming: MonarchAiPart): List<MonarchAiPart>? = when (incoming) {
        // A question sent again (more questions, or its answer echoed back) replaces the first.
        is MonarchAiQuestionPart -> MonarchAiQuestionReducer.merge(parts, incoming)
        // A plan sent again (its steps moved on) replaces the first, so progress shows in place.
        is MonarchAiPlanPart -> plan(parts, incoming)
        else -> null
    }

    private fun plan(parts: List<MonarchAiPart>, incoming: MonarchAiPlanPart): List<MonarchAiPart>? {
        val id = incoming.id ?: return null
        val existing = parts.firstOrNull { it is MonarchAiPlanPart && it.id == id } as? MonarchAiPlanPart
            ?: return null
        val merged = incoming.copy(
            decision = incoming.decision ?: existing.decision,
            runState = incoming.runState ?: existing.runState,
        )
        return parts.map { if (it === existing) merged else it }
    }
}
