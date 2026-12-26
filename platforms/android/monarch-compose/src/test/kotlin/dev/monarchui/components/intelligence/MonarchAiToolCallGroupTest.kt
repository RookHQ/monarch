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
import androidx.compose.ui.test.hasText
import androidx.compose.ui.test.junit4.v2.createComposeRule
import androidx.compose.ui.test.onAllNodesWithContentDescription
import androidx.compose.ui.test.onNodeWithContentDescription
import androidx.compose.ui.test.onNodeWithText
import androidx.compose.ui.test.performClick
import dev.monarchui.ExperimentalMonarchApi
import dev.monarchui.components.intelligence.aiconversation.MonarchAiConversationMessage
import dev.monarchui.components.intelligence.aiconversation.MonarchAiPart
import dev.monarchui.components.intelligence.aiconversation.MonarchAiRole
import dev.monarchui.components.intelligence.aiconversation.MonarchAiTextPart
import dev.monarchui.components.intelligence.aiconversation.MonarchAiToolCallPart
import dev.monarchui.components.intelligence.aiconversation.MonarchAiToolCallState
import dev.monarchui.components.intelligence.aimessage.MonarchAiMessage
import dev.monarchui.components.intelligence.aimessage.MonarchAiMessageTokens
import dev.monarchui.components.intelligence.aitoolcall.AiToolCallGroupState
import dev.monarchui.components.intelligence.aitoolcall.MonarchAiFileEditChip
import dev.monarchui.components.intelligence.aitoolcall.MonarchAiToolCall
import dev.monarchui.components.intelligence.aitoolcall.MonarchAiToolCallForms
import dev.monarchui.components.intelligence.aitoolcall.MonarchAiToolCallGroup
import dev.monarchui.components.intelligence.aitoolcall.MonarchAiToolCallGroupTokens
import dev.monarchui.components.intelligence.aitoolcall.MonarchAiToolCallVariant
import dev.monarchui.components.intelligence.aitoolcall.MonarchAiToolFileAction
import dev.monarchui.components.intelligence.aitoolcall.MonarchAiToolFileEdit
import dev.monarchui.testing.ComponentFixtures
import dev.monarchui.testing.assertTouchTargetAtLeast48dp
import dev.monarchui.testing.fixture
import dev.monarchui.testing.setMonarchContent
import dev.monarchui.testing.stateDescription
import org.junit.Rule
import org.junit.runner.RunWith
import org.robolectric.RobolectricTestRunner
import org.robolectric.annotation.Config
import kotlin.test.Test
import kotlin.test.assertEquals
import kotlin.test.assertTrue

private fun step(
    id: String,
    name: String = "search_documents",
    state: MonarchAiToolCallState = MonarchAiToolCallState.Succeeded,
    seconds: Int? = 2,
) = MonarchAiToolCallPart(
    id = id,
    name = name,
    state = state,
    startedAt = "2026-03-02T10:00:00.000Z",
    endedAt = seconds?.let { "2026-03-02T10:00:0$it.000Z" },
)

private val Finished = listOf(step("a"), step("b", "read_file"), step("c", "write_file"), step("d", "send_email"))

private val PlanEdit = MonarchAiToolFileEdit("docs/launch/plan.md", additions = 12, deletions = 3)

