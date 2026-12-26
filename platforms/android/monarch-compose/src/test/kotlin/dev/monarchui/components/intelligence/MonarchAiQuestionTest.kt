@file:OptIn(ExperimentalMonarchApi::class)

package dev.monarchui.components.intelligence

import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.verticalScroll
import androidx.compose.runtime.Composable
import androidx.compose.ui.Modifier
import androidx.compose.ui.semantics.SemanticsProperties
import androidx.compose.ui.test.SemanticsMatcher
import androidx.compose.ui.test.assert
import androidx.compose.ui.test.assertCountEquals
import androidx.compose.ui.test.assertIsNotSelected
import androidx.compose.ui.test.assertIsSelected
import androidx.compose.ui.test.hasClickAction
import androidx.compose.ui.test.hasSetTextAction
import androidx.compose.ui.test.hasText
import androidx.compose.ui.test.junit4.v2.createComposeRule
import androidx.compose.ui.test.onAllNodesWithContentDescription
import androidx.compose.ui.test.onNodeWithContentDescription
import androidx.compose.ui.test.onNodeWithText
import androidx.compose.ui.test.performClick
import androidx.compose.ui.test.performScrollTo
import androidx.compose.ui.test.performTextReplacement
import androidx.compose.ui.unit.LayoutDirection
import dev.monarchui.ExperimentalMonarchApi
import dev.monarchui.components.intelligence.aiconversation.MonarchAiConversationMessage
import dev.monarchui.components.intelligence.aiconversation.MonarchAiFinishReason
import dev.monarchui.components.intelligence.aiconversation.MonarchAiMessageCodec
import dev.monarchui.components.intelligence.aiconversation.MonarchAiQuestionAnswer
import dev.monarchui.components.intelligence.aiconversation.MonarchAiQuestionItem
import dev.monarchui.components.intelligence.aiconversation.MonarchAiQuestionKind
import dev.monarchui.components.intelligence.aiconversation.MonarchAiQuestionOption
import dev.monarchui.components.intelligence.aiconversation.MonarchAiQuestionPart
import dev.monarchui.components.intelligence.aiconversation.MonarchAiQuestionState
import dev.monarchui.components.intelligence.aiconversation.MonarchAiReplyEnd
import dev.monarchui.components.intelligence.aiconversation.MonarchAiRole
import dev.monarchui.components.intelligence.aiconversation.MonarchAiStreamEvent
import dev.monarchui.components.intelligence.aiconversation.MonarchAiStreamReducer
import dev.monarchui.components.intelligence.aimessage.MonarchAiMessage
import dev.monarchui.components.intelligence.aiquestion.AiQuestionDraft
import dev.monarchui.components.intelligence.aiquestion.MonarchAiQuestion
import dev.monarchui.components.intelligence.aiquestion.MonarchAiQuestionLabels
import dev.monarchui.components.intelligence.aiquestion.MonarchAiQuestionTokens
import dev.monarchui.testing.AllThemes
import dev.monarchui.testing.ComponentFixtures
import dev.monarchui.testing.LargestFontScale
import dev.monarchui.testing.assertIsBefore
import dev.monarchui.testing.assertTextFullyVisible
import dev.monarchui.testing.assertTouchTargetAtLeast48dp
import dev.monarchui.testing.fixture
import dev.monarchui.testing.setMonarchContent
import dev.monarchui.theme.MonarchColors
import org.junit.Rule
import org.junit.runner.RunWith
import org.robolectric.RobolectricTestRunner
import org.robolectric.annotation.Config
import kotlin.test.Test
import kotlin.test.assertEquals
import kotlin.test.assertTrue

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

private val Channels = MonarchAiQuestionItem(
    id = "channels",
    prompt = "Where should it be announced?",
    kind = MonarchAiQuestionKind.Multiple,
    options = listOf(
        MonarchAiQuestionOption("email", "Email", "To everyone on the list"),
        MonarchAiQuestionOption("blog", "Blog"),
    ),
    allowOther = true,
)

private val Date = MonarchAiQuestionItem(
    id = "date",
    prompt = "What is the launch date?",
    kind = MonarchAiQuestionKind.Text,
    required = true,
    placeholder = "For example 4 March",
)

private fun ask(vararg questions: MonarchAiQuestionItem, title: String? = "Before I draft the update") =
    MonarchAiQuestionPart(id = "q1", questions = questions.toList(), title = title)

/** A modifier that lets a tall card scroll, so every part can be reached. */
@Composable
private fun Modifier.scrolling(): Modifier = verticalScroll(rememberScrollState())

