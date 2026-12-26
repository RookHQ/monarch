@file:OptIn(ExperimentalMonarchApi::class)

package dev.monarchui.components.intelligence

import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.verticalScroll
import androidx.compose.runtime.CompositionLocalProvider
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.setValue
import androidx.compose.ui.Modifier
import androidx.compose.ui.test.assertCountEquals
import androidx.compose.ui.test.junit4.v2.createComposeRule
import androidx.compose.ui.test.onAllNodesWithContentDescription
import androidx.compose.ui.test.onNodeWithContentDescription
import androidx.compose.ui.test.onNodeWithText
import androidx.compose.ui.test.performClick
import androidx.compose.ui.test.performScrollTo
import dev.monarchui.ExperimentalMonarchApi
import dev.monarchui.components.intelligence.aiactivitytrace.MonarchAiActivityItem
import dev.monarchui.components.intelligence.aiactivitytrace.MonarchAiActivityState
import dev.monarchui.components.intelligence.aiconversation.MonarchAiConversationMessage
import dev.monarchui.components.intelligence.aiconversation.MonarchAiMessageCodec
import dev.monarchui.components.intelligence.aiconversation.MonarchAiPlanPart
import dev.monarchui.components.intelligence.aiconversation.MonarchAiPlanRunState
import dev.monarchui.components.intelligence.aiconversation.MonarchAiPlanStep
import dev.monarchui.components.intelligence.aiconversation.MonarchAiPlanStepState
import dev.monarchui.components.intelligence.aiconversation.MonarchAiRole
import dev.monarchui.components.intelligence.aiconversation.MonarchAiStreamEvent
import dev.monarchui.components.intelligence.aiconversation.MonarchAiStreamReducer
import dev.monarchui.components.intelligence.aimessage.MonarchAiMessage
import dev.monarchui.components.intelligence.aimessage.MonarchAiMessageTokens
import dev.monarchui.components.intelligence.aiplan.LocalAiPlanClock
import dev.monarchui.components.intelligence.aiplan.MonarchAiPlan
import dev.monarchui.components.intelligence.aiplan.MonarchAiPlanControls
import dev.monarchui.components.intelligence.aiplan.MonarchAiPlanDecision
import dev.monarchui.components.intelligence.aiplan.MonarchAiPlanLabels
import dev.monarchui.components.intelligence.aiplan.MonarchAiPlanRun
import dev.monarchui.components.intelligence.aiplan.MonarchAiPlanRunLogic
import dev.monarchui.testing.AllThemes
import dev.monarchui.testing.ComponentFixtures
import dev.monarchui.testing.fixture
import dev.monarchui.testing.setMonarchContent
import dev.monarchui.theme.MonarchColors
import org.junit.Rule
import org.junit.runner.RunWith
import org.robolectric.RobolectricTestRunner
import org.robolectric.annotation.Config
import kotlin.test.Test
import kotlin.test.assertEquals
import kotlin.test.assertNull
import kotlin.test.assertTrue

/** 2026-03-02T10:00:00Z in epoch milliseconds. */
private const val TEN = 1_772_445_600_000L

private val Collect = MonarchAiPlanStep(
    id = "s1",
    label = "Collect the figures",
    state = MonarchAiPlanStepState.Done,
    startedAt = "2026-03-02T10:00:00.000Z",
    endedAt = "2026-03-02T10:00:42.000Z",
    detail = "3 reports",
)
private val Compare = MonarchAiPlanStep(
    id = "s2",
    label = "Compare with the forecast",
    state = MonarchAiPlanStepState.Active,
    startedAt = "2026-03-02T10:00:42.000Z",
)
private val SendIt = MonarchAiPlanStep(id = "s3", label = "Send the summary")
private val Running = MonarchAiPlanPart(listOf(Collect, Compare, SendIt), id = "p1")
private val Gated = Running.copy(
    steps = listOf(Collect, Compare.copy(state = MonarchAiPlanStepState.Done), SendIt.copy(awaitingApproval = true)),
)
private val Approved = MonarchAiPlanDecision.Approved