/** The dense forms of a tool call: the chip, the file edit and the group. */
internal object MonarchAiToolCallGroupFixtures : ComponentFixtures {
    override val id = "ai-tool-call"
    override val fixtures = listOf(
        fixture("chips, with file edits") {
            MonarchAiToolCall(part = step("a"), variant = MonarchAiToolCallVariant.Chip)
            MonarchAiToolCall(
                part = step("b", state = MonarchAiToolCallState.Running, seconds = null),
                variant = MonarchAiToolCallVariant.Chip,
            )
            MonarchAiFileEditChip(path = "docs/launch/plan.md", additions = 12, deletions = 3)
            MonarchAiFileEditChip(path = "docs/launch/old-notes.md", action = MonarchAiToolFileAction.Deleted)
        },
        fixture("a file edit as a card") {
            MonarchAiToolCall(part = step("w", "write_file"), fileEdit = { PlanEdit })
        },
        fixture("groups: done, running, failed and waiting") {
            MonarchAiToolCallGroup(parts = Finished)
            MonarchAiToolCallGroup(
                parts = listOf(step("a"), step("b", "read_file", MonarchAiToolCallState.Running, seconds = null)),
            )
            MonarchAiToolCallGroup(parts = listOf(step("a"), step("b", state = MonarchAiToolCallState.Failed)))
            MonarchAiToolCallGroup(
                parts = listOf(step("a"), step("b", state = MonarchAiToolCallState.PendingApproval, seconds = null)),
            )
        },
        fixture("a group, open, with chips", tall = true) {
            MonarchAiToolCallGroup(parts = Finished, expanded = true, itemVariant = MonarchAiToolCallVariant.Chip)
        },
    )
}

@RunWith(RobolectricTestRunner::class)
@Config(qualifiers = "en-rUS")
class MonarchAiToolCallGroupTest {
    @get:Rule
    val rule = createComposeRule()

    private val group = MonarchAiToolCallGroupTokens

    @Test
    fun aChipIsOneLineReadAsOneElementWithNothingToOpen() {
        rule.setMonarchContent { MonarchAiToolCall(part = step("a"), variant = MonarchAiToolCallVariant.Chip) }
        // A finished call shows its state as a mark; the word is still read.
        rule.onNodeWithContentDescription("Search documents, Done, 2s").assertExists()
        rule.onNode(hasClickAction()).assertDoesNotExist()
    }

    @Test
    fun aChipSaysAStateThatIsNotDoneInWords() {
        rule.setMonarchContent {
            MonarchAiToolCall(
                part = step("a", state = MonarchAiToolCallState.Failed),
                variant = MonarchAiToolCallVariant.Chip,
            )
        }
        rule.onNodeWithText("Failed", useUnmergedTree = true).assertExists()
        assertTrue(MonarchAiToolCallForms.quiet(step("a")))
        assertTrue(!MonarchAiToolCallForms.quiet(step("a", state = MonarchAiToolCallState.Running)))
    }

    @Test
    fun aFileEditChipNamesTheFileAndReadsTheLinesAsWords() {
        rule.setMonarchContent { MonarchAiFileEditChip(path = "docs/launch/plan.md", additions = 12, deletions = 1) }
        rule.onNodeWithText("Edited plan.md", useUnmergedTree = true).assertExists()
        rule.onNodeWithText("+12", useUnmergedTree = true).assertExists()
        rule.onNodeWithText("\u22121", useUnmergedTree = true).assertExists()
        rule.onNodeWithContentDescription("Edited plan.md, 12 lines added, 1 line removed, Done").assertExists()
    }

    @Test
    fun theChevronTurnsTheOtherWayRightToLeftSoItStillPointsDown() {
        assertEquals(90f, MonarchAiToolCallForms.expandedRotation(rtl = false))
        assertEquals(-90f, MonarchAiToolCallForms.expandedRotation(rtl = true))
    }

    @Test
    fun theFileVerbsAndTheBaseName() {
        assertEquals("plan.md", MonarchAiToolCallForms.fileBaseName("docs/launch/plan.md"))
        assertEquals("plan.md", MonarchAiToolCallForms.fileBaseName("plan.md"))
        assertEquals("notes", MonarchAiToolCallForms.fileBaseName("docs/notes/"))
        assertEquals("plan.md", MonarchAiToolCallForms.fileBaseName("C:\\docs\\plan.md"))
        rule.setMonarchContent {
            MonarchAiFileEditChip(path = "a/created.md", action = MonarchAiToolFileAction.Created)
            MonarchAiFileEditChip(path = "a/gone.md", action = MonarchAiToolFileAction.Deleted)
            MonarchAiFileEditChip(path = "a/moved.md", action = MonarchAiToolFileAction.Renamed)
        }
        rule.onNodeWithText("Created created.md", useUnmergedTree = true).assertExists()
        rule.onNodeWithText("Deleted gone.md", useUnmergedTree = true).assertExists()
        rule.onNodeWithText("Renamed moved.md", useUnmergedTree = true).assertExists()
    }

