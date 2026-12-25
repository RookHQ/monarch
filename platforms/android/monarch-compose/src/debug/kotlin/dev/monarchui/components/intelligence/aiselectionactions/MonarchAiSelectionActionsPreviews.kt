package dev.monarchui.components.intelligence.aiselectionactions

import androidx.compose.runtime.Composable
import androidx.compose.ui.text.TextRange
import androidx.compose.ui.text.input.TextFieldValue
import dev.monarchui.ExperimentalMonarchApi
import dev.monarchui.internal.preview.MonarchPreviews
import dev.monarchui.internal.preview.PreviewFrame

@OptIn(ExperimentalMonarchApi::class)
@MonarchPreviews
@Composable
internal fun MonarchAiSelectionActionsPreview() {
    PreviewFrame {
        MonarchAiSelectionActions(
            value = TextFieldValue("Volunteers should arrive at eight.", TextRange(0, 10)),
            onValueChange = {},
            onRequest = { MonarchAiSelectionResult.Answer("") },
        )
    }
}
