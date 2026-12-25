package dev.monarchui.components.intelligence

import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.verticalScroll
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.setValue
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.semantics.SemanticsActions
import androidx.compose.ui.test.assertIsNotEnabled
import androidx.compose.ui.test.junit4.v2.createComposeRule
import androidx.compose.ui.test.onNodeWithContentDescription
import androidx.compose.ui.test.onNodeWithText
import androidx.compose.ui.test.performSemanticsAction
import dev.monarchui.ExperimentalMonarchApi
import dev.monarchui.components.intelligence.aifinetune.MonarchAiFineTune
import dev.monarchui.components.intelligence.aifinetune.MonarchAiFineTuneDecision
import dev.monarchui.components.intelligence.aifinetune.MonarchAiFineTuneField
import dev.monarchui.components.intelligence.aifinetune.MonarchAiFineTuneOption
import dev.monarchui.components.intelligence.aifinetune.MonarchAiFineTuneProposal
import dev.monarchui.components.intelligence.aifinetune.MonarchAiFineTuneSection
import dev.monarchui.components.intelligence.aifinetune.MonarchAiFineTuneTokens
import dev.monarchui.components.intelligence.aifinetune.MonarchAiFineTuneValue
import dev.monarchui.testing.ComponentFixtures
import dev.monarchui.testing.fixture
import dev.monarchui.testing.setMonarchContent
import org.junit.Rule
import org.junit.runner.RunWith
import org.robolectric.RobolectricTestRunner
import java.util.Locale
import kotlin.test.Test
import kotlin.test.assertEquals

@OptIn(ExperimentalMonarchApi::class)
private val Layout = listOf(
    MonarchAiFineTuneSection(
        id = "layout",
        title = "Layout",
        fields = listOf(
            MonarchAiFineTuneField.Choice(
                "direction",
                "Direction",
                listOf(MonarchAiFineTuneOption("row", "Across"), MonarchAiFineTuneOption("column", "Down")),
            ),
            MonarchAiFineTuneField.Number("padding", "Padding", minimum = 0.0, unit = "px"),
        ),
    ),
)

@OptIn(ExperimentalMonarchApi::class)
private val Content = listOf(
    MonarchAiFineTuneSection(
        id = "content",
        title = "Content",
        fields = listOf(
            MonarchAiFineTuneField.Text("heading", "Heading"),
            MonarchAiFineTuneField.Color(
                "fill",
                "Fill",
                listOf(MonarchAiFineTuneOption("surface", "Surface", Color.Transparent)),
            ),
            MonarchAiFineTuneField.Toggle("outline", "Outline"),
        ),
    ),
)

@OptIn(ExperimentalMonarchApi::class)
private val Values = mapOf(
    "direction" to MonarchAiFineTuneValue.Text("row"),
    "padding" to MonarchAiFineTuneValue.Number(16.0),
    "heading" to MonarchAiFineTuneValue.Text("Office closed Friday"),
    "fill" to MonarchAiFineTuneValue.Text("surface"),
    "outline" to MonarchAiFineTuneValue.Flag(true),
)

@OptIn(ExperimentalMonarchApi::class)
private val Proposal = MonarchAiFineTuneProposal(
    id = "p1",
    values = mapOf("padding" to MonarchAiFineTuneValue.Number(24.0)),
    note = "More room.",
)

@OptIn(ExperimentalMonarchApi::class)
internal object MonarchAiFineTuneFixtures : ComponentFixtures {
    override val id = "ai-fine-tune"
    override val fixtures = listOf(
        fixture("suggested", tall = true) {
            MonarchAiFineTune(Layout, Values, onValuesChange = { _, _ -> }, proposal = Proposal, onAsk = {})
        },
        fixture("content fields", tall = true) {
            MonarchAiFineTune(Content, Values, onValuesChange = { _, _ -> }, title = "Notice")
        },
    )
}

@OptIn(ExperimentalMonarchApi::class)
@RunWith(RobolectricTestRunner::class)
class MonarchAiFineTuneTest {
    @get:Rule
    val rule = createComposeRule()

    private fun click(text: String) = rule.onNodeWithText(text).performSemanticsAction(SemanticsActions.OnClick)

    @Test
    fun aSuggestionCountsOnlyOnceAcceptedAndCanBeUndone() {
        var values by mutableStateOf<Map<String, MonarchAiFineTuneValue>>(Values)
        val decisions = mutableListOf<MonarchAiFineTuneDecision>()
        rule.setMonarchContent {
            MonarchAiFineTune(
                sections = Layout,
                values = values,
                onValuesChange = { next, _ -> values = next },
                modifier = Modifier.verticalScroll(rememberScrollState()),
                proposal = Proposal,
                onDecide = { decision, _ -> decisions += decision },
            )
        }
        rule.onNodeWithText("Undo").assertIsNotEnabled()
        rule.onNodeWithText("Was 16\u00a0px").assertExists()
        assertEquals(MonarchAiFineTuneValue.Number(16.0), values["padding"])
        rule.onNodeWithContentDescription("Accept Padding 24\u00a0px")
            .performSemanticsAction(SemanticsActions.OnClick)
        rule.waitForIdle()
        assertEquals(MonarchAiFineTuneValue.Number(24.0), values["padding"])
        rule.onNodeWithText("Was 16\u00a0px").assertDoesNotExist()
        click("Undo")
        rule.waitForIdle()
        assertEquals(MonarchAiFineTuneValue.Number(16.0), values["padding"])
        rule.onNodeWithText("Was 16\u00a0px").assertExists()
        click("Go back")
        rule.waitForIdle()
        assertEquals(MonarchAiFineTuneValue.Number(16.0), values["padding"])
        assertEquals(listOf(MonarchAiFineTuneDecision.Accepted, MonarchAiFineTuneDecision.Reverted), decisions)
    }

    @Test
    fun valuesReadWithUnitsAndOnlyOpenSuggestionsAreReviewed() {
        assertEquals("100%", MonarchAiFineTuneTokens.number(100.0, "%", Locale.UK))
        val fields = Layout.flatMap { it.fields }
        val open = MonarchAiFineTuneTokens.inReview(fields, Proposal, Values, emptySet())
        assertEquals(listOf("padding"), open.map { it.id })
        assertEquals(emptyList(), MonarchAiFineTuneTokens.inReview(fields, Proposal, Values, setOf("padding")))
    }
}
