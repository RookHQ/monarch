package dev.monarchui.sample.sections.intelligence

import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import dev.monarchui.ExperimentalMonarchApi
import dev.monarchui.components.intelligence.aiautomationsentence.MonarchAiAutomationSentence
import dev.monarchui.components.intelligence.aiautomationsentence.MonarchAiAutomationTestResult
import dev.monarchui.components.intelligence.aiflow.MonarchAiAutomation
import dev.monarchui.components.intelligence.aiflow.MonarchAiAutomationBlock
import dev.monarchui.components.intelligence.aiflow.MonarchAiAutomationCatalog
import dev.monarchui.sample.CataloguePage

/** The catalogue page of AiAutomationSentence. */
object MonarchAiAutomationSentenceSection : CataloguePage {
    override val title = "AiAutomationSentence"

    @OptIn(ExperimentalMonarchApi::class)
    @Composable
    override fun Content() {
        var automation by remember { mutableStateOf(MonarchAiAutomation()) }
        MonarchAiAutomationSentence(
            value = automation,
            catalog = MonarchAiAutomationCatalog(
                triggers = listOf(MonarchAiAutomationBlock("form.submitted", "a form is submitted")),
                actions = listOf(MonarchAiAutomationBlock("note.add", "add a note")),
            ),
            onValueChange = { automation = it },
            onEnabledChange = { _, _ -> },
            onTest = { MonarchAiAutomationTestResult(ok = true) },
        )
    }
}
