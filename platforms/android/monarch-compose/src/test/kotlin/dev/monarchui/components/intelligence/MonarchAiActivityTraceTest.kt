@file:OptIn(ExperimentalMonarchApi::class)

package dev.monarchui.components.intelligence

import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.verticalScroll
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.setValue
import androidx.compose.ui.Modifier
import androidx.compose.ui.semantics.Role
import androidx.compose.ui.semantics.SemanticsProperties
import androidx.compose.ui.test.SemanticsMatcher
import androidx.compose.ui.test.assert
import androidx.compose.ui.test.assertCountEquals
import androidx.compose.ui.test.hasClickAction
import androidx.compose.ui.test.hasContentDescription
import androidx.compose.ui.test.hasText
import androidx.compose.ui.test.junit4.v2.createComposeRule
import androidx.compose.ui.test.onAllNodesWithContentDescription
import androidx.compose.ui.test.onNodeWithContentDescription
import androidx.compose.ui.test.onNodeWithText
import androidx.compose.ui.test.performClick
import dev.monarchui.ExperimentalMonarchApi
import dev.monarchui.components.intelligence.aiactivitytrace.AiActivityTraceState
import dev.monarchui.components.intelligence.aiactivitytrace.MonarchAiActivityItem
import dev.monarchui.components.intelligence.aiactivitytrace.MonarchAiActivityParts
import dev.monarchui.components.intelligence.aiactivitytrace.MonarchAiActivityState
import dev.monarchui.components.intelligence.aiactivitytrace.MonarchAiActivityTrace
import dev.monarchui.components.intelligence.aiactivitytrace.MonarchAiActivityTraceLabels
import dev.monarchui.components.intelligence.aiactivitytrace.MonarchAiActivityTraceTokens
import dev.monarchui.components.intelligence.aiconversation.MonarchAiConversationMessage
import dev.monarchui.components.intelligence.aiconversation.MonarchAiJSON
import dev.monarchui.components.intelligence.aiconversation.MonarchAiPart
import dev.monarchui.components.intelligence.aiconversation.MonarchAiPartState
import dev.monarchui.components.intelligence.aiconversation.MonarchAiPlanPart
import dev.monarchui.components.intelligence.aiconversation.MonarchAiPlanStep
import dev.monarchui.components.intelligence.aiconversation.MonarchAiPlanStepState
import dev.monarchui.components.intelligence.aiconversation.MonarchAiReasoningPart
import dev.monarchui.components.intelligence.aiconversation.MonarchAiRole
import dev.monarchui.components.intelligence.aiconversation.MonarchAiTextPart
import dev.monarchui.components.intelligence.aiconversation.MonarchAiToolCallPart
import dev.monarchui.components.intelligence.aiconversation.MonarchAiToolCallState
import dev.monarchui.components.intelligence.aimessage.MonarchAiMessage
import dev.monarchui.components.intelligence.aimessage.MonarchAiMessageActivityVariant
import dev.monarchui.testing.AllThemes
import dev.monarchui.testing.ComponentFixtures
import dev.monarchui.testing.assertTouchTargetAtLeast48dp
import dev.monarchui.testing.fixture
import dev.monarchui.testing.setMonarchContent
import dev.monarchui.testing.stateDescription
import dev.monarchui.theme.MonarchColors
import org.junit.Rule
import org.junit.runner.RunWith
import org.robolectric.RobolectricTestRunner
import org.robolectric.annotation.Config
import kotlin.test.Test
import kotlin.test.assertEquals
import kotlin.test.assertNull

private val Thought = MonarchAiActivityItem.Reasoning(
    id = "r1",
    text = "The question is about last quarter, so start with the report and the forecast.",
    durationMs = 4000,
)

private val Finished = listOf(
    Thought,
    MonarchAiActivityItem.Search(id = "s1", query = "Q3 revenue report", durationMs = 6000, sourceCount = 8),
    MonarchAiActivityItem.Step(
        id = "p1",
        label = "Read the two newest reports",
        durationMs = 18_000,
        detail = "14 pages",
    ),
    MonarchAiActivityItem.Edit(
        id = "e1",
        path = "docs/launch/summary.md",
        durationMs = 9000,
        additions = 12,
        deletions = 3,
    ),
    MonarchAiActivityItem.Tool(
        id = "t1",
        name = "send_summary",
        durationMs = 5000,
        label = "Sent the summary to the team",
    ),
)

