package dev.monarchui.components.intelligence.aifinetune

import androidx.compose.runtime.Composable
import dev.monarchui.ExperimentalMonarchApi
import dev.monarchui.internal.preview.MonarchPreviews
import dev.monarchui.internal.preview.PreviewFrame

@OptIn(ExperimentalMonarchApi::class)
@MonarchPreviews
@Composable
internal fun MonarchAiFineTunePreview() {
    PreviewFrame {
        MonarchAiFineTune(
            sections = listOf(
                MonarchAiFineTuneSection(
                    id = "layout",
                    title = "Layout",
                    fields = listOf(MonarchAiFineTuneField.Number("padding", "Padding", unit = "px")),
                ),
            ),
            values = mapOf("padding" to MonarchAiFineTuneValue.Number(16.0)),
            onValuesChange = { _, _ -> },
            proposal = MonarchAiFineTuneProposal(
                "p1",
                mapOf("padding" to MonarchAiFineTuneValue.Number(24.0)),
            ),
            onAsk = {},
        )
    }
}
