@file:OptIn(ExperimentalMonarchApi::class)
@file:Suppress("CyclomaticComplexMethod") // One branch per kind of part.

package dev.monarchui.components.intelligence.aiautomationsentence

import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.FlowRow
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.semantics.heading
import androidx.compose.ui.semantics.paneTitle
import androidx.compose.ui.semantics.semantics
import dev.monarchui.ExperimentalMonarchApi
import dev.monarchui.components.actions.button.MonarchButton
import dev.monarchui.components.actions.button.MonarchButtonSize
import dev.monarchui.components.actions.button.MonarchButtonVariant
import dev.monarchui.components.forms.textfield.MonarchTextField
import dev.monarchui.components.intelligence.aiflow.AiFlowParamField
import dev.monarchui.components.intelligence.aiflow.MonarchAiAutomationStep
import dev.monarchui.components.overlays.menu.MonarchMenuItem
import dev.monarchui.components.workflow.conditioneditor.MonarchConditionEditor
import dev.monarchui.theme.MonarchTheme

/** Choices under their headings, as rows. */
@Composable
internal fun AiSentenceOptions(options: List<AiSentenceOption>, onPick: (AiSentenceOption) -> Unit) {
    Column(Modifier.fillMaxWidth()) {
        options.groupBy { it.group }.forEach { (group, list) ->
            if (group != null) {
                Text(
                    text = group,
                    modifier = Modifier.semantics { heading() },
                    style = MonarchTheme.typography.caption,
                    color = MonarchTheme.colors.textMuted,
                )
            }
            list.forEach { option ->
                MonarchMenuItem(
                    text = option.label,
                    onClick = { onPick(option) },
                    selected = if (option.selected) true else null,
                )
            }
        }
    }
}

/** What the open part of the sentence can be changed to. */
@Composable
internal fun AiSentenceEditor(tag: AiSentenceTag, edits: AiSentenceEdits, words: AiSentenceWords, onClose: () -> Unit) {
    val param = tag.param
    val stepId = tag.stepId
    val step = edits.step(stepId)
    Column(
        modifier = Modifier.fillMaxWidth().semantics { paneTitle = param?.label ?: tag.text },
        verticalArrangement = Arrangement.spacedBy(MonarchAiAutomationSentenceTokens.Gap),
    ) {
        var finish = false
        if (param != null && stepId != null) {
            val current = edits.paramsOf(stepId)[param.id]
            if (param.options.isNotEmpty()) {
                AiSentenceOptions(
                    param.options.map {
                        AiSentenceOption(it.value, it.label, param.label, it.value == current) {
                            edits.setParam(stepId, param.id, it.value)
                        }
                    },
                ) {
                    it.pick()
                    onClose()
                }
            } else {
                finish = true
                AiFlowParamField(param, current, "") { edits.setParam(stepId, param.id, it) }
            }
        } else if (step is MonarchAiAutomationStep.Condition) {
            finish = true
            MonarchConditionEditor(
                value = step.conditions,
                onValueChange = {
                    edits.commit(replaced(edits, step.copy(conditions = it)), step.id)
                },
                fields = edits.catalog.fields,
                match = step.match,
                onMatchChange = { edits.commit(replaced(edits, step.copy(match = it))) },
            )
        } else {
            Blocks(edits, stepId, step != null, words, onClose)
        }
        val set = param == null || edits.paramsOf(stepId.orEmpty())[param.id] != null
        val removable = stepId != null && set
        if (removable || finish) {
            FlowRow(
                modifier = Modifier.fillMaxWidth(),
                horizontalArrangement = Arrangement.spacedBy(MonarchAiAutomationSentenceTokens.Gap, Alignment.End),
            ) {
                if (removable) {
                    MonarchButton(
                        text = if (param != null) words.clear else words.remove,
                        onClick = {
                            if (param != null) edits.setParam(stepId, param.id, null) else edits.remove(stepId)
                            onClose()
                        },
                        variant = MonarchButtonVariant.Ghost,
                        size = MonarchButtonSize.Sm,
                    )
                }
                if (finish) MonarchButton(text = words.done, onClick = onClose, size = MonarchButtonSize.Sm)
            }
        }
    }
}

private fun replaced(edits: AiSentenceEdits, step: MonarchAiAutomationStep) =
    dev.monarchui.components.intelligence.aiflow.AiAutomationTree.replace(edits.value, step)

@Composable
private fun Blocks(
    edits: AiSentenceEdits,
    stepId: String?,
    action: Boolean,
    words: AiSentenceWords,
    onClose: () -> Unit,
) {
    val list = if (action) edits.catalog.actions else edits.catalog.triggers
    val type = if (action) {
        (edits.step(stepId) as? MonarchAiAutomationStep.Action)?.type
    } else {
        edits.value.trigger?.type
    }
    val heading = if (action) words.actions else words.vocabulary.whenever
    AiSentenceOptions(
        list.map { block ->
            AiSentenceOption(block.type, block.phrase ?: block.label, block.group ?: heading, block.type == type) {
                if (block.type != type) edits.swap(stepId, block)
            }
        },
    ) {
        it.pick()
        onClose()
    }
}

/** The field that writes on. */
@Composable
internal fun AiSentenceField(label: String, placeholder: String, query: String, onQuery: (String) -> Unit) {
    MonarchTextField(
        value = query,
        onValueChange = onQuery,
        modifier = Modifier.fillMaxWidth(),
        label = label,
        placeholder = placeholder,
    )
}
