@file:OptIn(ExperimentalMonarchApi::class)

package dev.monarchui.components.intelligence

import androidx.compose.runtime.CompositionLocalProvider
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.setValue
import androidx.compose.ui.test.assert
import androidx.compose.ui.test.assertIsSelected
import androidx.compose.ui.test.hasClickAction
import androidx.compose.ui.test.hasText
import androidx.compose.ui.test.junit4.v2.createComposeRule
import androidx.compose.ui.test.onNodeWithContentDescription
import androidx.compose.ui.test.onNodeWithText
import androidx.compose.ui.test.performClick
import androidx.compose.ui.test.performScrollTo
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.verticalScroll
import androidx.compose.ui.Modifier
import dev.monarchui.ExperimentalMonarchApi
import dev.monarchui.components.intelligence.aiconversation.MonarchAiConversationMessage
import dev.monarchui.components.intelligence.aiconversation.MonarchAiJSON
import dev.monarchui.components.intelligence.aiconversation.MonarchAiMessageCodec
import dev.monarchui.components.intelligence.aiconversation.MonarchAiRole
import dev.monarchui.components.intelligence.aiconversation.MonarchAiToolApprovalOutcome
import dev.monarchui.components.intelligence.aiconversation.MonarchAiToolApprovalScope
import dev.monarchui.components.intelligence.aiconversation.MonarchAiToolCallPart
import dev.monarchui.components.intelligence.aiconversation.MonarchAiToolCallRisk
import dev.monarchui.components.intelligence.aiconversation.MonarchAiToolCallState
import dev.monarchui.components.intelligence.aitoolapproval.AiToolApprovalDecision
import dev.monarchui.components.intelligence.aitoolapproval.AiToolApprovalOutcome
import dev.monarchui.components.intelligence.aitoolapproval.LocalAiToolApprovalClock
import dev.monarchui.components.intelligence.aitoolapproval.MonarchAiToolApproval
import dev.monarchui.components.intelligence.aitoolapproval.MonarchAiToolApprovalLifecycle
import dev.monarchui.components.intelligence.aitoolapproval.MonarchAiToolApprovalOptions
import dev.monarchui.components.intelligence.aitoolapproval.MonarchAiToolApprovalQueue
import dev.monarchui.components.intelligence.aitoolapproval.MonarchAiToolApprovalTokens
import dev.monarchui.components.intelligence.aitoolcall.MonarchAiToolCall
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
import kotlin.test.assertFalse
import kotlin.test.assertNull
import kotlin.test.assertTrue

private fun pending(
    id: String = "call-1",
    name: String = "send_email",
    risk: MonarchAiToolCallRisk? = null,
    state: MonarchAiToolCallState = MonarchAiToolCallState.PendingApproval,
    outcome: MonarchAiToolApprovalOutcome? = null,
    error: String? = null,
) = MonarchAiToolCallPart(
    id = id,
    name = name,
    input = MonarchAiJSON.Object(mapOf("subject" to MonarchAiJSON.Text("Weekly update"))),
    state = state,
    risk = risk,
    error = error,
    approvalOutcome = outcome,
)

private fun expired() =
    pending(state = MonarchAiToolCallState.Cancelled, outcome = MonarchAiToolApprovalOutcome.Expired)

private val AllScopes = listOf(
    MonarchAiToolApprovalScope.Once,
    MonarchAiToolApprovalScope.Session,
    MonarchAiToolApprovalScope.Always,
)

