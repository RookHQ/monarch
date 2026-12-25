package dev.monarchui.components.intelligence

import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.verticalScroll
import androidx.compose.ui.Modifier
import androidx.compose.ui.semantics.SemanticsActions
import androidx.compose.ui.test.assertIsNotEnabled
import androidx.compose.ui.test.junit4.v2.createComposeRule
import androidx.compose.ui.test.onNodeWithContentDescription
import androidx.compose.ui.test.onNodeWithText
import androidx.compose.ui.test.performSemanticsAction
import dev.monarchui.ExperimentalMonarchApi
import dev.monarchui.components.intelligence.aitablechanges.MonarchAiTableChangeKind
import dev.monarchui.components.intelligence.aitablechanges.MonarchAiTableChangeResult
import dev.monarchui.components.intelligence.aitablechanges.MonarchAiTableChangeRow
import dev.monarchui.components.intelligence.aitablechanges.MonarchAiTableChanges
import dev.monarchui.components.intelligence.aitablechanges.MonarchAiTableChangesColumn
import dev.monarchui.components.intelligence.aitablechanges.MonarchAiTableChangesState
import dev.monarchui.components.intelligence.aitablechanges.MonarchAiTableChangesTokens
import dev.monarchui.testing.AllThemes
import dev.monarchui.testing.ComponentFixtures
import dev.monarchui.testing.fixture
import dev.monarchui.testing.setMonarchContent
import dev.monarchui.theme.MonarchColors
import org.junit.Rule
import org.junit.runner.RunWith
import org.robolectric.RobolectricTestRunner
import kotlin.test.Test
import kotlin.test.assertEquals

@OptIn(ExperimentalMonarchApi::class)
private val Columns = listOf(
    MonarchAiTableChangesColumn("supplier", "Supplier"),
    MonarchAiTableChangesColumn("days", "Delivery", alignEnd = true),
)

@OptIn(ExperimentalMonarchApi::class)
private fun row(id: String, kind: MonarchAiTableChangeKind, name: String, days: String) =
    MonarchAiTableChangeRow(id, kind, mapOf("supplier" to name, "days" to days))

@OptIn(ExperimentalMonarchApi::class)
private val Rows = listOf(
    row("norvale", MonarchAiTableChangeKind.Remove, "Norvale Paper", "14 days")
        .copy(reason = "No orders since March."),
    row("alder", MonarchAiTableChangeKind.Edit, "Alder & Finch", "9 days").copy(changes = mapOf("days" to "6 days")),
    row("kestrel", MonarchAiTableChangeKind.Add, "Kestrel Print", "4 days"),
)

@OptIn(ExperimentalMonarchApi::class)
private val Partial = Rows.map {
    if (it.id == "alder") {
        it.copy(result = MonarchAiTableChangeResult.Failed, error = "Someone else is editing this supplier.")
    } else {
        it.copy(result = MonarchAiTableChangeResult.Applied)
    }
}

@OptIn(ExperimentalMonarchApi::class)
internal object MonarchAiTableChangesFixtures : ComponentFixtures {
    override val id = "ai-table-changes"
    override val fixtures = listOf(
        fixture("review", tall = true) {
            MonarchAiTableChanges(columns = Columns, rows = Rows, onApply = {}, onDiscard = {})
        },
        fixture("partly failed", tall = true) {
            MonarchAiTableChanges(
                columns = Columns,
                rows = Partial,
                onApply = {},
                onUndo = {},
                state = MonarchAiTableChangesState.Partial,
            )
        },
        fixture("applying, one left out", tall = true) {
            MonarchAiTableChanges(
                columns = Columns,
                rows = Rows,
                onApply = {},
                state = MonarchAiTableChangesState.Applying,
                selected = listOf("norvale", "kestrel"),
            )
        },
        fixture("nothing to change") { MonarchAiTableChanges(columns = Columns, rows = emptyList(), onApply = {}) },
    )
}

@OptIn(ExperimentalMonarchApi::class)
@RunWith(RobolectricTestRunner::class)
class MonarchAiTableChangesTest {
    @get:Rule
    val rule = createComposeRule()

    private fun click(text: String) = rule.onNodeWithText(text).performSemanticsAction(SemanticsActions.OnClick)

    private fun toggle(name: String) =
        rule.onNodeWithContentDescription(name).performSemanticsAction(SemanticsActions.OnClick)

    @Test
    fun onlyTheIncludedRowsAreAppliedAndNothingBeforeThat() {
        val applied = mutableListOf<List<String>>()
        rule.setMonarchContent {
            MonarchAiTableChanges(
                columns = Columns,
                rows = Rows,
                onApply = { applied += it },
                modifier = Modifier.verticalScroll(rememberScrollState()),
            )
        }
        rule.onNodeWithText("1 removal · 1 edit · 1 addition").assertExists()
        toggle("Edit: Alder & Finch")
        rule.onNodeWithText("1 removal · 1 addition").assertExists()
        assertEquals(emptyList(), applied)
        click("Apply 2 changes")
        assertEquals(listOf(listOf("norvale", "kestrel")), applied)
        toggle("Include all changes")
        toggle("Include all changes")
        rule.onNodeWithText("Nothing selected").assertExists()
        rule.onNodeWithText("Apply changes").assertIsNotEnabled()
    }

    @Test
    fun anEditIsReadAsWasAndNowAndAReasonOpens() {
        rule.setMonarchContent { MonarchAiTableChanges(columns = Columns, rows = Rows, onApply = {}) }
        rule.onNodeWithContentDescription("Was 9 days, now 6 days", substring = true, useUnmergedTree = true)
            .assertExists()
        rule.onNodeWithText("No orders since March.").assertDoesNotExist()
        toggle("Why: Norvale Paper")
        rule.onNodeWithText("No orders since March.").assertExists()
    }

    @Test
    fun aPartialFailureRetriesOnlyTheFailedRows() {
        val applied = mutableListOf<List<String>>()
        rule.setMonarchContent {
            MonarchAiTableChanges(
                columns = Columns,
                rows = Partial,
                onApply = { applied += it },
                state = MonarchAiTableChangesState.Partial,
                onUndo = {},
            )
        }
        rule.onNodeWithText("2 applied, 1 not applied").assertExists()
        rule.onNodeWithText("Someone else is editing this supplier.").assertExists()
        click("Try again")
        assertEquals(listOf(listOf("alder")), applied)
    }

    @Test
    fun marksFollowTheStateInEveryTheme() {
        val add = Rows.last()
        val state = MonarchAiTableChangesState.Applied
        assertEquals(
            MonarchAiTableChangesTokens.Mark.LeftOut,
            MonarchAiTableChangesTokens.mark(add, false, state),
        )
        AllThemes.forEach { theme ->
            val c = MonarchColors(theme.colors)
            val mark = MonarchAiTableChangesTokens.Mark.Remove
            assertEquals(c.dangerStrong, MonarchAiTableChangesTokens.markColor(mark, true, c), theme.id)
            assertEquals(c.textMuted, MonarchAiTableChangesTokens.markColor(mark, false, c), theme.id)
        }
    }
}
