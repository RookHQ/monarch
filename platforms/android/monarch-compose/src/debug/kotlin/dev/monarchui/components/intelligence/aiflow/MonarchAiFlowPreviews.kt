package dev.monarchui.components.intelligence.aiflow

import androidx.compose.runtime.Composable
import dev.monarchui.ExperimentalMonarchApi
import dev.monarchui.internal.preview.MonarchPreviews
import dev.monarchui.internal.preview.PreviewFrame

@OptIn(ExperimentalMonarchApi::class)
@MonarchPreviews
@Composable
internal fun MonarchAiFlowPreview() {
    PreviewFrame {
        MonarchAiFlow(
            value = MonarchAiAutomation(
                trigger = MonarchAiAutomationTrigger("start", "form.submitted"),
                steps = listOf(MonarchAiAutomationStep.Action("note", "note.add")),
            ),
            catalog = MonarchAiAutomationCatalog(
                triggers = listOf(MonarchAiAutomationBlock("form.submitted", "Form submitted")),
                actions = listOf(MonarchAiAutomationBlock("note.add", "Add a note")),
            ),
            onValueChange = {},
        )
    }
}
