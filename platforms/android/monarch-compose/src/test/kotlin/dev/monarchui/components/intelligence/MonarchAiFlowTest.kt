package dev.monarchui.components.intelligence

import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.verticalScroll
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Modifier
import androidx.compose.ui.semantics.SemanticsActions
import androidx.compose.ui.test.junit4.v2.createComposeRule
import androidx.compose.ui.test.onNodeWithContentDescription
import androidx.compose.ui.test.onNodeWithText
import androidx.compose.ui.test.performSemanticsAction
import dev.monarchui.ExperimentalMonarchApi
import dev.monarchui.components.intelligence.aiflow.AiAutomationTree
import dev.monarchui.components.intelligence.aiflow.MonarchAiAutomationProblem
import dev.monarchui.components.intelligence.aiflow.MonarchAiAutomationStepRun
import dev.monarchui.components.intelligence.aiflow.MonarchAiFlow
import dev.monarchui.components.intelligence.aiflow.describeMonarchAiAutomation
import dev.monarchui.components.intelligence.aiflow.monarchAiAutomationProblems
import dev.monarchui.testing.ComponentFixtures
import dev.monarchui.testing.fixture
import dev.monarchui.testing.setMonarchContent
import org.junit.Rule
import org.junit.runner.RunWith
import org.robolectric.RobolectricTestRunner
import kotlin.test.Test
import kotlin.test.assertEquals
import kotlin.test.assertNull

@OptIn(ExperimentalMonarchApi::class)
internal object MonarchAiFlowFixtures : ComponentFixtures {
    override val id = "ai-flow"
    override val fixtures = listOf(
        fixture("edit", tall = true) { MonarchAiFlow(AiAutomationTestValue, AiAutomationTestCatalog, {}) },
        fixture("open step", tall = true) {
            // The open card alone, so that no control is cut off by the window.
            MonarchAiFlow(
                AiAutomationTestValue.copy(trigger = null, steps = AiAutomationTestValue.steps.takeLast(1)),
                AiAutomationTestCatalog,
                {},
                initiallySelectedId = "note",
            )
        },
        fixture("run", tall = true) {
            MonarchAiFlow(
                AiAutomationTestValue,
                AiAutomationTestCatalog,
                {},
                run = mapOf(
                    "start" to MonarchAiAutomationStepRun(MonarchAiAutomationStepRun.State.Done),
                    "large" to MonarchAiAutomationStepRun(MonarchAiAutomationStepRun.State.Done),
                    "guide" to MonarchAiAutomationStepRun(MonarchAiAutomationStepRun.State.Running),
                    "desk" to MonarchAiAutomationStepRun(MonarchAiAutomationStepRun.State.Skipped),
                    "note" to MonarchAiAutomationStepRun(MonarchAiAutomationStepRun.State.Waiting),
                ),
            )
        },
    )
}

@OptIn(ExperimentalMonarchApi::class)
@RunWith(RobolectricTestRunner::class)
class MonarchAiFlowTest {
    @get:Rule
    val rule = createComposeRule()

    private var value = AiAutomationTestValue

    private fun show() {
        rule.setMonarchContent {
            var current by remember { mutableStateOf(AiAutomationTestValue) }
            MonarchAiFlow(
                value = current,
                catalog = AiAutomationTestCatalog,
                onValueChange = {
                    current = it
                    value = it
                },
                modifier = Modifier.verticalScroll(rememberScrollState()),
            )
        }
    }

    @Test
    fun aStepIsRemovedAndUndone() {
        show()
        rule.onNodeWithContentDescription("Options for Add a note").performSemanticsAction(SemanticsActions.OnClick)
        rule.onNodeWithText("Remove").performSemanticsAction(SemanticsActions.OnClick)
        rule.waitForIdle()
        assertEquals(1, value.steps.size)
        rule.onNodeWithText("Undo").performSemanticsAction(SemanticsActions.OnClick)
        rule.waitForIdle()
        assertEquals(AiAutomationTestValue, value)
    }

    @Test
    fun movingGoesIntoABranchAndStopsAtTheEnds() {
        val moved = AiAutomationTree.move(AiAutomationTestValue, "note", -1)!!
        assertEquals(1, moved.steps.size)
        assertEquals(Triple(2, 2, false), AiAutomationTree.position(moved, "note"))
        assertNull(AiAutomationTree.move(AiAutomationTestValue, "note", 1))
    }

    @Test
    fun problemsAndWordsMatchTheWeb() {
        assertEquals(emptyList(), monarchAiAutomationProblems(AiAutomationTestValue, AiAutomationTestCatalog))
        assertEquals(
            listOf(MonarchAiAutomationProblem.Kind.Trigger, MonarchAiAutomationProblem.Kind.Steps),
            monarchAiAutomationProblems(AiAutomationTestValue.copy(null, emptyList()), AiAutomationTestCatalog)
                .map { it.kind },
        )
        assertEquals(
            "When a form is submitted in Visit request, if Guests is at least 10 and Language is Portuguese, " +
                "assign it to Amara Okafor; otherwise send a message to Front desk, then add a note",
            describeMonarchAiAutomation(AiAutomationTestValue, AiAutomationTestCatalog),
        )
    }
}