/** The lifecycle of an approval: its deadline, the outcomes nobody decided, the scope choice and the queue. */
internal object MonarchAiToolApprovalLifecycleFixtures : ComponentFixtures {
    override val id = "ai-tool-approval"
    override val fixtures = listOf(
        fixture("with a deadline") {
            CompositionLocalProvider(LocalAiToolApprovalClock provides { 0L }) {
                MonarchAiToolApproval(
                    part = pending(),
                    onApprove = {},
                    onDeny = {},
                    showArguments = false,
                    allowReason = false,
                    expiresAtMillis = 42_000L,
                )
            }
        },
        fixture("expired, timed out and failed") {
            MonarchAiToolApproval(
                part = expired(),
                onApprove = {},
                onDeny = {},
                showArguments = false,
            )
            MonarchAiToolApproval(
                part = pending(state = MonarchAiToolCallState.Failed, outcome = MonarchAiToolApprovalOutcome.Failed),
                onApprove = {},
                onDeny = {},
                showArguments = false,
            )
        },
        fixture("a scope choice", tall = true) {
            MonarchAiToolApproval(
                part = pending(),
                onApprove = {},
                onDeny = {},
                showArguments = false,
                allowReason = false,
                scopes = AllScopes,
            )
        },
        fixture("a queue of two", tall = true) {
            MonarchAiToolApprovalQueue(
                parts = listOf(pending(), pending(id = "call-2", name = "create_event")),
                onApprove = { _, _ -> },
                onDeny = { _, _ -> },
                options = { MonarchAiToolApprovalOptions(showArguments = false, allowReason = false) },
            )
        },
    )
}

@RunWith(RobolectricTestRunner::class)
@Config(qualifiers = "en-rUS")
class MonarchAiToolApprovalLifecycleTest {
    @get:Rule
    val rule = createComposeRule()

    private val tokens = MonarchAiToolApprovalTokens
    private val lifecycle = MonarchAiToolApprovalLifecycle

    @Test
    fun theTimeLeftIsMinutesAndSecondsThenHours() {
        assertEquals("0:42", lifecycle.timeLeft(42))
        assertEquals("1:05", lifecycle.timeLeft(65))
        assertEquals("1:02:05", lifecycle.timeLeft(3725))
        assertEquals(42L, lifecycle.secondsLeft(deadline = 42_000, now = 0))
        assertEquals(1L, lifecycle.secondsLeft(deadline = 42_000, now = 41_001))
        assertEquals(0L, lifecycle.secondsLeft(deadline = 42_000, now = 50_000))
    }

    @Test
    fun theCountdownIsAnnouncedAtAFewMomentsOnly() {
        assertEquals(60, lifecycle.announceMark(60))
        assertEquals(60, lifecycle.announceMark(57))
        assertNull(lifecycle.announceMark(55))
        assertNull(lifecycle.announceMark(42))
        assertEquals(30, lifecycle.announceMark(30))
        assertEquals(10, lifecycle.announceMark(10))
        assertNull(lifecycle.announceMark(5))
        assertNull(lifecycle.announceMark(61))
    }

    @Test
    fun aShortcutAndAScopeChoiceAreNeverForACallThatCanDoHarm() {
        assertTrue(tokens.shortcut(true, MonarchAiToolCallRisk.Low))
        assertTrue(tokens.shortcut(true, MonarchAiToolCallRisk.Medium))
        assertFalse(tokens.shortcut(true, MonarchAiToolCallRisk.High))
        assertFalse(tokens.shortcut(true, MonarchAiToolCallRisk.Destructive))
        assertFalse(tokens.shortcut(false, MonarchAiToolCallRisk.Low))
        assertEquals(AllScopes, tokens.offeredScopes(AllScopes, MonarchAiToolCallRisk.High))
        assertTrue(tokens.offeredScopes(AllScopes, MonarchAiToolCallRisk.Destructive).isEmpty())
    }

    @Test
    fun anOutcomeNobodyDecidedWinsOverTheStateAndTheDecision() {
        val cancelled = MonarchAiToolCallState.Cancelled
        assertEquals(
            AiToolApprovalOutcome.TimedOut,
            tokens.outcome(cancelled, null, MonarchAiToolApprovalOutcome.TimedOut),
        )
        assertEquals(
            AiToolApprovalOutcome.Failed,
            tokens.outcome(
                MonarchAiToolCallState.Failed,
                AiToolApprovalDecision.Approved,
                MonarchAiToolApprovalOutcome.Failed,
            ),
        )
        assertEquals(
            AiToolApprovalOutcome.Expired,
            tokens.outcome(MonarchAiToolCallState.PendingApproval, AiToolApprovalDecision.Expired),
        )
        assertNull(tokens.outcome(MonarchAiToolCallState.PendingApproval, null))
        AllThemes.forEach { theme ->
            val colors = MonarchColors(theme.colors)
            assertEquals(colors.textMuted, tokens.outcomeColor(AiToolApprovalOutcome.Expired, colors))
            assertEquals(colors.dangerStrong, tokens.outcomeColor(AiToolApprovalOutcome.Failed, colors))
            assertEquals(colors.warningStrong, lifecycle.expiryColor(10, colors))
            assertEquals(colors.textMuted, lifecycle.expiryColor(11, colors))
        }
    }

