package dev.monarchui.sample.sections.intelligence

import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import dev.monarchui.ExperimentalMonarchApi
import dev.monarchui.components.intelligence.aifinetune.MonarchAiFineTune
import dev.monarchui.components.intelligence.aifinetune.MonarchAiFineTuneField
import dev.monarchui.components.intelligence.aifinetune.MonarchAiFineTuneProposal
import dev.monarchui.components.intelligence.aifinetune.MonarchAiFineTuneSection
import dev.monarchui.components.intelligence.aifinetune.MonarchAiFineTuneValue
import dev.monarchui.sample.CataloguePage

/** The catalogue page of AiFineTune. */
object MonarchAiFineTuneSection : CataloguePage {
    override val title = "AiFineTune"

    @Suppress("MagicNumber") // Demo data.
    @OptIn(ExperimentalMonarchApi::class)
    @Composable
    override fun Content() {
        var values by remember {
            mutableStateOf<Map<String, MonarchAiFineTuneValue>>(
                mapOf(
                    "padding" to MonarchAiFineTuneValue.Number(16.0),
                    "heading" to MonarchAiFineTuneValue.Text("Office closed Friday"),
                    "outline" to MonarchAiFineTuneValue.Flag(true),
                ),
            )
        }
        MonarchAiFineTune(
            title = "Notice",
            sections = listOf(
                MonarchAiFineTuneSection(
                    id = "content",
                    title = "Content",
                    fields = listOf(
                        MonarchAiFineTuneField.Number("padding", "Padding", minimum = 0.0, unit = "px"),
                        MonarchAiFineTuneField.Text("heading", "Heading"),
                        MonarchAiFineTuneField.Toggle("outline", "Outline"),
                    ),
                ),
            ),
            values = values,
            onValuesChange = { next, _ -> values = next },
            proposal = MonarchAiFineTuneProposal(
                id = "p1",
                values = mapOf("padding" to MonarchAiFineTuneValue.Number(24.0)),
                note = "More room around the text.",
            ),
            onAsk = {},
        )
    }
}