internal object MonarchAiQuestionFixtures : ComponentFixtures {
    override val id = "ai-question"
    override val fixtures = listOf(
        fixture("pick one", tall = true) { MonarchAiQuestion(part = ask(Audience), onAnswer = {}) },
        fixture("pick several, with something else", tall = true) {
            MonarchAiQuestion(part = ask(Channels, Date), onAnswer = {})
        },
        fixture("a required typed answer") { MonarchAiQuestion(part = ask(Date, title = null), onAnswer = {}) },
        fixture("answered and skipped") {
            MonarchAiQuestion(
                part = ask(Audience).copy(
                    state = MonarchAiQuestionState.Answered,
                    answers = listOf(MonarchAiQuestionAnswer("audience", optionIds = listOf("leads"))),
                ),
                onAnswer = {},
            )
            MonarchAiQuestion(part = ask(Date).copy(state = MonarchAiQuestionState.Skipped), onAnswer = {})
        },
        fixture("cancelled, and read-only while waiting") {
            MonarchAiQuestion(part = ask(Date).copy(state = MonarchAiQuestionState.Cancelled), onAnswer = {})
            MonarchAiQuestion(part = ask(Date), onAnswer = {}, readOnly = true)
        },
    )
}

@RunWith(RobolectricTestRunner::class)
@Config(qualifiers = "en-rUS")
class MonarchAiQuestionTest {
    @get:Rule
    val rule = createComposeRule()

    private val tokens = MonarchAiQuestionTokens

    private fun option(text: String) = rule.onNode(hasText(text) and hasClickAction())

    @Test
    fun nothingIsChosenAtFirstAndOneChoiceIsSentWithItsId() {
        val sent = mutableListOf<List<MonarchAiQuestionAnswer>>()
        rule.setMonarchContent {
            MonarchAiQuestion(part = ask(Audience), onAnswer = { sent += it }, modifier = Modifier.scrolling())
        }
        rule.onNodeWithText("The assistant asks").assertExists()
        rule.onNodeWithText("Before I draft the update").assertExists()
        rule.onNodeWithText("Who is the update for?").assertExists()
        listOf("The whole team", "Team leads only", "The client").forEach { option(it).assertIsNotSelected() }
        option("Team leads only").performScrollTo().performClick()
        option("Team leads only").assertIsSelected()
        rule.onNodeWithText("Send answer").performScrollTo().performClick()
        assertEquals(listOf(listOf(MonarchAiQuestionAnswer("audience", optionIds = listOf("leads")))), sent)
        rule.onNodeWithText("Answered").assertExists()
        rule.onNodeWithText("Team leads only").assertExists()
        rule.onNodeWithText("Send answer").assertDoesNotExist()
    }

    @Test
    fun skippingEveryQuestionCallsOnSkipOrSendsTheSkippedAnswers() {
        var skipped = 0
        val sent = mutableListOf<List<MonarchAiQuestionAnswer>>()
        rule.setMonarchContent {
            MonarchAiQuestion(
                part = ask(Audience),
                onAnswer = { sent += it },
                modifier = Modifier.scrolling(),
                onSkip = { skipped++ },
            )
        }
        rule.onNodeWithText("Skip").performScrollTo().performClick()
        assertEquals(1, skipped)
        assertTrue(sent.isEmpty())
        rule.onNode(hasText("Skipped") and SemanticsMatcher.keyIsDefined(SemanticsProperties.LiveRegion)).assertExists()
    }

    @Test
    fun withoutOnSkipTheSkippedAnswersAreSent() {
        val sent = mutableListOf<List<MonarchAiQuestionAnswer>>()
        rule.setMonarchContent {
            MonarchAiQuestion(part = ask(Audience), onAnswer = { sent += it }, modifier = Modifier.scrolling())
        }
        rule.onNodeWithText("Send answer").performScrollTo().performClick()
        assertEquals(listOf(listOf(MonarchAiQuestionAnswer("audience", skipped = true))), sent)
    }

