package dev.monarchui.sample.sections.intelligence

import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.text.input.TextFieldValue
import dev.monarchui.ExperimentalMonarchApi
import dev.monarchui.components.intelligence.aiselectionactions.MonarchAiSelectionActions
import dev.monarchui.components.intelligence.aiselectionactions.MonarchAiSelectionResult
import dev.monarchui.sample.CataloguePage

/** The catalogue page of AiSelectionActions. */
object MonarchAiSelectionActionsSection : CataloguePage {
    override val title = "AiSelectionActions"

    @OptIn(ExperimentalMonarchApi::class)
    @Composable
    override fun Content() {
        var value by remember {
            mutableStateOf(
                TextFieldValue("Volunteers should arrive at eight in the morning to set up the tables."),
            )
        }
        MonarchAiSelectionActions(
            value = value,
            onValueChange = { value = it },
            onRequest = { MonarchAiSelectionResult.Replacement("Volunteers arrive at eight to set up.") },
            label = "Select a passage",
        )
    }
}
