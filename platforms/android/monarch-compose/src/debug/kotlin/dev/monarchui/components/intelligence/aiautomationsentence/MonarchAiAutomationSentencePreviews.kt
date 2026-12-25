package dev.monarchui.components.intelligence.aiautomationsentence

import androidx.compose.runtime.Composable
import dev.monarchui.ExperimentalMonarchApi
import dev.monarchui.components.intelligence.aiflow.MonarchAiAutomation
import dev.monarchui.components.intelligence.aiflow.MonarchAiAutomationBlock
import dev.monarchui.components.intelligence.aiflow.MonarchAiAutomationCatalog
import dev.monarchui.internal.preview.MonarchPreviews
import dev.monarchui.internal.preview.PreviewFrame

@OptIn(ExperimentalMonarchApi::class)
@MonarchPreviews
@Composable
internal fun MonarchAiAutomationSentencePreview() {
    PreviewFrame {
        MonarchAiAutomationSentence(
            value = MonarchAiAutomation(),
            catalog = MonarchAiAutomationCatalog(
                triggers = listOf(MonarchAiAutomationBlock("form.submitted", "A form is submitted")),
                actions = listOf(MonarchAiAutomationBlock("note.add", "Add a note")),
            ),
            onValueChange = {},
        )
    }
}