/** The approved plan, running in its card. */
internal object MonarchAiPlanRunFixtures : ComponentFixtures {
    override val id = "ai-plan"
    override val fixtures = listOf(
        fixture("running, with controls", tall = true) {
            CompositionLocalProvider(LocalAiPlanClock provides { TEN + 65_000 }) {
                MonarchAiPlan(part = Running, decision = Approved, onPause = {}, onStop = {})
            }
        },
        fixture("waiting for the person", tall = true) {
            CompositionLocalProvider(LocalAiPlanClock provides { TEN + 65_000 }) {
                MonarchAiPlan(part = Gated, decision = Approved, onApproveStep = {}, onRejectStep = {})
            }
        },
        fixture("paused") {
            MonarchAiPlan(
                part = MonarchAiPlanPart(listOf(SendIt), runState = MonarchAiPlanRunState.Paused),
                decision = Approved,
                onResume = {},
                onStop = {},
            )
        },
    )
}

@RunWith(RobolectricTestRunner::class)
@Config(qualifiers = "en-rUS")
class MonarchAiPlanRunTest {
    @get:Rule
    val rule = createComposeRule()

    private val logic = MonarchAiPlanRunLogic

    @Test
    fun whereAPlanStandsComesFromItsStepsAndItsRunState() {
        val done = Collect
        val failed = SendIt.copy(state = MonarchAiPlanStepState.Failed)
        assertEquals(MonarchAiPlanRun.Running, MonarchAiPlanRun.of(Running))
        assertEquals(MonarchAiPlanRun.Waiting, MonarchAiPlanRun.of(Gated))
        assertEquals(MonarchAiPlanRun.Paused, MonarchAiPlanRun.of(Running, MonarchAiPlanRunState.Paused))
        // Waiting for the person wins over a pause; a stop wins over everything.
        assertEquals(MonarchAiPlanRun.Waiting, MonarchAiPlanRun.of(Gated, MonarchAiPlanRunState.Paused))
        assertEquals(MonarchAiPlanRun.Stopped, MonarchAiPlanRun.of(Gated, MonarchAiPlanRunState.Stopped))
        assertEquals(MonarchAiPlanRun.Done, MonarchAiPlanRun.of(MonarchAiPlanPart(listOf(done))))
        assertEquals(MonarchAiPlanRun.Failed, MonarchAiPlanRun.of(MonarchAiPlanPart(listOf(done, failed))))
        assertEquals(MonarchAiPlanRun.Running, MonarchAiPlanRun.of(MonarchAiPlanPart(emptyList())))
        assertTrue(MonarchAiPlanRun.Stopped.hasEnded && !MonarchAiPlanRun.Paused.hasEnded)
        // A step that ended no longer waits.
        assertNull(logic.waiting(listOf(done.copy(awaitingApproval = true))))
    }

    @Test
    fun theTimesAndThePosition() {
        assertEquals("0:42", logic.elapsed(42_000))
        assertEquals("1:05", logic.elapsed(65_900))
        assertEquals("1:02:05", logic.elapsed(3_725_000))
        assertEquals("0:00", logic.elapsed(-5))
        assertEquals(2, logic.position(Running.steps))
        assertEquals(1, logic.position(listOf(Collect)))
        assertEquals(42_000L, logic.stepMillis(Collect, now = null))
        assertEquals(23_000L, logic.stepMillis(Compare, now = TEN + 65_000))
        assertNull(logic.stepMillis(Compare, now = null))
        assertNull(logic.stepMillis(SendIt, now = TEN))
        assertEquals(65_000L, logic.totalMillis(Running.steps, ended = false, now = TEN + 65_000))
        assertEquals(42_000L, logic.totalMillis(Running.steps, ended = true, now = null))
        assertNull(logic.totalMillis(listOf(SendIt), ended = false, now = TEN))
        AllThemes.forEach { theme ->
            val colors = MonarchColors(theme.colors)
            assertEquals(colors.warningStrong, logic.color(MonarchAiPlanRun.Waiting, colors))
            assertEquals(colors.textMuted, logic.color(MonarchAiPlanRun.Running, colors))
        }
    }

