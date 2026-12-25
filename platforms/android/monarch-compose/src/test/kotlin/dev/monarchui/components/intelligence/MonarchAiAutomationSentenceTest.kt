package dev.monarchui.components.intelligence

import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.verticalScroll
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Modifier
import androidx.compose.ui.semantics.SemanticsActions
import androidx.compose.ui.test.junit4.v2.createComposeRule
import androidx.compose.ui.test.onNodeWithContentDescription
import androidx.compose.ui.test.onNodeWithText
import androidx.compose.ui.test.performSemanticsAction
import dev.monarchui.ExperimentalMonarchApi
import dev.monarchui.components.intelligence.aiautomationsentence.AiSentenceModel
import dev.monarchui.components.intelligence.aiautomationsentence.MonarchAiAutomationSentence
import dev.monarchui.components.intelligence.aiautomationsentence.MonarchAiAutomationTestResult
import dev.monarchui.components.intelligence.aiflow.MonarchAiAutomation
import dev.monarchui.components.intelligence.aiflow.MonarchAiAutomationStep
import dev.monarchui.components.intelligence.aiflow.MonarchAiAutomationTrigger
import dev.monarchui.testing.ComponentFixtures
import dev.monarchui.testing.fixture
import dev.monarchui.testing.setMonarchContent
import org.junit.Rule
import org.junit.runner.RunWith
import org.robolectric.RobolectricTestRunner
import kotlin.test.Test
import kotlin.test.assertEquals

@OptIn(ExperimentalMonarchApi::class)
private val Complete = MonarchAiAutomation(
    trigger = MonarchAiAutomationTrigger("start", "form.submitted", mapOf("form" to "contact")),
    steps = listOf(
        MonarchAiAutomationStep.Action("desk", "message.send", mapOf("channel" to "front")),
        MonarchAiAutomationStep.Action("owner", "person.assign", mapOf("person" to "jonas")),
    ),
)

@OptIn(ExperimentalMonarchApi::class)
internal object MonarchAiAutomationSentenceFixtures : ComponentFixtures {
    override val id = "ai-automation-sentence"
    override val fixtures = listOf(
        fixture("empty", tall = true) {
            MonarchAiAutomationSentence(MonarchAiAutomation(), AiAutomationTestCatalog, {})
        },
        fixture("missing", tall = true) {
            MonarchAiAutomationSentence(
                MonarchAiAutomation(
                    MonarchAiAutomationTrigger("start", "form.submitted"),
                    listOf(MonarchAiAutomationStep.Action("desk", "message.send")),
                ),
                AiAutomationTestCatalog,
                {},
                onEnabledChange = { _, _ -> },
                onTest = { MonarchAiAutomationTestResult(true) },
            )
        },
        fixture("complete", tall = true) {
            MonarchAiAutomationSentence(
                Complete,
                AiAutomationTestCatalog,
                {},
                onEnabledChange = { _, _ -> },
                onTest = { MonarchAiAutomationTestResult(true) },
            )
        },
    )
}

@OptIn(ExperimentalMonarchApi::class)
@RunWith(RobolectricTestRunner::class)
class MonarchAiAutomationSentenceTest {
    @get:Rule
    val rule = createComposeRule()

    private var value = MonarchAiAutomation()

    private fun show(start: MonarchAiAutomation, onTest: Boolean = false) {
        value = start
        rule.setMonarchContent {
            var current by remember { mutableStateOf(start) }
            MonarchAiAutomationSentence(
                value = current,
                catalog = AiAutomationTestCatalog,
                onValueChange = {
                    current = it
                    value = it
                },
                modifier = Modifier.verticalScroll(rememberScrollState()),
                onEnabledChange = { _, _ -> },
                onTest = if (onTest) ({ MonarchAiAutomationTestResult(true) }) else null,
            )
        }
    }

    private fun click(text: String) = rule.onNodeWithText(text).performSemanticsAction(SemanticsActions.OnClick)

    @Test
    fun suggestionsBuildTheSentenceAndUndoTakesItBack() {
        show(MonarchAiAutomation())
        click("a form is submitted")
        click("send a message")
        rule.waitForIdle()
        assertEquals("message.send", (value.steps.single() as MonarchAiAutomationStep.Action).type)
        rule.onNodeWithContentDescription("a channel (missing)").assertExists()
        click("Undo")
        rule.waitForIdle()
        assertEquals(emptyList(), value.steps)
    }

    @Test
    fun whatIsMissingStopsItBeingTurnedOn() {
        show(MonarchAiAutomation(MonarchAiAutomationTrigger("start", "form.submitted")))
        click("Turn on")
        rule.waitForIdle()
        rule.onNodeWithText("Still to fill in: what it does").assertExists()
        assertEquals(false, value.enabled)
    }

    @Test
    fun aCompleteOneCanBeTestedAndTurnedOn() {
        show(Complete, onTest = true)
        click("Test")
        rule.waitForIdle()
        rule.onNodeWithText("The test worked.").assertExists()
        click("Turn on")
        rule.waitForIdle()
        assertEquals(true, value.enabled)
    }

    @Test
    fun joiningWordsAreSkippedWhenTyping() {
        assertEquals("send", AiSentenceModel.typed(", and then send", listOf("and then", "then")))
    }
}
