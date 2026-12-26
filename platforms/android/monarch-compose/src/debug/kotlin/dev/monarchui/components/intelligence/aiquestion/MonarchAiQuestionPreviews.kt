@file:OptIn(ExperimentalMonarchApi::class)

package dev.monarchui.components.intelligence.aiquestion

import androidx.compose.runtime.Composable
import dev.monarchui.ExperimentalMonarchApi
import dev.monarchui.components.intelligence.aiconversation.MonarchAiQuestionAnswer
import dev.monarchui.components.intelligence.aiconversation.MonarchAiQuestionItem
import dev.monarchui.components.intelligence.aiconversation.MonarchAiQuestionKind
import dev.monarchui.components.intelligence.aiconversation.MonarchAiQuestionOption
import dev.monarchui.components.intelligence.aiconversation.MonarchAiQuestionPart
import dev.monarchui.components.intelligence.aiconversation.MonarchAiQuestionState
import dev.monarchui.internal.preview.MonarchPreviews
import dev.monarchui.internal.preview.PreviewFrame

private val PreviewQuestion = MonarchAiQuestionPart(
    id = "q1",
    title = "Before I draft the update",
    questions = listOf(
        MonarchAiQuestionItem(
            id = "audience",
            prompt = "Who is the update for?",
            kind = MonarchAiQuestionKind.Single,
            options = listOf(
                MonarchAiQuestionOption("team", "The whole team"),
                MonarchAiQuestionOption("leads", "Team leads only"),
                MonarchAiQuestionOption("client", "The client"),
            ),
        ),
    ),
)

@MonarchPreviews
@Composable
internal fun MonarchAiQuestionPreview() {
    PreviewFrame {
        MonarchAiQuestion(part = PreviewQuestion, onAnswer = {})
    }
}

@MonarchPreviews
@Composable
internal fun MonarchAiQuestionAnsweredPreview() {
    PreviewFrame {
        MonarchAiQuestion(
            part = PreviewQuestion.copy(
                state = MonarchAiQuestionState.Answered,
                answers = listOf(MonarchAiQuestionAnswer("audience", optionIds = listOf("leads"))),
            ),
            onAnswer = {},
        )
    }
}
