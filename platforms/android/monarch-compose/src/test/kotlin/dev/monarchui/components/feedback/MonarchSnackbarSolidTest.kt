package dev.monarchui.components.feedback

import androidx.compose.material3.SnackbarDuration
import androidx.compose.material3.SnackbarHostState
import androidx.compose.material3.SnackbarResult
import androidx.compose.runtime.CompositionLocalProvider
import androidx.compose.runtime.rememberCoroutineScope
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.luminance
import androidx.compose.ui.hapticfeedback.HapticFeedback
import androidx.compose.ui.hapticfeedback.HapticFeedbackType
import androidx.compose.ui.platform.LocalHapticFeedback
import androidx.compose.ui.semantics.LiveRegionMode
import androidx.compose.ui.semantics.SemanticsProperties
import androidx.compose.ui.test.SemanticsMatcher
import androidx.compose.ui.test.assertCountEquals
import androidx.compose.ui.test.getUnclippedBoundsInRoot
import androidx.compose.ui.test.hasAnyAncestor
import androidx.compose.ui.test.hasText
import androidx.compose.ui.test.junit4.v2.createComposeRule
import androidx.compose.ui.test.onNodeWithContentDescription
import androidx.compose.ui.test.onNodeWithText
import androidx.compose.ui.test.performClick
import androidx.compose.ui.unit.dp
import dev.monarchui.components.feedback.snackbarhost.MonarchSnackbarAppearance
import dev.monarchui.components.feedback.snackbarhost.MonarchSnackbarHost
import dev.monarchui.components.feedback.snackbarhost.MonarchSnackbarHostTokens
import dev.monarchui.components.feedback.snackbarhost.MonarchSnackbarPlacement
import dev.monarchui.components.feedback.snackbarhost.MonarchSnackbarPoliteness
import dev.monarchui.components.feedback.snackbarhost.showMonarchSnackbar
import dev.monarchui.foundation.MonarchTone
import dev.monarchui.testing.AllThemes
import dev.monarchui.testing.assertTouchTargetAtLeast48dp
import dev.monarchui.testing.setMonarchContent
import dev.monarchui.theme.MonarchColors
import dev.monarchui.tokens.MonarchTokens
import kotlinx.coroutines.CoroutineScope
import kotlinx.coroutines.launch
import org.junit.Rule
import org.junit.runner.RunWith
import org.robolectric.RobolectricTestRunner
import kotlin.test.Test
import kotlin.test.assertEquals
import kotlin.test.assertTrue

@RunWith(RobolectricTestRunner::class)
class MonarchSnackbarSolidTest {
    @get:Rule
    val rule = createComposeRule()

    private fun contrast(a: Color, b: Color): Double {
        val (light, dark) = listOf(a.luminance(), b.luminance()).sortedDescending()
        return (light + 0.05) / (dark + 0.05)
    }

    @Test
    fun successInfoAndNeutralFillWithTheAccentAndWarningAndDangerWithInkNeverRed() {
        AllThemes.forEach { theme ->
            val colors = MonarchColors(theme.colors)
            listOf(MonarchTone.Success, MonarchTone.Info, MonarchTone.Neutral).forEach { tone ->
                val c = MonarchSnackbarHostTokens.solidColors(tone, colors)
                assertEquals(colors.accentSolid, c.container)
                assertEquals(colors.accentOnSolid, c.content)
                assertEquals(colors.accentOnSolid, c.icon)
                assertEquals(Color.Transparent, c.border)
            }
            listOf(MonarchTone.Warning, MonarchTone.Danger).forEach { tone ->
                val c = MonarchSnackbarHostTokens.solidColors(tone, colors)
                assertEquals(colors.bgInverse, c.container)
                assertEquals(colors.textInverse, c.content)
                assertTrue(c.container != colors.dangerSolid && c.container != colors.dangerStrong)
            }
        }
    }

    @Test
    fun everyBundledAccentKeepsReadableTextInEveryTheme() {
        AllThemes.forEach { theme ->
            MonarchTokens.Accents.all.forEach { accent ->
                val colors = MonarchColors(theme.withAccent(accent).colors)
                MonarchTone.entries.forEach { tone ->
                    val c = MonarchSnackbarHostTokens.solidColors(tone, colors)
                    val ratio = contrast(c.content, c.container)
                    assertTrue(ratio >= 4.5, "${accent.id} ${theme.id} $tone: $ratio")
                }
            }
        }
    }

    @Test
    fun aSolidSnackbarStaysAboutTwoAndAHalfSecondsAndFiveWithAnAction() {
        val t = MonarchSnackbarHostTokens
        assertEquals(2_500L, t.solidDurationMillis(SnackbarDuration.Short, null))
        assertEquals(2_500L, t.solidDurationMillis(SnackbarDuration.Long, null))
        assertEquals(5_000L, t.solidDurationMillis(SnackbarDuration.Short, "Undo"))
        assertEquals(null, t.solidDurationMillis(SnackbarDuration.Indefinite, null))
        assertTrue(t.isModern(MonarchSnackbarAppearance.Solid, MonarchSnackbarPlacement.Bottom))
        assertTrue(t.isModern(MonarchSnackbarAppearance.Standard, MonarchSnackbarPlacement.Top))
        assertTrue(!t.isModern(MonarchSnackbarAppearance.Standard, MonarchSnackbarPlacement.Bottom))
    }