    @Test
    fun severalQuestionsShowOneAtATimeWithBackAndNext() {
        val sent = mutableListOf<List<MonarchAiQuestionAnswer>>()
        rule.setMonarchContent {
            MonarchAiQuestion(part = ask(Channels, Date), onAnswer = { sent += it }, modifier = Modifier.scrolling())
        }
        rule.onNodeWithText("1 of 2").assertExists()
        rule.onNodeWithText("Back").assertDoesNotExist()
        rule.onNodeWithText("What is the launch date?").assertDoesNotExist()
        option("Email").performScrollTo().performClick()
        option("Something else").performScrollTo().performClick()
        rule.onNode(hasSetTextAction()).performScrollTo().performTextReplacement("  The forum ")
        rule.onNodeWithText("Next").performScrollTo().performClick()
        rule.onNodeWithText("2 of 2").assertExists()
        // Read on the prompt, and announced once as the question comes into view.
        rule.onAllNodesWithContentDescription("Question 2 of 2: What is the launch date?", useUnmergedTree = true)
            .assertCountEquals(2)
        // A required question has no Skip and needs an answer.
        rule.onNodeWithText("Skip").assertDoesNotExist()
        rule.onNodeWithText("Send answers").performScrollTo().performClick()
        rule.onNodeWithText("Write an answer to continue.").assertExists()
        assertTrue(sent.isEmpty())
        rule.onNode(hasSetTextAction()).performScrollTo().performTextReplacement("4 March")
        rule.onNodeWithText("Write an answer to continue.").assertDoesNotExist()
        rule.onNodeWithText("Back").performScrollTo().performClick()
        rule.onNodeWithText("1 of 2").assertExists()
        rule.onNodeWithText("Next").performScrollTo().performClick()
        rule.onNodeWithText("Send answers").performScrollTo().performClick()
        assertEquals(
            listOf(
                listOf(
                    MonarchAiQuestionAnswer("channels", optionIds = listOf("email"), text = "The forum"),
                    MonarchAiQuestionAnswer("date", text = "4 March"),
                ),
            ),
            sent,
        )
    }

    @Test
    fun aRequiredChoiceAsksForAnOption() {
        rule.setMonarchContent {
            MonarchAiQuestion(
                part = ask(Audience.copy(required = true)),
                onAnswer = {},
                modifier = Modifier.scrolling(),
            )
        }
        rule.onNodeWithText("Skip").assertDoesNotExist()
        rule.onNodeWithText("Send answer").performScrollTo().performClick()
        rule.onNodeWithText("Choose an option to continue.")
            .assert(SemanticsMatcher.keyIsDefined(SemanticsProperties.Error))
    }

    @Test
    fun theCardAnnouncesItselfOnceAndIsReadOnlyWithoutAWayToAnswer() {
        rule.setMonarchContent { MonarchAiQuestion(part = ask(Audience), onAnswer = {}, readOnly = true) }
        rule.onNodeWithContentDescription("The assistant has a question: Who is the update for?").assertExists()
        rule.onNodeWithText("Send answer").assertDoesNotExist()
        rule.onNodeWithText("The whole team").assertDoesNotExist()
        rule.onAllNodes(hasText("Waiting for an answer")).fetchSemanticsNodes().let { assertTrue(it.isNotEmpty()) }
    }

    @Test
    fun theOutcomesAreWordsAndLabelsReplaceTheBuiltInStrings() {
        rule.setMonarchContent {
            MonarchAiQuestion(
                part = ask(Audience, title = null).copy(state = MonarchAiQuestionState.Cancelled),
                onAnswer = {},
                labels = MonarchAiQuestionLabels(eyebrow = "", title = "Eine Frage", cancelled = "Nicht mehr nötig"),
            )
        }
        rule.onNodeWithText("The assistant asks").assertDoesNotExist()
        rule.onNodeWithText("Eine Frage").assertExists()
        rule.onAllNodes(hasText("Nicht mehr nötig")).fetchSemanticsNodes().let { assertTrue(it.isNotEmpty()) }
    }

    @Test
    fun theButtonsAreFullTargetsAndTheTextIsNotCut() {
        rule.setMonarchContent(fontScale = LargestFontScale) {
            MonarchAiQuestion(part = ask(Audience), onAnswer = {}, modifier = Modifier.scrolling())
        }
        rule.onNodeWithText("Skip").assertTouchTargetAtLeast48dp(rule.density)
        rule.onNodeWithText("Send answer").assertTouchTargetAtLeast48dp(rule.density)
        option("The client").assertTouchTargetAtLeast48dp(rule.density)
        rule.onNodeWithText("Who is the update for?").assertTextFullyVisible()
    }

    @Test
    fun skipComesBeforeSendRightToLeft() {
        rule.setMonarchContent(layoutDirection = LayoutDirection.Rtl) {
            MonarchAiQuestion(part = ask(Audience), onAnswer = {})
        }
        rule.onNodeWithText("Skip").assertIsBefore(rule.onNodeWithText("Send answer"), LayoutDirection.Rtl)
    }