    @Test
    fun theApprovedPlanRunsInItsCardWithItsStateItsPositionAndItsTimes() {
        var now by mutableStateOf(TEN + 65_000)
        var paused = 0
        var stopped = 0
        rule.mainClock.autoAdvance = false
        rule.setMonarchContent {
            CompositionLocalProvider(LocalAiPlanClock provides { now }) {
                MonarchAiPlan(
                    part = Running,
                    modifier = Modifier.verticalScroll(rememberScrollState()),
                    decision = Approved,
                    onPause = { paused++ },
                    onStop = { stopped++ },
                )
            }
        }
        rule.mainClock.advanceTimeByFrame()
        rule.mainClock.advanceTimeByFrame()
        rule.onNodeWithText("Working", useUnmergedTree = true).assertExists()
        rule.onNodeWithText("Step 2 of 3", useUnmergedTree = true).assertExists()
        rule.onNodeWithText("1:05", useUnmergedTree = true).assertExists()
        rule.onNodeWithText("0:42 · 3 reports", useUnmergedTree = true).assertExists()
        rule.onNodeWithText("0:23", useUnmergedTree = true).assertExists()
        // The clocks move every second.
        now = TEN + 70_000
        rule.mainClock.advanceTimeBy(1_100)
        rule.onNodeWithText("1:10", useUnmergedTree = true).assertExists()
        rule.onNodeWithText("Resume").assertDoesNotExist()
        rule.onNodeWithText("Pause").performScrollTo().performClick()
        rule.onNodeWithText("Stop").performScrollTo().performClick()
        assertEquals(1 to 1, paused to stopped)
    }

    @Test
    fun aPausedPlanOffersResumeAndAStoppedOrFinishedOneHasNoControls() {
        var state by mutableStateOf(MonarchAiPlanRunState.Paused)
        rule.setMonarchContent {
            MonarchAiPlan(
                part = MonarchAiPlanPart(listOf(SendIt)),
                decision = Approved,
                runState = state,
                onPause = {},
                onResume = {},
                onStop = {},
            )
        }
        rule.onNodeWithText("Paused", useUnmergedTree = true).assertExists()
        rule.onNodeWithText("Resume").assertExists()
        rule.onNodeWithText("Pause").assertDoesNotExist()
        state = MonarchAiPlanRunState.Stopped
        rule.onNodeWithText("Stopped", useUnmergedTree = true).assertExists()
        rule.onNodeWithText("Resume").assertDoesNotExist()
        rule.onNodeWithText("Stop").assertDoesNotExist()
        rule.onNodeWithText("Step 1 of 1", useUnmergedTree = true).assertDoesNotExist()
        rule.onNodeWithContentDescription("Stopped").assertExists()
    }

    @Test
    fun aStepThatWaitsShowsTheGateAndIsAnnouncedOnce() {
        var part by mutableStateOf(Running)
        val events = mutableListOf<String>()
        rule.setMonarchContent {
            MonarchAiPlan(
                part = part,
                modifier = Modifier.verticalScroll(rememberScrollState()),
                decision = Approved,
                onApproveStep = { events += "continue ${it.id}" },
                onRejectStep = { events += "skip ${it.id}" },
            )
        }
        rule.onNodeWithText("Continue").assertDoesNotExist()
        rule.onAllNodesWithContentDescription("Waiting for you: Send the summary").assertCountEquals(0)
        part = Gated
        rule.onNodeWithText("Waiting for you", useUnmergedTree = true).assertExists()
        rule.onNodeWithText("Needs your go-ahead").assertExists()
        rule.onNodeWithContentDescription("Waiting for you: Send the summary").assertExists()
        rule.onNodeWithText("Skip this step").performScrollTo().performClick()
        rule.onNodeWithText("Continue").performScrollTo().performClick()
        assertEquals(listOf("skip s3", "continue s3"), events)
    }