private val Searching =
    MonarchAiActivityItem.Search(id = "s1", query = "Q3 revenue report", state = MonarchAiActivityState.Running)

private val FailedEdit =
    MonarchAiActivityItem.Edit(id = "e2", path = "notes/summary.md", state = MonarchAiActivityState.Failed)

internal object MonarchAiActivityTraceFixtures : ComponentFixtures {
    override val id = "ai-activity-trace"
    override val fixtures = listOf(
        fixture("finished, open", tall = true) { MonarchAiActivityTrace(items = Finished, initiallyExpanded = true) },
        fixture("closed: done, working and with a failure") {
            MonarchAiActivityTrace(items = Finished)
            MonarchAiActivityTrace(items = listOf(Thought, Searching))
            MonarchAiActivityTrace(items = listOf(Thought, FailedEdit))
        },
        fixture("working and failed lines, open") {
            MonarchAiActivityTrace(items = listOf(Thought, Searching, FailedEdit), initiallyExpanded = true)
        },
    )
}

@RunWith(RobolectricTestRunner::class)
@Config(qualifiers = "en-rUS")
class MonarchAiActivityTraceTest {
    @get:Rule
    val rule = createComposeRule()

    private val tokens = MonarchAiActivityTraceTokens

    private fun summary(text: String) = rule.onNode(hasText(text) and hasClickAction())

    @Test
    fun closedItIsOneLineWithTheTimeOfAllLines() {
        rule.setMonarchContent { MonarchAiActivityTrace(items = Finished) }
        val header = summary("Worked for 42s")
        header.assert(SemanticsMatcher.expectValue(SemanticsProperties.Role, Role.Button))
            .assert(hasContentDescription("Assistant activity: Worked for 42s"))
            .assertTouchTargetAtLeast48dp(rule.density)
        assertEquals("Collapsed", header.stateDescription())
        rule.onNodeWithText("Thought", useUnmergedTree = true).assertDoesNotExist()
    }

    @Test
    fun theSummaryUsesTheGivenDurationOrNone() {
        assertEquals(42_000L, tokens.total(Finished, null))
        assertEquals(90_000L, tokens.total(Finished, 90_000L))
        assertNull(tokens.total(listOf(FailedEdit), null))
        rule.setMonarchContent {
            MonarchAiActivityTrace(items = Finished, durationMs = 65_000)
            MonarchAiActivityTrace(items = listOf(MonarchAiActivityItem.Step("p", "Read the report")))
        }
        summary("Worked for 1m 5s").assertExists()
        summary("Worked").assertExists()
    }

    @Test
    fun openItListsEveryLineWithItsNumbersAndItsStateInWords() {
        var opened: Boolean? = null
        rule.setMonarchContent {
            MonarchAiActivityTrace(
                items = Finished,
                modifier = Modifier.verticalScroll(rememberScrollState()),
                onExpandedChange = { opened = it },
            )
        }
        summary("Worked for 42s").performClick()
        assertEquals(true, opened)
        assertEquals("Expanded", summary("Worked for 42s").stateDescription())
        rule.onNodeWithContentDescription("Activity").assertExists()
        rule.onNodeWithContentDescription(
            "Thought, Done, 4s, The question is about last quarter, so start with the report and the forecast.",
        ).assertExists()
        rule.onNodeWithContentDescription("Searched for “Q3 revenue report”, 8 sources, Done, 6s").assertExists()
        rule.onNodeWithContentDescription("Read the two newest reports, Done, 18s, 14 pages").assertExists()
        rule.onNodeWithContentDescription("Edited summary.md, 12 lines added, 3 lines removed, Done, 9s")
            .assertExists()
        rule.onNodeWithContentDescription("Sent the summary to the team, Done, 5s").assertExists()
        rule.onNodeWithText("+12", useUnmergedTree = true).assertExists()
        rule.onNodeWithText("\u22123", useUnmergedTree = true).assertExists()
        // A finished line does not show the word.
        rule.onNodeWithText("Done", useUnmergedTree = true).assertDoesNotExist()
    }

