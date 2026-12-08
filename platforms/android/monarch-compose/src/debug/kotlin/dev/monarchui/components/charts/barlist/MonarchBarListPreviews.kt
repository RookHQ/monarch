package dev.monarchui.components.charts.barlist

import androidx.compose.runtime.Composable
import dev.monarchui.components.charts.chartlegend.MonarchChartColor
import dev.monarchui.internal.preview.MonarchPreviews
import dev.monarchui.internal.preview.PreviewFrame

private val Referrers = listOf(
    MonarchBarListItem("Instagram", 1240.0),
    MonarchBarListItem("Direct", 860.0),
    MonarchBarListItem("X", 310.0),
)

private val Pages = listOf(
    MonarchBarListItem("/pricing", 4210.0),
    MonarchBarListItem("/docs", 2980.0, description = "Documentation"),
    MonarchBarListItem("/blog", 1120.0, highlighted = true),
    MonarchBarListItem("/legacy", null),
)

@MonarchPreviews
@Composable
internal fun MonarchBarListPreview() {
    PreviewFrame {
        MonarchBarList(items = Pages, ranked = true, label = "Top pages")
        MonarchBarList(items = Pages, limit = 2, onSelect = {})
        MonarchBarList(items = Referrers, label = "Top referrers", color = MonarchChartColor.Accent)
    }
}

@MonarchPreviews
@Composable
internal fun MonarchBarListStatesPreview() {
    PreviewFrame {
        MonarchBarList(items = emptyList())
        MonarchBarList(items = Pages, loading = true)
    }
}