    @Test
    fun aFinishedPlanShowsItsTotalTimeAndTheStringsCanBeReplaced() {
        val finished = MonarchAiPlanPart(listOf(Collect, Compare.copy(state = MonarchAiPlanStepState.Failed)))
        rule.setMonarchContent {
            MonarchAiPlan(part = finished, decision = Approved, onStop = {})
            MonarchAiPlan(
                part = Running.copy(steps = listOf(SendIt)),
                decision = Approved,
                labels = MonarchAiPlanLabels(
                    runState = { if (it == MonarchAiPlanRun.Running) "Läuft" else null },
                    progress = { position, count -> "Schritt $position von $count" },
                ),
            )
        }
        rule.onNodeWithText("Finished with a problem", useUnmergedTree = true).assertExists()
        rule.onNodeWithText("Stop").assertDoesNotExist()
        rule.onNodeWithText("Läuft", useUnmergedTree = true).assertExists()
        rule.onNodeWithText("Schritt 1 von 1", useUnmergedTree = true).assertExists()
    }

    private fun reply(vararg parts: MonarchAiPlanPart) = MonarchAiConversationMessage(
        id = "m1",
        role = MonarchAiRole.Assistant,
        parts = parts.toList(),
        createdAt = "2026-03-02T10:00:00.000Z",
    )

    @Test
    fun aPlanSentAgainWithItsIdReplacesTheFirstAndKeepsWhatOnlyTheFirstHad() {
        val first = MonarchAiPlanPart(listOf(SendIt), id = "p1", decision = Approved)
        val merged = MonarchAiStreamReducer.apply(MonarchAiStreamEvent.Part(Running), reply(first)).parts
        assertEquals(listOf(Running.copy(decision = Approved)), merged)
        // Without an id, or with another one, it is a new part.
        val other = MonarchAiStreamReducer.apply(MonarchAiStreamEvent.Part(Running.copy(id = null)), reply(first))
        assertEquals(2, other.parts.size)
    }

    @Test
    fun thePlanFieldsSurviveTheWebsJson() {
        val part = Gated.copy(decision = Approved, runState = MonarchAiPlanRunState.Paused)
        val json = MonarchAiMessageCodec.encode(reply(part))
        assertTrue(json.toJsonString().contains("\"awaitingApproval\":true"))
        assertTrue(json.toJsonString().contains("\"runState\":\"paused\""))
        assertEquals(reply(part), MonarchAiMessageCodec.decode(json))
        val plain = reply(MonarchAiPlanPart(listOf(SendIt)))
        assertEquals(plain, MonarchAiMessageCodec.decode(MonarchAiMessageCodec.encode(plain)))
    }

    @Test
    fun theMessageUsesThePartsDecisionAndPassesTheControls() {
        val pending = Running.copy(decision = MonarchAiPlanDecision.Pending)
        assertEquals(MonarchAiPlanDecision.Pending, MonarchAiMessageTokens.planDecision(pending))
        assertEquals(Approved, MonarchAiMessageTokens.planDecision(Running))
        var stopped: String? = null
        rule.setMonarchContent {
            MonarchAiMessage(
                message = reply(Running),
                modifier = Modifier.verticalScroll(rememberScrollState()),
                showActions = false,
                onApprovePlan = { _, _ -> },
                planControls = { part -> MonarchAiPlanControls(onStop = { stopped = part.id }) },
            )
        }
        rule.onNodeWithText("Stop").performScrollTo().performClick()
        assertEquals("p1", stopped)
    }

    @Test
    fun theActivityTraceTakesTheTimeAndTheDetailOfAPlanStep() {
        assertEquals(
            listOf(
                MonarchAiActivityItem.Step(
                    id = "plan-p1-s1",
                    label = "Collect the figures",
                    durationMs = 42_000,
                    detail = "3 reports",
                ),
                MonarchAiActivityItem.Step(
                    id = "plan-p1-s2",
                    label = "Compare with the forecast",
                    state = MonarchAiActivityState.Running,
                ),
            ),
            MonarchAiActivityItem.fromParts(listOf(Running)),
        )
    }
}