    @Test
    fun aFileEditCardKeepsItsDetails() {
        rule.setMonarchContent { MonarchAiToolCall(part = step("w", "write_file"), fileEdit = { PlanEdit }) }
        val header = rule.onNode(hasText("Edited plan.md") and hasClickAction())
        header.assert(hasText("12 lines added, 3 lines removed"))
        header.performClick()
        rule.onNodeWithText("Tool: write_file").assertExists()
    }

    @Test
    fun theStateOfAGroupIsWaitingThenRunningThenFailedThenDone() {
        val waiting = step("p", state = MonarchAiToolCallState.PendingApproval)
        val running = step("r", state = MonarchAiToolCallState.Running)
        val failed = step("f", state = MonarchAiToolCallState.Failed)
        assertEquals(AiToolCallGroupState.Waiting, group.state(listOf(running, failed, waiting)))
        assertEquals(AiToolCallGroupState.Running, group.state(listOf(failed, running)))
        assertEquals(AiToolCallGroupState.Failed, group.state(listOf(step("a"), failed)))
        assertEquals(AiToolCallGroupState.Done, group.state(Finished))
        assertEquals(1, group.currentIndex(listOf(step("a"), running)))
        assertEquals(8_000L, group.totalDuration(Finished))
        assertEquals(1, group.failed(listOf(step("a"), failed)))
    }

    @Test
    fun aGroupIsOneLineThatOpensToItsSteps() {
        rule.setMonarchContent {
            MonarchAiToolCallGroup(parts = Finished, modifier = Modifier.verticalScroll(rememberScrollState()))
        }
        val header = rule.onNode(hasText("Ran 4 steps") and hasClickAction())
        header.assert(SemanticsMatcher.expectValue(SemanticsProperties.Role, Role.Button))
            .assert(hasText("8s"))
            .assertTouchTargetAtLeast48dp(rule.density)
        assertEquals("Collapsed", header.stateDescription())
        rule.onNodeWithText("Read file").assertDoesNotExist()
        header.performClick()
        assertEquals("Expanded", header.stateDescription())
        rule.onNodeWithContentDescription("Steps").assertExists()
        rule.onNode(hasText("Read file") and hasClickAction()).assertExists()
        rule.onNode(hasText("Send email") and hasClickAction()).assertExists()
    }

    @Test
    fun aRunningGroupNamesTheCurrentStepAndAWaitingOneSaysSo() {
        var parts by mutableStateOf(
            listOf(step("a"), step("b", "read_file", MonarchAiToolCallState.Running, seconds = null), step("c")),
        )
        rule.setMonarchContent { MonarchAiToolCallGroup(parts = parts) }
        rule.onNode(hasText("Running step 2 of 3: Read file") and hasClickAction()).assertExists()
        // The total time is not shown while steps run.
        rule.onNodeWithText("4s").assertDoesNotExist()
        parts = listOf(step("a"), step("b", state = MonarchAiToolCallState.PendingApproval, seconds = null))
        rule.onNode(hasText("Waiting for you") and hasClickAction()).assertExists()
    }

