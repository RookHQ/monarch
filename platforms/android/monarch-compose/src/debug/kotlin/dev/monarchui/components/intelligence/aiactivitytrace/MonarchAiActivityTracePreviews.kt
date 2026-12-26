@file:OptIn(ExperimentalMonarchApi::class)

package dev.monarchui.components.intelligence.aiactivitytrace

import androidx.compose.runtime.Composable
import dev.monarchui.ExperimentalMonarchApi
import dev.monarchui.internal.preview.MonarchPreviews
import dev.monarchui.internal.preview.PreviewFrame

private val PreviewItems = listOf(
    MonarchAiActivityItem.Reasoning(
        id = "r1",
        text = "The question is about last quarter, so start with the report and the forecast.",
        durationMs = 4000,
    ),
    MonarchAiActivityItem.Search(id = "s1", query = "Q3 revenue report", durationMs = 6000, sourceCount = 8),
    MonarchAiActivityItem.Edit(
        id = "e1",
        path = "docs/launch/summary.md",
        durationMs = 9000,
        additions = 12,
        deletions = 3,
    ),
)

@MonarchPreviews
@Composable
internal fun MonarchAiActivityTracePreview() {
    PreviewFrame {
        MonarchAiActivityTrace(items = PreviewItems, initiallyExpanded = true)
    }
}

@MonarchPreviews
@Composable
internal fun MonarchAiActivityTraceWorkingPreview() {
    PreviewFrame {
        MonarchAiActivityTrace(
            items = listOf(
                PreviewItems.first(),
                MonarchAiActivityItem.Search(
                    id = "s1",
                    query = "Q3 revenue report",
                    state = MonarchAiActivityState.Running,
                ),
            ),
        )
    }
}