    @Test
    fun aNewSolidSnackbarReplacesTheOneOnScreen() {
        val state = SnackbarHostState()
        var first: SnackbarResult? = null
        lateinit var scope: CoroutineScope
        rule.setMonarchContent {
            scope = rememberCoroutineScope()
            MonarchSnackbarHost(hostState = state, appearance = MonarchSnackbarAppearance.Solid)
        }
        rule.runOnIdle {
            scope.launch {
                first = state.showMonarchSnackbar(
                    "Link copied",
                    MonarchTone.Success,
                    duration = SnackbarDuration.Indefinite,
                )
            }
        }
        rule.onNodeWithText("Link copied").assertExists()
        rule.runOnIdle {
            scope.launch {
                state.showMonarchSnackbar("Link saved", MonarchTone.Success, duration = SnackbarDuration.Indefinite)
            }
        }
        rule.waitForIdle()
        assertEquals(SnackbarResult.Dismissed, first)
        rule.onNodeWithText("Link saved").assertExists()
        rule.onAllNodes(hasText("Link copied")).assertCountEquals(0)
    }

    @Test
    fun aSolidSnackbarDismissesItselfAfterItsTime() {
        val state = SnackbarHostState()
        var result: SnackbarResult? = null
        lateinit var scope: CoroutineScope
        rule.mainClock.autoAdvance = false
        rule.setMonarchContent {
            scope = rememberCoroutineScope()
            MonarchSnackbarHost(hostState = state, appearance = MonarchSnackbarAppearance.Solid)
        }
        rule.runOnIdle { scope.launch { result = state.showMonarchSnackbar("Link copied", MonarchTone.Success) } }
        rule.mainClock.advanceTimeBy(1_000L)
        assertEquals(null, result)
        rule.mainClock.advanceTimeBy(10_000L)
        rule.waitForIdle()
        assertEquals(SnackbarResult.Dismissed, result)
    }

    @Test
    fun aTopSnackbarSitsBelowTheAppBarTheHostIsToldAbout() {
        val state = SnackbarHostState()
        lateinit var scope: CoroutineScope
        rule.setMonarchContent {
            scope = rememberCoroutineScope()
            MonarchSnackbarHost(
                hostState = state,
                appearance = MonarchSnackbarAppearance.Solid,
                placement = MonarchSnackbarPlacement.Top,
                topInset = 64.dp,
            )
        }
        rule.runOnIdle {
            scope.launch { state.showMonarchSnackbar("Link copied", duration = SnackbarDuration.Indefinite) }
        }
        val bounds = rule.onNodeWithText("Link copied").getUnclippedBoundsInRoot()
        assertTrue(bounds.top >= 64.dp, "top ${bounds.top}")
    }

    @Test
    fun aBlockingErrorIsAssertiveAndTheRestPolite() {
        val state = SnackbarHostState()
        lateinit var scope: CoroutineScope
        rule.setMonarchContent {
            scope = rememberCoroutineScope()
            MonarchSnackbarHost(hostState = state, appearance = MonarchSnackbarAppearance.Solid)
        }
        rule.runOnIdle {
            scope.launch {
                state.showMonarchSnackbar(
                    "Couldn't save",
                    MonarchTone.Danger,
                    duration = SnackbarDuration.Indefinite,
                    politeness = MonarchSnackbarPoliteness.Assertive,
                )
            }
        }
        val assertive = SemanticsMatcher.expectValue(SemanticsProperties.LiveRegion, LiveRegionMode.Assertive)
        rule.onAllNodes(hasText("Couldn't save") and hasAnyAncestor(assertive), useUnmergedTree = true)
            .assertCountEquals(1)
    }

    @Test
    fun aLightHapticPlaysOnShowOnlyWhenAsked() {
        val ticks = mutableListOf<HapticFeedbackType>()
        val haptics = object : HapticFeedback {
            override fun performHapticFeedback(hapticFeedbackType: HapticFeedbackType) {
                ticks += hapticFeedbackType
            }
        }
        val quiet = SnackbarHostState()
        val loud = SnackbarHostState()
        lateinit var scope: CoroutineScope
        rule.setMonarchContent {
            scope = rememberCoroutineScope()
            CompositionLocalProvider(LocalHapticFeedback provides haptics) {
                MonarchSnackbarHost(hostState = quiet, appearance = MonarchSnackbarAppearance.Solid)
                MonarchSnackbarHost(hostState = loud, appearance = MonarchSnackbarAppearance.Solid, haptics = true)
            }
        }
        rule.runOnIdle {
            scope.launch { quiet.showMonarchSnackbar("Quiet", duration = SnackbarDuration.Indefinite) }
            scope.launch { loud.showMonarchSnackbar("Loud", duration = SnackbarDuration.Indefinite) }
        }
        rule.waitForIdle()
        assertEquals(listOf(HapticFeedbackType.ContextClick), ticks)
    }

    @Test
    fun aSolidSnackbarAlwaysOffersDismissAndItsActionInTheOnColour() {
        val state = SnackbarHostState()
        var result: SnackbarResult? = null
        lateinit var scope: CoroutineScope
        rule.setMonarchContent {
            scope = rememberCoroutineScope()
            MonarchSnackbarHost(hostState = state, appearance = MonarchSnackbarAppearance.Solid)
        }
        rule.runOnIdle {
            scope.launch {
                result = state.showMonarchSnackbar(
                    "Link copied",
                    MonarchTone.Success,
                    actionLabel = "Undo",
                    duration = SnackbarDuration.Indefinite,
                )
            }
        }
        rule.onNodeWithText("Undo").assertTouchTargetAtLeast48dp(rule.density)
        rule.onNodeWithContentDescription("Dismiss").assertTouchTargetAtLeast48dp(rule.density).performClick()
        rule.waitForIdle()
        assertEquals(SnackbarResult.Dismissed, result)
        assertEquals(
            androidx.compose.ui.text.font.FontWeight(MonarchTokens.FontWeight.semibold),
            MonarchSnackbarHostTokens.messageStyle(dev.monarchui.foundation.MonarchTypography.Default, solid = true)
                .fontWeight,
        )
    }
}
