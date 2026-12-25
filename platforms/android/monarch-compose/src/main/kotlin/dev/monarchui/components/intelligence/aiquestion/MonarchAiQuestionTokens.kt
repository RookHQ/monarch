package dev.monarchui.components.intelligence.aiquestion

import androidx.compose.ui.graphics.Color
import androidx.compose.ui.unit.Dp
import androidx.compose.ui.unit.dp
import dev.monarchui.components.intelligence.aiconversation.MonarchAiQuestionAnswer
import dev.monarchui.components.intelligence.aiconversation.MonarchAiQuestionItem
import dev.monarchui.components.intelligence.aiconversation.MonarchAiQuestionKind
import dev.monarchui.components.intelligence.aiconversation.MonarchAiQuestionState
import dev.monarchui.theme.MonarchColors
import dev.monarchui.tokens.MonarchTokens
import java.io.Serializable

/**
 * What the person has entered for one question so far. Nothing is chosen at first: the person decides.
 *
 * @property optionIds the chosen options.
 * @property text the typed answer, or the person's own answer beside the choices.
 * @property other whether "Something else" is chosen.
 * @property skipped whether the person skipped the question.
 */
internal data class AiQuestionDraft(
    val optionIds: List<String> = emptyList(),
    val text: String = "",
    val other: Boolean = false,
    val skipped: Boolean = false,
) : Serializable {
    private companion object {
        private const val serialVersionUID = 1L
    }
}

/** Component tokens and the pure logic of MonarchAiQuestion. */
internal object MonarchAiQuestionTokens {
    /** The gap between the blocks of the card. */
    val Gap: Dp = MonarchTokens.Space.space3.dp

    /** The gap inside a block. */
    val InnerGap: Dp = MonarchTokens.Space.space1.dp

    /** The gap between the icon and the heading, and between the buttons. */
    val RowGap: Dp = MonarchTokens.Space.space2.dp

    /** The colour of the eyebrow, the position, the asked questions of the summary and a quiet outcome. */
    fun muted(colors: MonarchColors): Color = colors.textMuted

    /** The colour of the question mark: the strong assistant colour. */
    fun icon(colors: MonarchColors): Color = colors.aiStrong

    /** The colour of the outcome line: success once answered, muted otherwise. */
    fun outcomeColor(state: MonarchAiQuestionState, colors: MonarchColors): Color =
        if (state == MonarchAiQuestionState.Answered) colors.successStrong else colors.textMuted

    /** The colour of the required error. */
    fun errorColor(colors: MonarchColors): Color = colors.dangerStrong

    /** The page in view: [page] kept inside the questions. */
    fun index(page: Int, count: Int): Int = page.coerceIn(0, maxOf(0, count - 1))

    /** The answer a draft stands for. An empty draft is a skipped question. */
    fun toAnswer(question: MonarchAiQuestionItem, draft: AiQuestionDraft): MonarchAiQuestionAnswer {
        val skipped = MonarchAiQuestionAnswer(question.id, skipped = true)
        val text = draft.text.trim()
        val typed = text.takeIf { it.isNotEmpty() && (question.kind == MonarchAiQuestionKind.Text || draft.other) }
        return when {
            draft.skipped -> skipped
            question.kind == MonarchAiQuestionKind.Text ->
                typed?.let { MonarchAiQuestionAnswer(question.id, text = it) } ?: skipped
            draft.optionIds.isEmpty() && typed == null -> skipped
            else -> MonarchAiQuestionAnswer(question.id, optionIds = draft.optionIds, text = typed)
        }
    }

    /** The answer of one question as text, for the read-only summary; [skipped] when there is none. */
    fun answerLine(question: MonarchAiQuestionItem, answer: MonarchAiQuestionAnswer?, skipped: String): String {
        if (answer == null || answer.skipped) return skipped
        val chosen = answer.optionIds.map { id -> question.options.firstOrNull { it.id == id }?.label ?: id } +
            listOfNotNull(answer.text?.takeIf { it.isNotEmpty() })
        return if (chosen.isEmpty()) skipped else chosen.joinToString(", ")
    }

    /** The draft after the person picks [optionId] of a single-choice question; `null` is "Something else". */
    fun picked(draft: AiQuestionDraft, optionId: String?): AiQuestionDraft =
        draft.copy(optionIds = listOfNotNull(optionId), other = optionId == null, skipped = false)

    /** The draft after the person ticks or unticks [optionId] of a multiple-choice question. */
    fun toggled(draft: AiQuestionDraft, optionId: String, checked: Boolean): AiQuestionDraft = draft.copy(
        optionIds = if (checked) draft.optionIds - optionId + optionId else draft.optionIds - optionId,
        skipped = false,
    )
}
