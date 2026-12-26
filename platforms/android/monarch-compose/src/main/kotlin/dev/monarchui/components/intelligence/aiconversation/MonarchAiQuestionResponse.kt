package dev.monarchui.components.intelligence.aiconversation

/**
 * The person's answer to a question part, as the app gets it.
 *
 * @property questionId the id of the question part.
 * @property answers one entry per question. Empty when the whole part was skipped.
 * @property skipped the person skipped instead of answering.
 * @property messages the visible conversation.
 * @property conversationId the id of the conversation on the service, once known.
 */
public data class MonarchAiQuestionResponse(
    public val questionId: String,
    public val answers: List<MonarchAiQuestionAnswer>,
    public val skipped: Boolean,
    public val messages: List<MonarchAiConversationMessage> = emptyList(),
    public val conversationId: String? = null,
)
