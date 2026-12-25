package dev.monarchui.components.intelligence.aiconversation

/**
 * The assistant asks the person something before it goes on: one question or several. `Pending` waits for an
 * answer; `Answered` and `Skipped` carry what the person did; `Cancelled` means the reply ended before they
 * answered.
 *
 * @property id the id of the question part, so an answer can name it.
 * @property questions the questions, in order.
 * @property state where the question is.
 * @property title a short heading above the questions.
 * @property answers one entry per question once answered or skipped.
 */
public data class MonarchAiQuestionPart(
    public val id: String,
    public val questions: List<MonarchAiQuestionItem>,
    public val state: MonarchAiQuestionState = MonarchAiQuestionState.Pending,
    public val title: String? = null,
    public val answers: List<MonarchAiQuestionAnswer>? = null,
) : MonarchAiPart {
    override val type: String get() = "question"

    /**
     * The person's answers as plain text, one "question answer" line each, for a service that takes the answer as
     * the next user message.
     *
     * @param answers the answers, one per question; a question without one counts as skipped.
     * @param skipped the word for a skipped question.
     */
    public fun answerText(answers: List<MonarchAiQuestionAnswer>, skipped: String = "Skipped"): String =
        questions.joinToString("\n") { question ->
            val answer = answers.firstOrNull { it.questionId == question.id }
            val chosen = answer?.optionIds.orEmpty().map { id ->
                question.options.firstOrNull { it.id == id }?.label ?: id
            } + listOfNotNull(answer?.text?.takeIf { it.isNotEmpty() })
            val value = if (answer == null || answer.skipped || chosen.isEmpty()) skipped else chosen.joinToString(", ")
            "${question.prompt} $value"
        }
}
