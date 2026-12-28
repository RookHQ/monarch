package dev.monarchui.components.intelligence

import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.verticalScroll
import androidx.compose.ui.Modifier
import androidx.compose.ui.semantics.SemanticsActions
import androidx.compose.ui.test.junit4.v2.createComposeRule
import androidx.compose.ui.test.onNodeWithContentDescription
import androidx.compose.ui.test.onNodeWithText
import androidx.compose.ui.test.performClick
import androidx.compose.ui.test.performScrollTo
import androidx.compose.ui.test.performSemanticsAction
import androidx.compose.ui.test.performTouchInput
import androidx.compose.ui.test.swipeLeft
import dev.monarchui.ExperimentalMonarchApi
import dev.monarchui.components.charts.linechart.MonarchLineChartSeries
import dev.monarchui.components.intelligence.aiconversation.MonarchAiSourceKind
import dev.monarchui.components.intelligence.aiconversation.MonarchAiSourcePart
import dev.monarchui.components.intelligence.aiinsightdeck.MonarchAiInsight
import dev.monarchui.components.intelligence.aiinsightdeck.MonarchAiInsightChart
import dev.monarchui.components.intelligence.aiinsightdeck.MonarchAiInsightDeck
import dev.monarchui.components.intelligence.aiinsightdeck.MonarchAiInsightDeckStatus
import dev.monarchui.components.intelligence.aiinsightdeck.MonarchAiInsightDeckTokens
import dev.monarchui.components.intelligence.aiinsightdeck.MonarchAiInsightFigure
import dev.monarchui.components.intelligence.aisourcelist.MonarchAiSourceListItem
import dev.monarchui.testing.ComponentFixtures
import dev.monarchui.testing.assertTouchTargetAtLeast48dp
import dev.monarchui.testing.fixture
import dev.monarchui.testing.setMonarchContent
import org.junit.Rule
import org.junit.runner.RunWith
import org.robolectric.RobolectricTestRunner
import kotlin.test.Test
import kotlin.test.assertEquals

@OptIn(ExperimentalMonarchApi::class)
private val Insights = listOf(
    MonarchAiInsight(
        id = "returning",
        text = "Returning customers now place 61% of orders.",
        highlights = listOf("61%"),
        figures = listOf(
            MonarchAiInsightFigure("Returning", "61%", change = 13.0, changeText = "13 pt"),
            MonarchAiInsightFigure("New", "39%", change = -13.0, changeText = "13 pt"),
        ),
        chart = MonarchAiInsightChart(
            title = "Share of orders by week",
            categories = listOf("3 Mar", "10 Mar", "17 Mar"),
            series = listOf(
                MonarchLineChartSeries("a", "Returning", listOf(48.0, 52.0, 61.0)),
                MonarchLineChartSeries("b", "New", listOf(52.0, 48.0, 39.0), dashed = true),
            ),
        ),
        question = "What brought them back?",
        reason = "Compared who placed each order.",
        sources = listOf(
            MonarchAiSourceListItem(MonarchAiSourcePart("s1", "Customer list", kind = MonarchAiSourceKind.Record)),
        ),
    ),
    MonarchAiInsight(id = "steady", text = "Returns are steady at 3% of orders."),
)

@OptIn(ExperimentalMonarchApi::class)
internal object MonarchAiInsightDeckFixtures : ComponentFixtures {
    override val id = "ai-insight-deck"
    override val fixtures = listOf(
        fixture("first insight", tall = true) {
            MonarchAiInsightDeck(insights = Insights, onAsk = { _, _ -> }, onDismiss = {})
        },
        fixture("loading", tall = true) {
            MonarchAiInsightDeck(insights = emptyList(), status = MonarchAiInsightDeckStatus.Loading)
        },
        fixture("error") {
            MonarchAiInsightDeck(insights = emptyList(), status = MonarchAiInsightDeckStatus.Error, onRetry = {})
        },
        fixture("empty") { MonarchAiInsightDeck(insights = emptyList()) },
    )
}

@OptIn(ExperimentalMonarchApi::class)
@RunWith(RobolectricTestRunner::class)
class MonarchAiInsightDeckTest {
    @get:Rule
    val rule = createComposeRule()

    @Test
    fun theButtonsAndASwipeTurnThePageAndItIsSpoken() {
        rule.setMonarchContent { MonarchAiInsightDeck(insights = Insights) }
        rule.onNodeWithText("1 of 2").assertExists()
        rule.onNodeWithContentDescription("Next insight").assertTouchTargetAtLeast48dp(rule.density)
        rule.onNodeWithContentDescription("Next insight").performClick()
        rule.onNodeWithContentDescription("Insight 2 of 2. Returns are steady at 3% of orders.").assertExists()
        rule.onNodeWithContentDescription("Next insight").performClick()
        rule.onNodeWithText("1 of 2").assertExists()
        rule.onNodeWithContentDescription("Insight 1 of 2. Returning customers now place 61% of orders.")
            .performTouchInput { swipeLeft() }
        rule.onNodeWithText("2 of 2").assertExists()
    }

    @Test
    fun askingAndDismissingReportTheInsightAndTheReasonOpens() {
        val asked = mutableListOf<String>()
        val dismissed = mutableListOf<String>()
        rule.setMonarchContent {
            MonarchAiInsightDeck(
                insights = Insights,
                modifier = Modifier.verticalScroll(rememberScrollState()),
                onAsk = { question, _ -> asked += question },
                onDismiss = { dismissed += it.id },
            )
        }
        rule.onNodeWithText("Compared who placed each order.").assertDoesNotExist()
        rule.onNodeWithText("Why this").performScrollTo().performClick()
        rule.onNodeWithText("Compared who placed each order.").assertExists()
        rule.onNodeWithText("What brought them back?").performScrollTo().performClick()
        rule.onNodeWithContentDescription("Dismiss this insight").performSemanticsAction(SemanticsActions.OnClick)
        assertEquals(listOf("What brought them back?"), asked)
        assertEquals(listOf("returning"), dismissed)
    }

    @Test
    fun emptyAndErrorSayWhatHappened() {
        rule.setMonarchContent {
            MonarchAiInsightDeck(insights = emptyList(), status = MonarchAiInsightDeckStatus.Error)
        }
        rule.onNodeWithText("The insights didn’t load.").assertExists()
    }

    @Test
    fun pagesWrapAndAPointReadsInWords() {
        assertEquals(0, MonarchAiInsightDeckTokens.turned(1, 1, 2))
        assertEquals(1, MonarchAiInsightDeckTokens.turned(0, -1, 2))
        val source = MonarchAiInsightDeckTokens.PointSource(
            listOf("3 Mar"),
            listOf("Returning" to listOf(61.0), "New" to listOf(null)),
        ) { "${it.toInt()}%" }
        assertEquals("3 Mar: Returning 61%, New no value", MonarchAiInsightDeckTokens.point(source, 0, "no value"))
    }
}
