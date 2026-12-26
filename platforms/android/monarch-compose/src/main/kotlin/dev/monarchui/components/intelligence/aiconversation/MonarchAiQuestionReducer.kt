package dev.monarchui.components.intelligence.aiconversation

/** Pure rules for question parts, shared by the stream reducer and the conversation. */
internal object MonarchAiQuestionReducer {
    /**
     * The parts with a question that was sent again merged into the first one of the same id (more questions, or
     * its answer echoed back), or `null` when [incoming] is new.
     */
    fun merge(parts: List<MonarchAiPart>, incoming: MonarchAiQuestionPart): List<MonarchAiPart>? {
        val existing = parts.firstOrNull { it is MonarchAiQuestionPart && it.id == incoming.id }
            as? MonarchAiQuestionPart ?: return null
        val merged = incoming.copy(
            title = incoming.title ?: existing.title,
            answers = incoming.answers ?: existing.answers,
        )
        return parts.map { if (it === existing) merged else it }
    }

    /** Whether a part still waits for something nobody will give once the person writes something else. */
    private fun open(part: MonarchAiPart): Boolean =
        (part is MonarchAiToolCallPart && part.state == MonarchAiToolCallState.AwaitingResult) ||
            (part is MonarchAiQuestionPart && part.state == MonarchAiQuestionState.Pending)

    /**
     * The message with calls nobody will answer cancelled and open questions skipped, so the next request's
     * history is consistent; `null` when nothing was open.
     */
    fun closeOpen(message: MonarchAiConversationMessage): MonarchAiConversationMessage? {
        if (message.parts.none(::open)) return null
        return message.copy(
            parts = message.parts.map {
                when {
                    !open(it) -> it
                    it is MonarchAiToolCallPart -> it.copy(state = MonarchAiToolCallState.Cancelled)
                    it is MonarchAiQuestionPart -> it.copy(state = MonarchAiQuestionState.Skipped)
                    else -> it
                }
            },
        )
    }

    /**
     * The message with the pending question [questionId] answered or skipped, and that question as it now is;
     * `null` when the message has no such question or it is no longer pending.
     */
    fun respond(
        message: MonarchAiConversationMessage,
        questionId: String,
        answers: List<MonarchAiQuestionAnswer>,
        skipped: Boolean,
    ): Pair<MonarchAiConversationMessage, MonarchAiQuestionPart>? {
        val part = message.parts.firstOrNull { it is MonarchAiQuestionPart && it.id == questionId }
            as? MonarchAiQuestionPart
        if (part == null || part.state != MonarchAiQuestionState.Pending) return null
        val given = part.questions.map { question ->
            answers.firstOrNull { !skipped && it.questionId == question.id }
                ?: MonarchAiQuestionAnswer(question.id, skipped = true)
        }
        val answered = part.copy(
            state = if (skipped) MonarchAiQuestionState.Skipped else MonarchAiQuestionState.Answered,
            answers = given,
        )
        return message.copy(parts = message.parts.map { if (it === part) answered else it }) to answered
    }
}
