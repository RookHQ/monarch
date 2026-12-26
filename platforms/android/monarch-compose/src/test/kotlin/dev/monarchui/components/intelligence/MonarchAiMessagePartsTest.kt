@file:OptIn(ExperimentalMonarchApi::class)

package dev.monarchui.components.intelligence

import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.verticalScroll
import androidx.compose.ui.Modifier
import androidx.compose.ui.test.assert
import androidx.compose.ui.test.hasClickAction
import androidx.compose.ui.test.hasText
import androidx.compose.ui.test.junit4.v2.createComposeRule
import androidx.compose.ui.test.onNodeWithText
import androidx.compose.ui.test.performClick
import androidx.compose.ui.test.performScrollTo
import dev.monarchui.ExperimentalMonarchApi
import dev.monarchui.components.intelligence.aiconversation.MonarchAiConversationMessage
import dev.monarchui.components.intelligence.aiconversation.MonarchAiErrorPart
import dev.monarchui.components.intelligence.aiconversation.MonarchAiJSON
import dev.monarchui.components.intelligence.aiconversation.MonarchAiPart
import dev.monarchui.components.intelligence.aiconversation.MonarchAiPlanPart
import dev.monarchui.components.intelligence.aiconversation.MonarchAiPlanStep
import dev.monarchui.components.intelligence.aiconversation.MonarchAiPlanStepState
import dev.monarchui.components.intelligence.aiconversation.MonarchAiRole
import dev.monarchui.components.intelligence.aiconversation.MonarchAiToolCallPart
import dev.monarchui.components.intelligence.aiconversation.MonarchAiToolCallState
import dev.monarchui.components.intelligence.aierrormessage.MonarchAiErrorDetailsPlacement
import dev.monarchui.components.intelligence.aierrormessage.MonarchAiErrorMessageOptions
import dev.monarchui.components.intelligence.aimessage.MonarchAiMessage
import dev.monarchui.components.intelligence.aimessage.MonarchAiMessagePartsVariant
import dev.monarchui.components.intelligence.aimessage.MonarchAiMessageTokens
import dev.monarchui.components.intelligence.aiplan.MonarchAiPlanDecision
import dev.monarchui.testing.ComponentFixtures
import dev.monarchui.testing.fixture
import dev.monarchui.testing.setMonarchContent
import org.junit.Rule
import org.junit.runner.RunWith
import org.robolectric.RobolectricTestRunner
import org.robolectric.annotation.Config
import kotlin.test.Test
import kotlin.test.assertEquals
import kotlin.test.assertNull

private fun reply(vararg parts: MonarchAiPart) = MonarchAiConversationMessage(
    id = "m1",
    role = MonarchAiRole.Assistant,
    parts = parts.toList(),
    createdAt = "2026-11-05T09:05:00.000Z",
)

private fun finishedCall(id: String = "t1", name: String = "search_documents") = MonarchAiToolCallPart(
    id = id,
    name = name,
    input = MonarchAiJSON.Object(mapOf("query" to MonarchAiJSON.Text("meeting notes"))),
    state = MonarchAiToolCallState.Succeeded,
    startedAt = "2026-03-02T10:15:00.000Z",
    endedAt = "2026-03-02T10:15:01.600Z",
)

private val Plan = MonarchAiPlanPart(
    listOf(MonarchAiPlanStep("p1", "Find the invoice"), MonarchAiPlanStep("p2", "Send the reminder")),
)

/** The parts of a message that use the full components: tool calls and plans. */
internal object MonarchAiMessagePartsFixtures : ComponentFixtures {
    override val id = "ai-message"
    override val fixtures = listOf(
        fixture("a finished tool call, rich and compact") {
            MonarchAiMessage(message = reply(finishedCall()), showTimestamp = false, showActions = false)
            MonarchAiMessage(
                message = reply(finishedCall()),
                showTimestamp = false,
                showActions = false,
                partsVariant = MonarchAiMessagePartsVariant.Compact,
            )
        },
        fixture("a plan waiting for a decision", tall = true) {
            MonarchAiMessage(
                message = reply(MonarchAiPlanPart(listOf(MonarchAiPlanStep("p1", "Find the invoice")))),
                showTimestamp = false,
                showActions = false,
                onApprovePlan = { _, _ -> },
                onRejectPlan = {},
            )
        },
    )
}

@RunWith(RobolectricTestRunner::class)
@Config(qualifiers = "en-rUS")
class MonarchAiMessagePartsTest {
    @get:Rule
    val rule = createComposeRule()

