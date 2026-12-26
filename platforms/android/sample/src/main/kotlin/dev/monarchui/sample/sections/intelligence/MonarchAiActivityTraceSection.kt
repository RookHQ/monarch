@file:OptIn(ExperimentalMonarchApi::class)

package dev.monarchui.sample.sections.intelligence

import androidx.compose.runtime.Composable
import dev.monarchui.ExperimentalMonarchApi
import dev.monarchui.components.intelligence.aiactivitytrace.MonarchAiActivityItem
import dev.monarchui.components.intelligence.aiactivitytrace.MonarchAiActivityState
import dev.monarchui.components.intelligence.aiactivitytrace.MonarchAiActivityTrace
import dev.monarchui.sample.CatalogueCaption
import dev.monarchui.sample.CataloguePage

private val Finished = listOf(
    MonarchAiActivityItem.Reasoning(
        id = "r1",
        text = "The question is about last quarter, so start with the report and the forecast.",
        durationMs = 4000,
    ),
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

/** The catalogue page of AiActivityTrace. */
object MonarchAiActivityTraceSection : CataloguePage {
    override val title = "AiActivityTrace"

    @Composable
    override fun Content() {
        CatalogueCaption("Finished")
        MonarchAiActivityTrace(items = Finished, initiallyExpanded = true)
        CatalogueCaption("Working")
        MonarchAiActivityTrace(
            items = listOf(
                Finished.first(),
                MonarchAiActivityItem.Search(
                    id = "s1",
                    query = "Q3 revenue report",
                    state = MonarchAiActivityState.Running,
                ),
            ),
        )
    }
}
