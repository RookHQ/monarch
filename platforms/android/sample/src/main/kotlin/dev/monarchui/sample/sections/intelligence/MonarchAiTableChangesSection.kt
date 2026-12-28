package dev.monarchui.sample.sections.intelligence

import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import dev.monarchui.ExperimentalMonarchApi
import dev.monarchui.components.intelligence.aitablechanges.MonarchAiTableChangeKind
import dev.monarchui.components.intelligence.aitablechanges.MonarchAiTableChangeRow
import dev.monarchui.components.intelligence.aitablechanges.MonarchAiTableChanges
import dev.monarchui.components.intelligence.aitablechanges.MonarchAiTableChangesColumn
import dev.monarchui.components.intelligence.aitablechanges.MonarchAiTableChangesState
import dev.monarchui.sample.CataloguePage

/** The catalogue page of AiTableChanges. */
object MonarchAiTableChangesSection : CataloguePage {
    override val title = "AiTableChanges"

    @OptIn(ExperimentalMonarchApi::class)
    @Composable
    override fun Content() {
        var state by remember { mutableStateOf(MonarchAiTableChangesState.Review) }
        MonarchAiTableChanges(
            title = "Tidy up the supplier list",
            columns = listOf(
                MonarchAiTableChangesColumn("supplier", "Supplier"),
                MonarchAiTableChangesColumn("category", "Category"),
                MonarchAiTableChangesColumn("days", "Delivery", alignEnd = true),
            ),
            rows = listOf(
                MonarchAiTableChangeRow(
                    id = "norvale",
                    kind = MonarchAiTableChangeKind.Remove,
                    values = mapOf("supplier" to "Norvale Paper", "category" to "Packaging", "days" to "14 days"),
                    reason = "No orders since March, and its contract ended in June.",
                ),
                MonarchAiTableChangeRow(
                    id = "alder",
                    kind = MonarchAiTableChangeKind.Edit,
                    values = mapOf("supplier" to "Alder & Finch", "category" to "Packaging", "days" to "9 days"),
                    changes = mapOf("days" to "6 days"),
                ),
                MonarchAiTableChangeRow(
                    id = "kestrel",
                    kind = MonarchAiTableChangeKind.Add,
                    values = mapOf("supplier" to "Kestrel Print", "category" to "Labels", "days" to "4 days"),
                ),
            ),
            state = state,
            onApply = { state = MonarchAiTableChangesState.Applied },
            onUndo = { state = MonarchAiTableChangesState.Undone },
        )
    }
}
