@file:OptIn(ExperimentalMonarchApi::class)

package dev.monarchui.components.intelligence

import androidx.compose.ui.test.junit4.v2.createComposeRule
import androidx.compose.ui.test.onNodeWithText
import androidx.compose.ui.test.performClick
import dev.monarchui.ExperimentalMonarchApi
import dev.monarchui.components.intelligence.aiconversation.MonarchAiConversationMessage
import dev.monarchui.components.intelligence.aiconversation.MonarchAiJSON
import dev.monarchui.components.intelligence.aiconversation.MonarchAiRole
import dev.monarchui.components.intelligence.aiconversation.MonarchAiToolCallPart
import dev.monarchui.components.intelligence.aiconversation.MonarchAiToolCallState
import dev.monarchui.components.intelligence.aimessage.MonarchAiMessage
import dev.monarchui.components.intelligence.aitoolapproval.MonarchAiToolApproval
import dev.monarchui.components.intelligence.aitoolapproval.MonarchAiToolApprovalFormat
import dev.monarchui.components.intelligence.aitoolapproval.MonarchAiToolApprovalLabels
import dev.monarchui.components.intelligence.aitoolapproval.MonarchAiToolApprovalOptions
import dev.monarchui.testing.ComponentFixtures
import dev.monarchui.testing.fixture
import dev.monarchui.testing.setMonarchContent
import org.junit.Rule
import org.junit.runner.RunWith
import org.robolectric.RobolectricTestRunner
import org.robolectric.annotation.Config
import kotlin.test.Test
import kotlin.test.assertEquals

private val BookingInput = MonarchAiJSON.Object(
    mapOf("room" to MonarchAiJSON.Text("Room 4"), "notes" to MonarchAiJSON.Null),
)

private fun booking() = MonarchAiToolCallPart(
    id = "call-1",
    name = "book_room",
    input = BookingInput,
    state = MonarchAiToolCallState.PendingApproval,
)

/** The options of the approval card: what it hides and the strings it replaces. */
internal object MonarchAiToolApprovalOptionsFixtures : ComponentFixtures {
    override val id = "ai-tool-approval"
    override val fixtures = listOf(
        fixture("a plain yes or no") {
            MonarchAiToolApproval(
                part = booking(),
                onApprove = {},
                onDeny = {},
                labels = MonarchAiToolApprovalLabels(eyebrow = "", approve = "Yes", deny = "No"),
                describeTool = { "Book Room 4 for Thursday at 15:00?" },
                showArguments = false,
                allowReason = false,
                showRisk = false,
            )
        },
    )
}

@RunWith(RobolectricTestRunner::class)
@Config(qualifiers = "en-rUS")
class MonarchAiToolApprovalOptionsTest {
    @get:Rule
    val rule = createComposeRule()

    @Test
    fun byDefaultTheArgumentsTheReasonControlAndTheRiskShow() {
        rule.setMonarchContent { MonarchAiToolApproval(part = booking(), onApprove = {}, onDeny = {}) }
        rule.onNodeWithText("Approval needed").assertExists()
        rule.onNodeWithText("Details").assertExists()
        rule.onNodeWithText("Room 4").assertExists()
        rule.onNodeWithText("Medium risk").assertExists()
        rule.onNodeWithText("Edit arguments").assertExists()
        rule.onNodeWithText("Add a reason").assertExists()
    }

    @Test
    fun showArgumentsFalseHidesTheArgumentsAndTheEditor() {
        rule.setMonarchContent {
            MonarchAiToolApproval(part = booking(), onApprove = {}, onDeny = {}, showArguments = false)
        }
        rule.onNodeWithText("Details").assertDoesNotExist()
        rule.onNodeWithText("Room 4").assertDoesNotExist()
        rule.onNodeWithText("Edit arguments").assertDoesNotExist()
        rule.onNodeWithText("Approve").assertExists()
    }

    @Test
    fun allowReasonFalseHidesAddAReasonAndDenySendsNoReason() {
        val reasons = mutableListOf<String?>()
        rule.setMonarchContent {
            MonarchAiToolApproval(part = booking(), onApprove = {}, onDeny = { reasons += it }, allowReason = false)
        }
        rule.onNodeWithText("Add a reason").assertDoesNotExist()
        rule.onNodeWithText("Deny").performClick()
        assertEquals(listOf<String?>(null), reasons)
    }

