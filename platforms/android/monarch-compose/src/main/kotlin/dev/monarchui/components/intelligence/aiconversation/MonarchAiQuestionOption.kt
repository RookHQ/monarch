package dev.monarchui.components.intelligence.aiconversation

/**
 * One choice of a `Single` or `Multiple` question.
 *
 * @property id the id of the choice.
 * @property label the choice, in plain words.
 * @property description one more line under the label.
 */
public data class MonarchAiQuestionOption(
    public val id: String,
    public val label: String,
    public val description: String? = null,
)