    @Test
    fun aDraftBecomesAnAnswerAndAnEmptyOneIsSkipped() {
        val skipped = MonarchAiQuestionAnswer("audience", skipped = true)
        assertEquals(skipped, tokens.toAnswer(Audience, AiQuestionDraft()))
        assertEquals(skipped, tokens.toAnswer(Audience, AiQuestionDraft(optionIds = listOf("team"), skipped = true)))
        // "Something else" without text is no answer; the text counts only while it is chosen.
        assertEquals(skipped, tokens.toAnswer(Audience, AiQuestionDraft(other = true, text = " ")))
        assertEquals(
            MonarchAiQuestionAnswer("audience", optionIds = listOf("team")),
            tokens.toAnswer(Audience, AiQuestionDraft(optionIds = listOf("team"), text = "left over")),
        )
        assertEquals(
            MonarchAiQuestionAnswer("date", text = "4 March"),
            tokens.toAnswer(Date, AiQuestionDraft(text = " 4 March ")),
        )
        assertEquals(listOf("a", "b"), tokens.toggled(AiQuestionDraft(listOf("a")), "b", checked = true).optionIds)
        assertEquals(listOf("b"), tokens.toggled(AiQuestionDraft(listOf("a", "b")), "a", checked = false).optionIds)
        assertTrue(tokens.picked(AiQuestionDraft(listOf("a")), null).other)
        val both = MonarchAiQuestionAnswer("channels", optionIds = listOf("email"), text = "The forum")
        assertEquals("Email, The forum", tokens.answerLine(Channels, both, "Skipped"))
        assertEquals("Skipped", tokens.answerLine(Channels, null, "Skipped"))
        AllThemes.forEach { theme ->
            val colors = MonarchColors(theme.colors)
            assertEquals(colors.successStrong, tokens.outcomeColor(MonarchAiQuestionState.Answered, colors))
            assertEquals(colors.textMuted, tokens.outcomeColor(MonarchAiQuestionState.Skipped, colors))
            assertEquals(colors.dangerStrong, tokens.errorColor(colors))
            assertEquals(colors.aiStrong, tokens.icon(colors))
        }
    }

    private fun reply(vararg parts: MonarchAiQuestionPart) = MonarchAiConversationMessage(
        id = "m1",
        role = MonarchAiRole.Assistant,
        parts = parts.toList(),
        createdAt = "2026-03-02T10:00:00.000Z",
    )

    @Test
    fun aQuestionPartMergesByIdAndAStoppedReplyCancelsIt() {
        val first = ask(Audience)
        val echoed = MonarchAiQuestionPart(
            id = "q1",
            questions = listOf(Audience),
            state = MonarchAiQuestionState.Answered,
            answers = listOf(MonarchAiQuestionAnswer("audience", optionIds = listOf("team"))),
        )
        val merged = MonarchAiStreamReducer.apply(MonarchAiStreamEvent.Part(echoed), reply(first)).parts.single()
        assertEquals(echoed.copy(title = "Before I draft the update"), merged)
        val stopped = MonarchAiStreamReducer.finishParts(listOf(first), MonarchAiReplyEnd.Aborted).single()
        assertEquals(MonarchAiQuestionState.Cancelled, (stopped as MonarchAiQuestionPart).state)
        val done = MonarchAiStreamReducer.finishParts(listOf(first), MonarchAiReplyEnd.Done, MonarchAiFinishReason.Stop)
        assertEquals(first, done.single())
    }

    @Test
    fun aQuestionPartSurvivesTheWebsJsonAndWritesItsAnswersAsText() {
        val part = ask(Channels, Date).copy(
            state = MonarchAiQuestionState.Answered,
            answers = listOf(
                MonarchAiQuestionAnswer("channels", optionIds = listOf("email"), text = "The forum"),
                MonarchAiQuestionAnswer("date", skipped = true),
            ),
        )
        val json = MonarchAiMessageCodec.encode(reply(part))
        assertTrue(json.toJsonString().contains("\"type\":\"question\""))
        assertEquals(reply(part), MonarchAiMessageCodec.decode(json))
        assertEquals(
            "Where should it be announced? Email, The forum\nWhat is the launch date? Skipped",
            part.answerText(part.answers.orEmpty()),
        )
    }

    @Test
    fun theMessageShowsTheQuestionAndReportsTheAnswerById() {
        val answered = mutableListOf<String>()
        rule.setMonarchContent {
            MonarchAiMessage(
                message = reply(ask(Audience)),
                modifier = Modifier.scrolling(),
                showActions = false,
                onAnswerQuestion = { id, answers -> answered += "$id ${answers.single().optionIds}" },
            )
        }
        option("The client").performScrollTo().performClick()
        rule.onNodeWithText("Send answer").performScrollTo().performClick()
        assertEquals(listOf("q1 [client]"), answered)
    }

    @Test
    fun withoutAHandlerTheMessageShowsTheQuestionReadOnly() {
        rule.setMonarchContent { MonarchAiMessage(message = reply(ask(Audience)), showActions = false) }
        rule.onNodeWithText("Send answer").assertDoesNotExist()
        rule.onNodeWithText("Who is the update for?").assertExists()
    }
}