    @Test
    fun whileItWorksTheSummaryFollowsTheCurrentLine() {
        rule.setMonarchContent { MonarchAiActivityTrace(items = listOf(Thought, Searching), initiallyExpanded = true) }
        summary("Searching for “Q3 revenue report”…").assertExists()
        rule.onNodeWithContentDescription("Searching for “Q3 revenue report”, In progress").assertExists()
        rule.onNodeWithText("In progress", useUnmergedTree = true).assertExists()
        assertEquals(Searching, tokens.current(listOf(Thought, Searching)))
        assertEquals(AiActivityTraceState.Running, tokens.state(listOf(FailedEdit, Searching)))
    }

    @Test
    fun theOutcomeIsAnnouncedOnceWhenTheWorkEndsWithFailuresCounted() {
        var items by mutableStateOf(listOf(Thought, Searching))
        rule.setMonarchContent { MonarchAiActivityTrace(items = items) }
        rule.onAllNodesWithContentDescription("Worked for 4s, 1 failed").assertCountEquals(0)
        items = listOf(Thought, FailedEdit)
        summary("Worked for 4s").assert(hasText("1 failed"))
            .assert(hasContentDescription("Assistant activity: Worked for 4s, 1 failed"))
        rule.onNodeWithContentDescription("Worked for 4s, 1 failed").assertExists()
        assertEquals(AiActivityTraceState.Failed, tokens.state(items))
    }

    @Test
    fun nothingIsAnnouncedForATraceThatWasFinishedOrWhenTurnedOff() {
        var items by mutableStateOf(listOf(Thought, Searching))
        rule.setMonarchContent {
            MonarchAiActivityTrace(items = Finished)
            MonarchAiActivityTrace(items = items, announces = false)
        }
        items = listOf(Thought)
        rule.waitForIdle()
        rule.onAllNodesWithContentDescription("Worked for 42s").assertCountEquals(0)
        rule.onAllNodesWithContentDescription("Worked for 4s").assertCountEquals(0)
    }

    @Test
    fun hiddenReasoningAndFailedLinesSaySo() {
        rule.setMonarchContent {
            MonarchAiActivityTrace(
                items = listOf(Thought.copy(redacted = true), FailedEdit),
                initiallyExpanded = true,
            )
        }
        rule.onNodeWithContentDescription("Reasoning hidden, Done, 4s").assertExists()
        rule.onNodeWithContentDescription("Edited summary.md, Failed").assertExists()
        rule.onNodeWithText("Failed", useUnmergedTree = true).assertExists()
    }

    @Test
    fun theStringsCanBeReplacedAndToolsNamed() {
        rule.setMonarchContent {
            MonarchAiActivityTrace(
                items = listOf(Thought, MonarchAiActivityItem.Tool("t", "send_email")),
                initiallyExpanded = true,
                toolLabels = mapOf("send_email" to "E-Mail senden"),
                labels = MonarchAiActivityTraceLabels(
                    prefix = "Aktivität:",
                    workedFor = { "Dauer $it" },
                    thought = "Gedacht",
                    state = { if (it == MonarchAiActivityState.Done) "Fertig" else null },
                ),
            )
        }
        summary("Dauer 4s").assert(hasContentDescription("Aktivität: Dauer 4s"))
        rule.onNode(hasContentDescription("Gedacht, Fertig, 4s", substring = true)).assertExists()
        rule.onNodeWithContentDescription("E-Mail senden, Fertig").assertExists()
    }

    @Test
    fun theColoursFollowTheKindAndTheStateInEveryTheme() {
        AllThemes.forEach { theme ->
            val colors = MonarchColors(theme.colors)
            assertEquals(colors.aiThinking, tokens.iconColor(Thought, colors))
            assertEquals(colors.aiTool, tokens.iconColor(Searching, colors))
            assertEquals(colors.dangerStrong, tokens.iconColor(FailedEdit, colors))
            assertEquals(colors.dangerStrong, tokens.summaryIconColor(AiActivityTraceState.Failed, colors))
            assertEquals(colors.aiTool, tokens.summaryIconColor(AiActivityTraceState.Done, colors))
        }
        assertEquals(90f, tokens.expandedRotation(rtl = false))
        assertEquals(-90f, tokens.expandedRotation(rtl = true))
    }