    @Test
    fun editableFalseHidesEditArguments() {
        rule.setMonarchContent {
            MonarchAiToolApproval(part = booking(), onApprove = {}, onDeny = {}, editable = false)
        }
        rule.onNodeWithText("Edit arguments").assertDoesNotExist()
        rule.onNodeWithText("Details").assertExists()
    }

    @Test
    fun showRiskFalseAndAnEmptyRiskTextHideTheBadge() {
        rule.setMonarchContent {
            MonarchAiToolApproval(part = booking(), onApprove = {}, onDeny = {}, showRisk = false)
        }
        rule.onNodeWithText("Medium risk").assertDoesNotExist()
    }

    @Test
    fun anEmptyRiskTextShowsNoBadge() {
        rule.setMonarchContent {
            MonarchAiToolApproval(
                part = booking(),
                onApprove = {},
                onDeny = {},
                labels = MonarchAiToolApprovalLabels(risk = { "" }),
            )
        }
        rule.onNodeWithText("Medium risk").assertDoesNotExist()
        rule.onNodeWithText("Approve").assertExists()
    }

    @Test
    fun anEmptyEyebrowShowsNothing() {
        rule.setMonarchContent {
            MonarchAiToolApproval(
                part = booking(),
                onApprove = {},
                onDeny = {},
                labels = MonarchAiToolApprovalLabels(eyebrow = ""),
            )
        }
        rule.onNodeWithText("Approval needed").assertDoesNotExist()
        rule.onNodeWithText("Book room").assertExists()
    }

    @Test
    fun theStandInForAnEmptyValueCanBeReplaced() {
        assertEquals("—", MonarchAiToolApprovalFormat.readable(MonarchAiJSON.Null))
        assertEquals("None", MonarchAiToolApprovalFormat.readable(MonarchAiJSON.Null, "None"))
        assertEquals(
            listOf("Room" to "Room 4", "Notes" to "None"),
            MonarchAiToolApprovalFormat.rows(BookingInput, emptyMap(), "None"),
        )
        rule.setMonarchContent {
            MonarchAiToolApproval(
                part = booking(),
                onApprove = {},
                onDeny = {},
                labels = MonarchAiToolApprovalLabels(emptyValue = "None"),
            )
        }
        rule.onNodeWithText("None").assertExists()
        rule.onNodeWithText("—").assertDoesNotExist()
    }

    @Test
    fun aPlainYesOrNoAsksOnlyTheQuestion() {
        var approved = 0
        rule.setMonarchContent {
            MonarchAiToolApproval(
                part = booking(),
                onApprove = { approved++ },
                onDeny = {},
                labels = MonarchAiToolApprovalLabels(eyebrow = "", approve = "Yes", deny = "No"),
                describeTool = { "Book Room 4 for Thursday at 15:00?" },
                showArguments = false,
                allowReason = false,
                showRisk = false,
            )
        }
        rule.onNodeWithText("Book Room 4 for Thursday at 15:00?").assertExists()
        rule.onNodeWithText("Details").assertDoesNotExist()
        rule.onNodeWithText("Add a reason").assertDoesNotExist()
        rule.onNodeWithText("No").assertExists()
        rule.onNodeWithText("Yes").performClick()
        assertEquals(1, approved)
    }

    @Test
    fun theMessagePassesTheOptionsToItsApprovalCard() {
        rule.setMonarchContent {
            MonarchAiMessage(
                message = MonarchAiConversationMessage(
                    id = "m1",
                    role = MonarchAiRole.Assistant,
                    parts = listOf(booking()),
                    createdAt = "2026-11-05T09:05:00.000Z",
                ),
                onApproveTool = { _, _ -> },
                onDenyTool = { _, _ -> },
                showActions = false,
                toolLabels = mapOf("book_room" to "Book a room"),
                toolApproval = MonarchAiToolApprovalOptions(
                    showArguments = false,
                    allowReason = false,
                    showRisk = false,
                ),
            )
        }
        rule.onNodeWithText("Book a room").assertExists()
        rule.onNodeWithText("Details").assertDoesNotExist()
        rule.onNodeWithText("Add a reason").assertDoesNotExist()
        rule.onNodeWithText("Medium risk").assertDoesNotExist()
        rule.onNodeWithText("Approve").assertExists()
    }
}