    @Test
    fun theCardCountsDownThenExpiresOnceAndCanNoLongerBeApproved() {
        var now by mutableStateOf(0L)
        var expired = 0
        rule.mainClock.autoAdvance = false
        rule.setMonarchContent {
            CompositionLocalProvider(LocalAiToolApprovalClock provides { now }) {
                MonarchAiToolApproval(
                    part = pending(),
                    onApprove = {},
                    onDeny = {},
                    expiresAtMillis = 42_000L,
                    onExpire = { expired++ },
                )
            }
        }
        rule.mainClock.advanceTimeByFrame()
        rule.onNodeWithText("Expires in 0:42").assertExists()
        rule.onNodeWithText("Approve").assertExists()
        now = 12_000L
        rule.mainClock.advanceTimeBy(1_100)
        rule.onNodeWithText("Expires in 0:30").assertExists()
        rule.onNodeWithContentDescription("Expires in 30 seconds").assertExists()
        now = 42_000L
        rule.mainClock.advanceTimeBy(1_100)
        rule.mainClock.advanceTimeBy(1_100)
        rule.onNodeWithText("Expired").assertExists()
        rule.onNodeWithText("Nobody decided in time, so nothing ran. Ask again to get a new request.").assertExists()
        rule.onNodeWithText("Approve").assertDoesNotExist()
        rule.onNodeWithText("Deny").assertDoesNotExist()
        assertEquals(1, expired)
    }

    @Test
    fun timedOutAndFailedSayWhatHappenedAndOfferNoButtons() {
        rule.setMonarchContent {
            MonarchAiToolApproval(
                part = pending(
                    state = MonarchAiToolCallState.Cancelled,
                    outcome = MonarchAiToolApprovalOutcome.TimedOut,
                ),
                onApprove = {},
                onDeny = {},
                modifier = Modifier.verticalScroll(rememberScrollState()),
            )
        }
        rule.onNodeWithText("Timed out").assertExists()
        rule.onNodeWithText("The assistant stopped waiting for a decision, so nothing ran.").assertExists()
        rule.onNodeWithText("Approve").assertDoesNotExist()
    }

    @Test
    fun aFailedDecisionShowsTheServicesError() {
        rule.setMonarchContent {
            MonarchAiToolApproval(
                part = pending(
                    state = MonarchAiToolCallState.Failed,
                    outcome = MonarchAiToolApprovalOutcome.Failed,
                    error = "The mail server refused it.",
                ),
                onApprove = {},
                onDeny = {},
                modifier = Modifier.verticalScroll(rememberScrollState()),
            )
        }
        rule.onNodeWithText("Couldn’t be completed").assertExists()
        rule.onNodeWithText("The decision couldn’t be carried out. Nothing more will run from this request.")
            .assertExists()
        rule.onNodeWithText("The mail server refused it.").assertExists()
    }

    @Test
    fun theScopeChoiceReplacesAlwaysAllowAndIsReportedBeforeApprove() {
        val events = mutableListOf<String>()
        rule.setMonarchContent {
            MonarchAiToolApproval(
                part = pending(),
                onApprove = { events += "approve" },
                onDeny = {},
                modifier = Modifier.verticalScroll(rememberScrollState()),
                onAlwaysAllow = { events += "always $it" },
                scopes = AllScopes,
                onApproveScope = { events += "scope $it" },
            )
        }
        rule.onNodeWithText("Always allow this tool").assertDoesNotExist()
        rule.onNode(hasText("Just this once") and hasClickAction()).assertIsSelected()
        rule.onNode(hasText("Always") and hasClickAction()).performScrollTo().performClick()
        rule.onNodeWithText("Approve").performScrollTo().performClick()
        assertEquals(listOf("always send_email", "scope Always", "approve"), events)
    }

