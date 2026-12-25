package dev.monarchui.components.intelligence

import androidx.compose.runtime.CompositionLocalProvider
import androidx.compose.ui.test.assertCountEquals
import androidx.compose.ui.test.hasText
import androidx.compose.ui.test.junit4.v2.createComposeRule
import dev.monarchui.components.intelligence.aistreamingtext.MonarchAiStreamingText
import dev.monarchui.components.intelligence.aistreamingtext.MonarchAiStreamingTextSmoothing
import dev.monarchui.foundation.MonarchMotion
import dev.monarchui.testing.ComponentFixtures
import dev.monarchui.testing.fixture
import dev.monarchui.testing.setMonarchContent
import dev.monarchui.theme.LocalMonarchMotion
import org.junit.Rule
import org.junit.runner.RunWith
import org.robolectric.RobolectricTestRunner
import org.robolectric.annotation.Config
import kotlin.test.Test
import kotlin.test.assertEquals

/** A burst: one long paragraph that ends in a word found nowhere else. */
private val Burst = "The team agreed on the launch date and the venue. ".repeat(12) + "Omega."

/** The smooth reveal of streamed text. */
internal object MonarchAiStreamingTextSmoothFixtures : ComponentFixtures {
    override val id = "ai-streaming-text"
    override val fixtures = listOf(
        fixture("smooth, finished") {
            MonarchAiStreamingText(text = "The team agreed on the launch date.", streaming = false, smooth = true)
        },
        fixture("smooth with a fade, streaming") {
            MonarchAiStreamingText(
                text = "The team agreed on the launch date.",
                streaming = true,
                smooth = true,
                smoothFade = true,
            )
        },
    )
}

@RunWith(RobolectricTestRunner::class)
@Config(qualifiers = "en-rUS")
class MonarchAiStreamingTextSmoothTest {
    @get:Rule
    val rule = createComposeRule()

    private val smoothing = MonarchAiStreamingTextSmoothing

    private fun ends() = rule.onAllNodes(hasText("Omega.", substring = true), useUnmergedTree = true)

    @Test
    fun theRevealKeepsAMinimumRateAndCatchesUpWithABurst() {
        assertEquals(0, smoothing.step(behind = 0, elapsedMillis = 16, rate = 60))
        // 60 characters a second is one character a frame.
        assertEquals(1, smoothing.step(behind = 30, elapsedMillis = 16, rate = 60))
        // Far behind: fast enough to catch up in about half a second.
        assertEquals(20, smoothing.step(behind = 600, elapsedMillis = 16, rate = 60))
        // Never more than there is, and always something.
        assertEquals(5, smoothing.step(behind = 5, elapsedMillis = 1000, rate = 60))
        assertEquals(1, smoothing.step(behind = 5, elapsedMillis = 0, rate = 60))
    }

    @Test
    fun theCutNeverSplitsASurrogatePair() {
        val text = "ok \uD83D\uDE00 done"
        assertEquals("ok ", smoothing.cut(text, 4))
        assertEquals("ok \uD83D\uDE00", smoothing.cut(text, 5))
        assertEquals(text, smoothing.cut(text, 99))
        assertEquals("", smoothing.cut(text, 0))
    }

    @Test
    fun aBurstIsRevealedSteadilyAndEndsWithTheWholeText() {
        rule.mainClock.autoAdvance = false
        rule.setMonarchContent { MonarchAiStreamingText(text = Burst, streaming = true, smooth = true) }
        rule.mainClock.advanceTimeByFrame()
        rule.mainClock.advanceTimeByFrame()
        ends().assertCountEquals(0)
        rule.mainClock.advanceTimeBy(2_000)
        ends().assertCountEquals(1)
    }

    @Test
    fun withoutSmoothTheTextIsShownAsItArrives() {
        rule.mainClock.autoAdvance = false
        rule.setMonarchContent { MonarchAiStreamingText(text = Burst, streaming = true) }
        rule.mainClock.advanceTimeByFrame()
        ends().assertCountEquals(1)
    }

    @Test
    fun theRevealIsInstantWhenAnimationsAreRemoved() {
        rule.mainClock.autoAdvance = false
        rule.setMonarchContent {
            CompositionLocalProvider(LocalMonarchMotion provides MonarchMotion(reducedMotion = true)) {
                MonarchAiStreamingText(text = Burst, streaming = true, smooth = true, smoothFade = true)
            }
        }
        rule.mainClock.advanceTimeByFrame()
        ends().assertCountEquals(1)
    }

    @Test
    fun textThatWasNeverStreamingIsShownAtOnce() {
        rule.mainClock.autoAdvance = false
        rule.setMonarchContent { MonarchAiStreamingText(text = Burst, streaming = false, smooth = true) }
        rule.mainClock.advanceTimeByFrame()
        ends().assertCountEquals(1)
    }

    @Test
    fun theRevealComesToRestSoTheScreenGoesIdle() {
        rule.setMonarchContent { MonarchAiStreamingText(text = Burst, streaming = true, smooth = true) }
        rule.waitForIdle()
        ends().assertCountEquals(1)
    }

    @Test
    fun theWholeTextIsAnnouncedWhileOnlyAPartIsDrawn() {
        rule.mainClock.autoAdvance = false
        rule.setMonarchContent {
            MonarchAiStreamingText(text = "First sentence. " + Burst, streaming = true, smooth = true)
        }
        rule.mainClock.advanceTimeByFrame()
        rule.mainClock.advanceTimeByFrame()
        ends().assertCountEquals(0)
        // The announcer reads complete sentences of the whole text, not of the part drawn so far.
        rule.onAllNodes(
            androidx.compose.ui.test.hasContentDescription("The team agreed", substring = true),
            useUnmergedTree = true,
        ).assertCountEquals(1)
    }
}
