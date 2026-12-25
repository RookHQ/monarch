package dev.monarchui.components.intelligence.aitablechanges

import androidx.compose.runtime.Composable
import dev.monarchui.ExperimentalMonarchApi
import dev.monarchui.internal.preview.MonarchPreviews
import dev.monarchui.internal.preview.PreviewFrame

@OptIn(ExperimentalMonarchApi::class)
@MonarchPreviews
@Composable
internal fun MonarchAiTableChangesPreview() {
    PreviewFrame {
        MonarchAiTableChanges(
            columns = listOf(
                MonarchAiTableChangesColumn("supplier", "Supplier"),
                MonarchAiTableChangesColumn("days", "Delivery", alignEnd = true),
            ),
            rows = listOf(
                MonarchAiTableChangeRow(
                    id = "alder",
                    kind = MonarchAiTableChangeKind.Edit,
                    values = mapOf("supplier" to "Alder & Finch", "days" to "9 days"),
                    changes = mapOf("days" to "6 days"),
                    reason = "The last five deliveries took six days or less.",
                ),
            ),
            onApply = {},
            onDiscard = {},
        )
    }
}
