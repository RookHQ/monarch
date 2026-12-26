package dev.monarchui.components.intelligence.aiconversation

/**
 * One question the assistant asks the person.
 *
 * @property id the id of the question.
 * @property prompt the question, in plain words.
 * @property kind how it is answered: one option, several, or typed text.
 * @property options the choices of a `Single` or `Multiple` question.
 * @property allowOther lets the person type their own answer besides the choices.
 * @property required the question cannot be skipped.
 * @property placeholder the placeholder of the text field.
 */
public data class MonarchAiQuestionItem(
    public val id: String,
    public val prompt: String,
    public val kind: MonarchAiQuestionKind,
    public val options: List<MonarchAiQuestionOption> = emptyList(),
    public val allowOther: Boolean = false,
    public val required: Boolean = false,
    public val placeholder: String? = null,
)