    @Test
    fun theOutcomeIsAnnouncedOnceWhenTheLastStepEnds() {
        var parts by mutableStateOf(
            listOf(step("a"), step("b", "read_file", MonarchAiToolCallState.Running, seconds = null)),
        )
        rule.setMonarchContent { MonarchAiToolCallGroup(parts = parts) }
        rule.onAllNodesWithContentDescription("Ran 2 steps, 1 failed").assertCountEquals(0)
        parts = listOf(step("a"), step("b", "read_file", MonarchAiToolCallState.Failed))
        rule.onNode(hasText("Ran 2 steps") and hasClickAction()).assert(hasText("1 failed"))
        rule.onNodeWithContentDescription("Ran 2 steps, 1 failed").assertExists()
    }

    @Test
    fun aGroupThatWasFinishedFromTheStartIsNotAnnounced() {
        rule.setMonarchContent { MonarchAiToolCallGroup(parts = Finished) }
        rule.onAllNodesWithContentDescription("Ran 4 steps").assertCountEquals(0)
    }

    @Test
    fun runsOfFoldableCallsBecomeGroupsFromTheThreshold() {
        val tokens = MonarchAiMessageTokens
        val tools = setOf(1, 2, 3, 5, 6)
        assertEquals(mapOf(1 to 4), tokens.toolRuns(8, 3) { it in tools })
        assertEquals(mapOf(1 to 4, 5 to 7), tokens.toolRuns(8, 2) { it in tools })
        // Never fewer than two, and 0 never groups.
        assertEquals(mapOf(1 to 4, 5 to 7), tokens.toolRuns(8, 1) { it in tools })
        assertTrue(tokens.toolRuns(8, 0) { it in tools }.isEmpty())
        assertTrue(tokens.toolRuns(8, 4) { it in tools }.isEmpty())
    }

    private fun reply(vararg parts: MonarchAiPart) = MonarchAiConversationMessage(
        id = "m1",
        role = MonarchAiRole.Assistant,
        parts = parts.toList(),
        createdAt = "2026-03-02T10:00:00.000Z",
    )

    @Test
    fun theMessageFoldsThreeCallsInARowAndKeepsTwoApart() {
        rule.setMonarchContent {
            MonarchAiMessage(
                message = reply(
                    step("a"),
                    step("b", "read_file"),
                    step("c", "write_file"),
                    MonarchAiTextPart("Done."),
                    step("d", "send_email"),
                    step("e", "create_event"),
                ),
                modifier = Modifier.verticalScroll(rememberScrollState()),
                showActions = false,
            )
        }
        rule.onNode(hasText("Ran 3 steps") and hasClickAction()).assertExists()
        rule.onNode(hasText("Read file") and hasClickAction()).assertDoesNotExist()
        rule.onNode(hasText("Send email") and hasClickAction()).assertExists()
        rule.onNode(hasText("Create event") and hasClickAction()).assertExists()
    }

    @Test
    fun aThresholdOfZeroNeverGroups() {
        val message = reply(step("a"), step("b", "read_file"), step("c", "write_file"))
        rule.setMonarchContent {
            MonarchAiMessage(
                message = message,
                modifier = Modifier.verticalScroll(rememberScrollState()),
                showActions = false,
                toolGroupThreshold = 0,
            )
        }
        rule.onNodeWithText("Ran 3 steps").assertDoesNotExist()
        rule.onNode(hasText("Read file") and hasClickAction()).assertExists()
    }

    @Test
    fun aCallWaitingForApprovalIsNeverFoldedAway() {
        rule.setMonarchContent {
            MonarchAiMessage(
                message = reply(
                    step("a"),
                    step("b", "read_file"),
                    step("c", "send_email", MonarchAiToolCallState.PendingApproval, seconds = null),
                ),
                modifier = Modifier.verticalScroll(rememberScrollState()),
                showActions = false,
                onApproveTool = { _, _ -> },
            )
        }
        rule.onNodeWithText("Approve").assertExists()
        rule.onNodeWithText("Ran 2 steps").assertDoesNotExist()
        rule.onNode(hasText("Read file") and hasClickAction()).assertExists()
    }
}
