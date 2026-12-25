package dev.monarchui.components.intelligence

import androidx.compose.ui.semantics.LiveRegionMode
import androidx.compose.ui.semantics.SemanticsProperties
import androidx.compose.ui.test.SemanticsMatcher
import androidx.compose.ui.test.assert
import androidx.compose.ui.test.hasText
import androidx.compose.ui.test.isHeading
import androidx.compose.ui.test.junit4.v2.createComposeRule
import androidx.compose.ui.test.onNodeWithText
import androidx.compose.ui.test.performClick
import dev.monarchui.ExperimentalMonarchApi
import dev.monarchui.components.intelligence.aiconfidencemeter.MonarchAiConfidenceLevel
import dev.monarchui.components.intelligence.airecommendation.MonarchAiRecommendation
import dev.monarchui.components.intelligence.airecommendation.MonarchAiRecommendationDecision
import dev.monarchui.components.intelligence.airecommendation.MonarchAiRecommendationLabels
import dev.monarchui.components.intelligence.airecommendation.MonarchAiRecommendationOption
import dev.monarchui.components.intelligence.airecommendation.MonarchAiRecommendationTokens
import dev.monarchui.testing.AllThemes
import dev.monarchui.testing.ComponentFixtures
import dev.monarchui.testing.assertTouchTargetAtLeast48dp
import dev.monarchui.testing.fixture
import dev.monarchui.testing.setMonarchContent
import dev.monarchui.theme.MonarchColors
import org.junit.Rule
import org.junit.runner.RunWith
import org.robolectric.RobolectricTestRunner
import kotlin.test.Test
import kotlin.test.assertEquals

@OptIn(ExperimentalMonarchApi::class)
private val Hall = MonarchAiRecommendationOption("harbour", "Harbour Hall", "Seats 80")

@OptIn(ExperimentalMonarchApi::class)
private val Loft = MonarchAiRecommendationOption("loft", "The Loft", "Seats 45")

@OptIn(ExperimentalMonarchApi::class)
internal object MonarchAiRecommendationFixtures : ComponentFixtures {
    override val id = "ai-recommendation"
    override val fixtures = listOf(
        fixture("pending") {
            MonarchAiRecommendation(
                title = "Book Harbour Hall?",
                onAccept = {},
                reason = "It seats 80.",
                confidence = MonarchAiConfidenceLevel.Low,
                option = Hall,
                alternatives = listOf(Loft),
                onDismiss = {},
            )
        },
        fixture("alternatives open", tall = true) {
            MonarchAiRecommendation(
                title = "Book Harbour Hall?",
                onAccept = {},
                option = Hall,
                alternatives = listOf(Loft),
                initiallyOpen = true,
            )
        },
        fixture("dismissed") {
            MonarchAiRecommendation(
                title = "Book Harbour Hall?",
                onAccept = {},
                decision = MonarchAiRecommendationDecision.Dismissed,
            )
        },
    )
}

@OptIn(ExperimentalMonarchApi::class)
@RunWith(RobolectricTestRunner::class)
class MonarchAiRecommendationTest {
    @get:Rule
    val rule = createComposeRule()

    @Test
    fun nothingHappensUntilAcceptAndThePickedOptionIsSent() {
        val accepted = mutableListOf<String?>()
        rule.setMonarchContent {
            MonarchAiRecommendation(
                title = "Book Harbour Hall?",
                onAccept = { accepted += it },
                option = Hall,
                alternatives = listOf(Loft),
            )
        }
        rule.onNodeWithText("Book Harbour Hall?").assert(isHeading())
        rule.onNodeWithText("The Loft").assertDoesNotExist()
        rule.onNodeWithText("Alternatives").assertTouchTargetAtLeast48dp(rule.density)
        rule.onNodeWithText("Alternatives").performClick()
        rule.onNode(hasText("Harbour Hall") and hasText("Suggested · Seats 80")).assertExists()
        rule.onNodeWithText("The Loft").performClick()
        assertEquals(emptyList(), accepted)
        rule.onNodeWithText("Accept").performClick()
        assertEquals(listOf<String?>("loft"), accepted)
        rule.onNodeWithText("Accepted: The Loft")
            .assert(SemanticsMatcher.expectValue(SemanticsProperties.LiveRegion, LiveRegionMode.Polite))
        rule.onNodeWithText("Accept").assertDoesNotExist()
    }

    @Test
    fun dismissLeavesARecordAndStringsCanBeReplaced() {
        var dismissed = 0
        rule.setMonarchContent {
            MonarchAiRecommendation(
                title = "Book it?",
                onAccept = {},
                confidence = MonarchAiConfidenceLevel.Medium,
                confidenceReason = "from 14 bookings",
                onDismiss = { dismissed++ },
                labels = MonarchAiRecommendationLabels(dismiss = "No thanks"),
            )
        }
        rule.onNodeWithText("Medium confidence · from 14 bookings").assertExists()
        rule.onNodeWithText("No thanks").performClick()
        assertEquals(1, dismissed)
        rule.onNodeWithText("Dismissed").assertExists()
    }

    @Test
    fun theBarsAreNeverAConfidenceColour() {
        AllThemes.forEach { theme ->
            val c = MonarchColors(theme.colors)
            assertEquals(c.textDefault, MonarchAiRecommendationTokens.barColor(true, c), theme.id)
            assertEquals(c.bgEmphasis, MonarchAiRecommendationTokens.barColor(false, c), theme.id)
        }
        assertEquals(1, MonarchAiRecommendationTokens.filled(MonarchAiConfidenceLevel.Low))
        assertEquals(3, MonarchAiRecommendationTokens.filled(MonarchAiConfidenceLevel.High))
    }
}