    @Test
    fun aToolCallIsTheFullCardWithThePlainWordsNameAndItsDetails() {
        rule.setMonarchContent {
            MonarchAiMessage(
                message = reply(finishedCall()),
                modifier = Modifier.verticalScroll(rememberScrollState()),
                showActions = false,
            )
        }
        rule.onNodeWithText("search_documents").assertDoesNotExist()
        val header = rule.onNode(hasText("Search documents") and hasClickAction())
        header.assert(hasText("Done")).assert(hasText("2s"))
        header.performClick()
        rule.onNodeWithText("Tool: search_documents").assertExists()
    }

    @Test
    fun toolLabelsAndDescribeToolNameTheCall() {
        rule.setMonarchContent {
            Column {
                MonarchAiMessage(
                    message = reply(finishedCall()),
                    showActions = false,
                    toolLabels = mapOf("search_documents" to "Look through the files"),
                )
                MonarchAiMessage(
                    message = reply(finishedCall()),
                    showActions = false,
                    describeTool = { "Searched for meeting notes" },
                )
            }
        }
        rule.onNode(hasText("Look through the files") and hasClickAction()).assertExists()
        rule.onNode(hasText("Searched for meeting notes") and hasClickAction()).assertExists()
    }

    @Test
    fun theCompactVariantKeepsTheOneLineRowWithTheRawName() {
        rule.setMonarchContent {
            MonarchAiMessage(
                message = reply(finishedCall()),
                showActions = false,
                partsVariant = MonarchAiMessagePartsVariant.Compact,
            )
        }
        rule.onNode(hasText("search_documents, Done") and hasClickAction()).assertExists()
        rule.onNodeWithText("Search documents").assertDoesNotExist()
    }

    @Test
    fun aPlanWithAHandlerIsThePlanCardAndApprovesWithItsSteps() {
        val approved = mutableListOf<List<String>>()
        var rejected = 0
        rule.setMonarchContent {
            MonarchAiMessage(
                message = reply(Plan),
                modifier = Modifier.verticalScroll(rememberScrollState()),
                showActions = false,
                onApprovePlan = { steps, part ->
                    assertEquals(Plan, part)
                    approved += steps.map { it.label }
                },
                onRejectPlan = { rejected++ },
            )
        }
        rule.onNodeWithText("Proposed plan").assertExists()
        rule.onNodeWithText("Reject").assertExists()
        rule.onNodeWithText("Approve plan").performScrollTo().performClick()
        assertEquals(listOf(listOf("Find the invoice", "Send the reminder")), approved)
        assertEquals(0, rejected)
    }

    @Test
    fun aPlanWithoutAHandlerOrInTheCompactVariantIsReadOnlyProgress() {
        rule.setMonarchContent {
            Column {
                MonarchAiMessage(message = reply(Plan), showActions = false)
                MonarchAiMessage(
                    message = reply(Plan),
                    showActions = false,
                    partsVariant = MonarchAiMessagePartsVariant.Compact,
                    onApprovePlan = { _, _ -> },
                )
            }
        }
        rule.onNodeWithText("Approve plan").assertDoesNotExist()
        rule.onNodeWithText("Proposed plan").assertDoesNotExist()
    }

    @Test
    fun theErrorCardOptionsArePassedThroughPerError() {
        val error = MonarchAiErrorPart(code = "rate_limited", message = "Zu viele Anfragen.", retryable = false)
        rule.setMonarchContent {
            MonarchAiMessage(
                message = reply(error),
                showActions = false,
                errorMessage = { part ->
                    assertEquals(error, part)
                    MonarchAiErrorMessageOptions(MonarchAiErrorDetailsPlacement.Description, title = "Bitte warten")
                },
            )
        }
        rule.onNodeWithText("Bitte warten", useUnmergedTree = true).assertExists()
        rule.onNodeWithText("Zu viele Anfragen.", useUnmergedTree = true).assertExists()
        rule.onNodeWithText("Technical details").assertDoesNotExist()
    }

    @Test
    fun aPlanWhoseStepsMovedWasApprovedBefore() {
        val moved = MonarchAiPlanPart(
            listOf(
                MonarchAiPlanStep("p1", "Find the invoice", MonarchAiPlanStepState.Done),
                MonarchAiPlanStep("p2", "Send the reminder"),
            ),
        )
        assertEquals(MonarchAiPlanDecision.Approved, MonarchAiMessageTokens.planDecision(moved))
        assertNull(MonarchAiMessageTokens.planDecision(Plan))
        rule.setMonarchContent {
            MonarchAiMessage(message = reply(moved), showActions = false, onApprovePlan = { _, _ -> })
        }
        rule.onNodeWithText("Approve plan").assertDoesNotExist()
        rule.onNodeWithText("Proposed plan").assertExists()
    }
}
