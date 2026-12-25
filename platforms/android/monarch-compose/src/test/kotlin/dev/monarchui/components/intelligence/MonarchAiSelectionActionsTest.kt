package dev.monarchui.components.intelligence

import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.semantics.SemanticsActions
import androidx.compose.ui.test.junit4.v2.createComposeRule
import androidx.compose.ui.test.onNodeWithContentDescription
import androidx.compose.ui.test.onNodeWithText
import androidx.compose.ui.test.performSemanticsAction
import androidx.compose.ui.text.TextRange
import androidx.compose.ui.text.input.TextFieldValue
import dev.monarchui.ExperimentalMonarchApi
import dev.monarchui.components.intelligence.aiselectionactions.MonarchAiSelectionActions
import dev.monarchui.components.intelligence.aiselectionactions.MonarchAiSelectionActionsTokens
import dev.monarchui.components.intelligence.aiselectionactions.MonarchAiSelectionRequest
import dev.monarchui.components.intelligence.aiselectionactions.MonarchAiSelectionResult
import dev.monarchui.testing.ComponentFixtures
import dev.monarchui.testing.fixture
import dev.monarchui.testing.setMonarchContent
import org.junit.Rule
import org.junit.runner.RunWith
import org.robolectric.RobolectricTestRunner
import kotlin.test.Test
import kotlin.test.assertEquals
import kotlin.test.assertNull

private const val Note = "Volunteers should arrive at eight in the morning."

@OptIn(ExperimentalMonarchApi::class)
internal object MonarchAiSelectionActionsFixtures : ComponentFixtures {
    override val id = "ai-selection-actions"
    override val fixtures = listOf(
        fixture("no selection") {
            MonarchAiSelectionActions(TextFieldValue(Note), {}, { MonarchAiSelectionResult.Answer("") })
        },
        fixture("passage selected", tall = true) {
            MonarchAiSelectionActions(
                TextFieldValue(Note, TextRange(0, Note.length)),
                {},
                { MonarchAiSelectionResult.Answer("") },
                label = "Note to volunteers",
            )
        },
    )
}

@OptIn(ExperimentalMonarchApi::class)
@RunWith(RobolectricTestRunner::class)
class MonarchAiSelectionActionsTest {
    @get:Rule
    val rule = createComposeRule()

    private var text = Note
    private val requests = mutableListOf<MonarchAiSelectionRequest>()

    private fun click(text: String) = rule.onNodeWithText(text).performSemanticsAction(SemanticsActions.OnClick)

    private fun show(result: MonarchAiSelectionResult?) {
        rule.setMonarchContent {
            var value by remember { mutableStateOf(TextFieldValue(Note, TextRange(0, 10))) }
            MonarchAiSelectionActions(
                value = value,
                onValueChange = {
                    value = it
                    text = it.text
                },
                onRequest = {
                    requests += it
                    result ?: error("no answer")
                },
            )
        }
    }

    @Test
    fun aSuggestionChangesNothingUntilAcceptedAndCanBeUndone() {
        show(MonarchAiSelectionResult.Replacement("Helpers"))
        click("Improve")
        rule.waitForIdle()
        assertEquals("Volunteers", requests.single().selection)
        rule.onNodeWithText("Helpers").assertExists()
        assertEquals(Note, text)
        click("Accept")
        rule.waitForIdle()
        assertEquals(Note.replaceFirst("Volunteers", "Helpers"), text)
        click("Undo")
        rule.waitForIdle()
        assertEquals(Note, text)
    }

    @Test
    fun aFailureOffersToTryAgain() {
        show(null)
        click("Improve")
        rule.waitForIdle()
        rule.onNodeWithText("That didn’t work.").assertExists()
        click("Try again")
        rule.waitForIdle()
        assertEquals(2, requests.size)
        click("Dismiss")
        rule.onNodeWithContentDescription("More actions").assertExists()
    }

    @Test
    fun aChangedTextIsNotOverwritten() {
        assertEquals("abXd", MonarchAiSelectionActionsTokens.replaced("abcd", 2, "c", "X"))
        assertNull(MonarchAiSelectionActionsTokens.replaced("abzd", 2, "c", "X"))
    }
}
