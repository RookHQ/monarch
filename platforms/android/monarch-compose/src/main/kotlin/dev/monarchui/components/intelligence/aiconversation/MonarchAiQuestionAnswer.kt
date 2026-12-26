package dev.monarchui.components.intelligence.aiconversation

/**
 * The person's answer to one question. A skipped question has [skipped] `true` and nothing else.
 *
 * @property questionId the id of the question.
 * @property optionIds the chosen options of a `Single` (one id) or `Multiple` question.
 * @property text what the person typed: the answer of a `Text` question, or their own answer besides the choices.
 * @property skipped the person skipped the question.
 */
public data class MonarchAiQuestionAnswer(
    public val questionId: String,
    public val optionIds: List<String> = emptyList(),
    public val text: String? = null,
    public val skipped: Boolean = false,
)
