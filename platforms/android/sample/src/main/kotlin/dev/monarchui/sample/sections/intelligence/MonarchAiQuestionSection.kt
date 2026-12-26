@file:OptIn(ExperimentalMonarchApi::class)

package dev.monarchui.sample.sections.intelligence

import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableIntStateOf
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.saveable.rememberSaveable
import androidx.compose.runtime.setValue
import dev.monarchui.ExperimentalMonarchApi
import dev.monarchui.components.actions.button.MonarchButton
import dev.monarchui.components.intelligence.aiconversation.MonarchAiQuestionItem
import dev.monarchui.components.intelligence.aiconversation.MonarchAiQuestionKind
import dev.monarchui.components.intelligence.aiconversation.MonarchAiQuestionOption
import dev.monarchui.components.intelligence.aiconversation.MonarchAiQuestionPart
import dev.monarchui.components.intelligence.aiquestion.MonarchAiQuestion
import dev.monarchui.components.typography.text.MonarchText
import dev.monarchui.sample.CatalogueCaption
import dev.monarchui.sample.CataloguePage

private val Audience = MonarchAiQuestionItem(
    id = "audience",
    prompt = "Who is the update for?",
    kind = MonarchAiQuestionKind.Single,
    options = listOf(
        MonarchAiQuestionOption("team", "The whole team"),
        MonarchAiQuestionOption("leads", "Team leads only"),
        MonarchAiQuestionOption("client", "The client"),
    ),
)

private val Details = listOf(
    MonarchAiQuestionItem(
        id = "channels",
        prompt = "Where should the launch be announced?",
        kind = MonarchAiQuestionKind.Multiple,
        options = listOf(
            MonarchAiQuestionOption("email", "Email", "To everyone on the list"),
            MonarchAiQuestionOption("blog", "Blog"),
        ),
        allowOther = true,
    ),
    MonarchAiQuestionItem(
        id = "date",
        prompt = "What is the launch date?",
        kind = MonarchAiQuestionKind.Text,
        required = true,
        placeholder = "For example 4 March",
    ),
)

/** The catalogue page of AiQuestion. */
object MonarchAiQuestionSection : CataloguePage {
    override val title = "AiQuestion"

    @Composable
    override fun Content() {
        var round by rememberSaveable { mutableIntStateOf(0) }
        var result by rememberSaveable { mutableStateOf("") }
        CatalogueCaption("Pick one")
        MonarchAiQuestion(
            part = MonarchAiQuestionPart("one-$round", listOf(Audience), title = "Before I draft the update"),
            onAnswer = { answers -> result = "Answered: " + answers.joinToString { it.optionIds.joinToString() } },
            onSkip = { result = "Skipped" },
        )
        CatalogueCaption("Several questions, one at a time")
        MonarchAiQuestion(
            part = MonarchAiQuestionPart("several-$round", Details, title = "A few details for the launch plan"),
            onAnswer = { answers -> result = "Answered ${answers.count { !it.skipped }} of ${answers.size}" },
        )
        if (result.isNotEmpty()) MonarchText(text = result)
        MonarchButton(
            text = "Ask again",
            onClick = {
                round++
                result = ""
            },
        )
    }
}