    @Test
    fun aDestructiveCallIsNeverOfferedAScope() {
        val scopes = mutableListOf<MonarchAiToolApprovalScope>()
        rule.setMonarchContent {
            MonarchAiToolApproval(
                part = pending(risk = MonarchAiToolCallRisk.Destructive),
                onApprove = {},
                onDeny = {},
                modifier = Modifier.verticalScroll(rememberScrollState()),
                scopes = AllScopes,
                onApproveScope = { scopes += it },
            )
        }
        rule.onNodeWithText("For this session").assertDoesNotExist()
        rule.onNodeWithText("Approve").performScrollTo().performClick()
        assertTrue(scopes.isEmpty())
    }

    @Test
    fun theQueueShowsOneCallAtATimeAndTheNextAfterADecision() {
        var parts by mutableStateOf(
            listOf(
                pending(),
                pending(id = "call-2", name = "create_event"),
                pending(id = "call-3", name = "delete_records"),
            ),
        )
        val approved = mutableListOf<String>()
        rule.setMonarchContent {
            MonarchAiToolApprovalQueue(
                parts = parts,
                onApprove = { part, _ ->
                    approved += part.id
                    parts = parts.filterNot { it.id == part.id }
                },
                onDeny = { _, _ -> },
                modifier = Modifier.verticalScroll(rememberScrollState()),
            )
        }
        rule.onNodeWithText("3 approvals waiting").assertExists()
        rule.onNodeWithText("1 of 3").assertExists()
        rule.onNodeWithText("Send email").assertExists()
        // Behind the card, named in the waiting list.
        rule.onNodeWithText("Create event").assertExists()
        rule.onNodeWithContentDescription("Next approval").performClick()
        rule.onNodeWithText("2 of 3").assertExists()
        rule.onNodeWithText("Create event").assertExists()
        rule.onNodeWithContentDescription("Approval 2 of 3: Create event").assertExists()
        rule.onNodeWithText("Approve").performScrollTo().performClick()
        assertEquals(listOf("call-2"), approved)
        rule.onNodeWithText("2 approvals waiting").assertExists()
        rule.onNodeWithText("Delete records").assertExists()
        rule.onNodeWithText("Approve").assertExists()
    }

    @Test
    fun aQueueOfOneIsJustTheCard() {
        rule.setMonarchContent {
            MonarchAiToolApprovalQueue(parts = listOf(pending()), onApprove = { _, _ -> }, onDeny = { _, _ -> })
        }
        rule.onNodeWithText("1 approval waiting").assertDoesNotExist()
        rule.onNodeWithContentDescription("Next approval").assertDoesNotExist()
        rule.onNodeWithText("Send email").assertExists()
    }

    @Test
    fun theToolCallSaysHowAnApprovalNobodyDecidedEnded() {
        rule.setMonarchContent {
            MonarchAiToolCall(part = expired())
        }
        rule.onNode(hasText("Send email") and hasClickAction()).assert(hasText("Approval expired"))
        rule.onNodeWithText("Cancelled").assertDoesNotExist()
    }

    @Test
    fun theApprovalFieldsSurviveTheWebsJson() {
        val call = pending(state = MonarchAiToolCallState.Cancelled, outcome = MonarchAiToolApprovalOutcome.TimedOut)
            .copy(approvalExpiresAt = "2026-03-02T10:00:00.000Z", approvalScope = MonarchAiToolApprovalScope.Session)
        val message = MonarchAiConversationMessage(
            id = "m1",
            role = MonarchAiRole.Assistant,
            parts = listOf(call),
            createdAt = "2026-03-02T09:59:00.000Z",
        )
        val json = MonarchAiMessageCodec.encode(message)
        assertTrue(json.toJsonString().contains("\"approvalOutcome\":\"timed-out\""))
        assertEquals(message, MonarchAiMessageCodec.decode(json))
    }
}
