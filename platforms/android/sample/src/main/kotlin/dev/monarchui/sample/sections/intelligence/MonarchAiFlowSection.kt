package dev.monarchui.sample.sections.intelligence

import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import dev.monarchui.ExperimentalMonarchApi
import dev.monarchui.components.forms.select.MonarchSelectOption
import dev.monarchui.components.intelligence.aiflow.MonarchAiAutomation
import dev.monarchui.components.intelligence.aiflow.MonarchAiAutomationBlock
import dev.monarchui.components.intelligence.aiflow.MonarchAiAutomationCatalog
import dev.monarchui.components.intelligence.aiflow.MonarchAiAutomationParam
import dev.monarchui.components.intelligence.aiflow.MonarchAiAutomationStep
import dev.monarchui.components.intelligence.aiflow.MonarchAiAutomationTrigger
import dev.monarchui.components.intelligence.aiflow.MonarchAiFlow
import dev.monarchui.sample.CataloguePage

/** The catalogue page of AiFlow. */
object MonarchAiFlowSection : CataloguePage {
    override val title = "AiFlow"

    @OptIn(ExperimentalMonarchApi::class)
    @Composable
    override fun Content() {
        val catalog = MonarchAiAutomationCatalog(
            triggers = listOf(MonarchAiAutomationBlock("form.submitted", "Form submitted")),
            actions = listOf(
                MonarchAiAutomationBlock(
                    type = "message.send",
                    label = "Send a message",
                    params = listOf(
                        MonarchAiAutomationParam(
                            id = "channel",
                            label = "Channel",
                            placeholder = "a channel",
                            options = listOf(MonarchSelectOption("front", "Front desk")),
                        ),
                    ),
                ),
                MonarchAiAutomationBlock("note.add", "Add a note"),
            ),
        )
        var automation by remember {
            mutableStateOf(
                MonarchAiAutomation(
                    trigger = MonarchAiAutomationTrigger("start", "form.submitted"),
                    steps = listOf(MonarchAiAutomationStep.Action("desk", "message.send")),
                ),
            )
        }
        MonarchAiFlow(value = automation, catalog = catalog, onValueChange = { automation = it })
    }
}