    private val parts: List<MonarchAiPart> = listOf(
        MonarchAiReasoningPart("Find the newest report first.", MonarchAiPartState.Done, durationMs = 3000),
        MonarchAiToolCallPart(
            id = "c1",
            name = "search_documents",
            input = MonarchAiJSON.Object(mapOf("query" to MonarchAiJSON.Text("newest report"))),
            state = MonarchAiToolCallState.Succeeded,
            startedAt = "2026-03-02T10:00:00.000Z",
            endedAt = "2026-03-02T10:00:04.000Z",
        ),
        MonarchAiToolCallPart(
            id = "c2",
            name = "write_file",
            state = MonarchAiToolCallState.Failed,
            startedAt = "2026-03-02T10:00:04.000Z",
            endedAt = "2026-03-02T10:00:05.000Z",
        ),
        MonarchAiToolCallPart(id = "c3", name = "send_email", state = MonarchAiToolCallState.PendingApproval),
        MonarchAiTextPart("Here is the summary."),
        MonarchAiPlanPart(
            listOf(
                MonarchAiPlanStep("a", "Read the report", MonarchAiPlanStepState.Done),
                MonarchAiPlanStep("b", "Write the summary", MonarchAiPlanStepState.Active),
                MonarchAiPlanStep("c", "Send it", MonarchAiPlanStepState.Todo),
            ),
        ),
    )

    @Test
    fun thePartsOfAMessageBecomeLinesAndACallWaitingForApprovalIsLeftOut() {
        val items = MonarchAiActivityItem.fromParts(parts, toolLabels = mapOf("write_file" to "Write a file")) { part ->
            if (part.name == "search_documents") {
                MonarchAiActivityItem.Search(part.id, part.input["query"]?.stringValue.orEmpty(), sourceCount = 5)
            } else {
                null
            }
        }
        assertEquals(
            listOf(
                MonarchAiActivityItem.Reasoning("reasoning-0", "Find the newest report first.", durationMs = 3000),
                MonarchAiActivityItem.Search("c1", "newest report", sourceCount = 5),
                MonarchAiActivityItem.Tool(
                    id = "c2",
                    name = "write_file",
                    state = MonarchAiActivityState.Failed,
                    durationMs = 1000,
                    label = "Write a file",
                ),
                MonarchAiActivityItem.Step("plan-5-a", "Read the report"),
                MonarchAiActivityItem.Step("plan-5-b", "Write the summary", MonarchAiActivityState.Running),
            ),
            items,
        )
    }

    private fun reply() = MonarchAiConversationMessage(
        id = "m1",
        role = MonarchAiRole.Assistant,
        parts = parts.take(5),
        createdAt = "2026-03-02T10:00:00.000Z",
    )

    @Test
    fun theMessageGathersReasoningAndToolCallsIntoOneTraceWhereTheFirstStood() {
        rule.setMonarchContent {
            MonarchAiMessage(
                message = reply(),
                modifier = Modifier.verticalScroll(rememberScrollState()),
                showActions = false,
                onApproveTool = { _, _ -> },
                activityVariant = MonarchAiMessageActivityVariant.Trace,
            )
        }
        summary("Worked for 8s").assert(hasText("1 failed"))
        // The calls are in the trace, not drawn as cards; the one that waits keeps its approval card.
        rule.onNode(hasText("Search documents") and hasClickAction()).assertDoesNotExist()
        rule.onNodeWithText("Approve").assertExists()
        rule.onNodeWithText("Here is the summary.", useUnmergedTree = true).assertExists()
        assertEquals(listOf(0, 1, 2), MonarchAiActivityParts.tracedParts(parts, true) { false })
    }

    @Test
    fun byDefaultTheMessageShowsThePartsWhereTheyHappened() {
        rule.setMonarchContent {
            MonarchAiMessage(
                message = reply(),
                modifier = Modifier.verticalScroll(rememberScrollState()),
                showActions = false,
                toolGroupThreshold = 0,
            )
        }
        rule.onNodeWithText("Worked for 8s").assertDoesNotExist()
        rule.onNode(hasText("Search documents") and hasClickAction()).assertExists()
    }
}
