@file:OptIn(ExperimentalMonarchApi::class)
@file:Suppress("LongParameterList", "ComplexCondition") // What the steps of one flow share.

package dev.monarchui.components.intelligence.aiflow

import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.heightIn
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.drawBehind
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.semantics.heading
import androidx.compose.ui.semantics.semantics
import dev.monarchui.ExperimentalMonarchApi
import dev.monarchui.components.actions.button.MonarchButton
import dev.monarchui.components.actions.button.MonarchButtonSize
import dev.monarchui.components.actions.iconbutton.MonarchIconButton
import dev.monarchui.components.layout.divider.MonarchDivider
import dev.monarchui.components.layout.divider.MonarchDividerVariant
import dev.monarchui.components.overlays.menu.MonarchMenu
import dev.monarchui.components.overlays.menu.MonarchMenuItem
import dev.monarchui.components.workflow.conditioneditor.MonarchCondition
import dev.monarchui.foundation.icon.MonarchIcon
import dev.monarchui.foundation.icon.MonarchIconSize
import dev.monarchui.internal.MonarchGlyphs
import dev.monarchui.theme.MonarchTheme

/** Everything the steps of one flow share. */
internal class AiFlowScope(
    val value: MonarchAiAutomation,
    val catalog: MonarchAiAutomationCatalog,
    val words: AiFlowWords,
    val run: Map<String, MonarchAiAutomationStepRun>?,
    val editable: Boolean,
    val selected: String?,
    val problems: List<MonarchAiAutomationProblem>,
    val detail: (@Composable (String) -> Unit)?,
    val onSelect: (String?) -> Unit,
    val onChange: (MonarchAiAutomation) -> Unit,
    val createId: () -> String,
    val announce: (String) -> Unit,
    val onRemoved: (MonarchAiAutomation, String) -> Unit,
) {
    fun name(step: MonarchAiAutomationStep): String = when (step) {
        is MonarchAiAutomationStep.Condition -> words.condition
        is MonarchAiAutomationStep.Action -> AiAutomationTree.action(catalog, step.type)?.label ?: words.unknown
    }

    fun triggerName(): String? = value.trigger?.let {
        AiAutomationTree.trigger(catalog, it.type)?.label ?: words.unknown
    }

    fun pickTrigger(block: MonarchAiAutomationBlock) {
        val id = value.trigger?.id ?: createId()
        onChange(value.copy(trigger = MonarchAiAutomationTrigger(id, block.type)))
        if (block.params.isNotEmpty()) onSelect(id)
    }

    /** Adds an action, or a condition when [block] is `null`. */
    fun add(parent: String?, then: Boolean, index: Int, block: MonarchAiAutomationBlock?) {
        val id = createId()
        val step = if (block != null) {
            MonarchAiAutomationStep.Action(id, block.type)
        } else {
            val first = MonarchCondition.create("$id-1", catalog.fields.firstOrNull { it.enabled })
            MonarchAiAutomationStep.Condition(id, conditions = listOf(first))
        }
        onChange(AiAutomationTree.insert(value, parent, then, index, step))
        if (block == null || block.params.isNotEmpty()) onSelect(id)
    }

    fun remove(id: String, name: String) {
        val after = AiAutomationTree.remove(value, id)
        val text = words.removed(name)
        onRemoved(after, text)
        announce(text)
        if (selected == id) onSelect(null)
        onChange(after)
    }

    fun move(step: MonarchAiAutomationStep, by: Int) {
        val next = AiAutomationTree.move(value, step.id, by) ?: return
        onChange(next)
        val (position, count, branch) = AiAutomationTree.position(next, step.id) ?: return
        announce(words.moved(name(step), position, count, branch?.let { if (it) words.then else words.otherwise }))
    }
}

/** The first card, or the button that chooses what starts the automation. */
@Composable
internal fun AiFlowTrigger(scope: AiFlowScope) {
    val trigger = scope.value.trigger
    when {
        trigger != null -> AiFlowCard(scope, trigger)
        scope.editable -> {
            var open by remember { mutableStateOf(false) }
            Box {
                MonarchButton(text = scope.words.chooseTrigger, onClick = { open = true })
                MonarchMenu(expanded = open, onDismissRequest = { open = false }) {
                    AiFlowBlocks(scope.catalog.triggers) {
                        open = false
                        scope.pickTrigger(it)
                    }
                }
            }
        }
        else -> Muted(scope.words.noTrigger)
    }
}

/** The steps of the main list or of one branch, with a place to add between them. */
@Composable
internal fun AiFlowList(scope: AiFlowScope, steps: List<MonarchAiAutomationStep>, parent: String?, then: Boolean) {
    val main = parent == null
    steps.forEachIndexed { index, step ->
        val before = steps.getOrNull(index - 1)?.let(scope::name) ?: scope.triggerName().takeIf { main }
        AiFlowSlot(scope, parent, then, index, before)
        AiFlowCard(scope, step)
        if (step is MonarchAiAutomationStep.Condition) AiFlowBranches(scope, step)
    }
    val last = steps.lastOrNull()?.let(scope::name) ?: scope.triggerName().takeIf { main }
    if (scope.editable && (steps.isNotEmpty() || !main || scope.value.trigger != null)) {
        AiFlowSlot(scope, parent, then, steps.size, last, ends = true)
    } else if (steps.isEmpty() && !main) {
        Muted(scope.words.emptyBranch)
    }
}

@Composable
private fun Muted(text: String) {
    Text(
        text = text,
        modifier = Modifier.padding(vertical = MonarchAiFlowTokens.Gap),
        style = MonarchTheme.typography.body,
        color = MonarchTheme.colors.textMuted,
    )
}

/** The line between two steps, with the button that adds one there. */
@Composable
private fun AiFlowSlot(
    scope: AiFlowScope,
    parent: String?,
    then: Boolean,
    index: Int,
    before: String?,
    ends: Boolean = false,
) {
    val line = MonarchTheme.colors.borderStrong
    // One line through the slot, with the button on it. After the last step it stops at the button.
    Box(
        modifier = Modifier
            .fillMaxWidth()
            .heightIn(min = MonarchAiFlowTokens.Connector)
            .drawBehind {
                val bottom = if (ends) size.height / 2 else size.height
                val x = size.width / 2
                drawLine(line, Offset(x, 0f), Offset(x, bottom), MonarchAiFlowTokens.Line.toPx())
            },
        contentAlignment = Alignment.Center,
    ) {
        if (scope.editable) {
            var open by remember { mutableStateOf(false) }
            Box {
                MonarchIconButton(
                    label = before?.let(scope.words::addAfter) ?: scope.words.add,
                    onClick = { open = true },
                    size = MonarchButtonSize.Sm,
                ) {
                    Box(
                        modifier = Modifier
                            .size(MonarchAiFlowTokens.Add)
                            .background(MonarchTheme.colors.bgSurface, CircleShape)
                            .border(MonarchAiFlowTokens.Line, line, CircleShape),
                        contentAlignment = Alignment.Center,
                    ) { MonarchIcon(MonarchGlyphs.Add, contentDescription = null, size = MonarchIconSize.Sm) }
                }
                MonarchMenu(expanded = open, onDismissRequest = { open = false }) {
                    AiFlowBlocks(scope.catalog.actions) {
                        open = false
                        scope.add(parent, then, index, it)
                    }
                    if (scope.catalog.fields.isNotEmpty()) {
                        MonarchDivider(variant = MonarchDividerVariant.Subtle)
                        MonarchMenuItem(
                            text = scope.words.condition,
                            onClick = {
                                open = false
                                scope.add(parent, then, index, null)
                            },
                        )
                    }
                }
            }
        }
    }
}

/** Triggers or actions to choose from, under their headings. */
@Composable
internal fun AiFlowBlocks(blocks: List<MonarchAiAutomationBlock>, onPick: (MonarchAiAutomationBlock) -> Unit) {
    blocks.groupBy { it.group }.forEach { (group, list) ->
        if (group != null) {
            Text(
                text = group,
                modifier = Modifier.padding(horizontal = MonarchAiFlowTokens.Indent).semantics { heading() },
                style = MonarchTheme.typography.caption,
                color = MonarchTheme.colors.textMuted,
            )
        }
        list.forEach { block ->
            MonarchMenuItem(
                text = block.label,
                onClick = { onPick(block) },
                leadingIcon = block.icon?.let { icon -> { MonarchIcon(icon, contentDescription = null) } },
            )
        }
    }
}

@Composable
private fun AiFlowBranches(scope: AiFlowScope, step: MonarchAiAutomationStep.Condition) {
    Column(
        modifier = Modifier.fillMaxWidth().padding(start = MonarchAiFlowTokens.Indent),
        verticalArrangement = Arrangement.spacedBy(MonarchAiFlowTokens.Gap),
    ) {
        listOf(true, false).forEach { then ->
            val name = if (then) scope.words.then else scope.words.otherwise
            Column(Modifier.fillMaxWidth(), horizontalAlignment = Alignment.CenterHorizontally) {
                Text(
                    text = name,
                    modifier = Modifier
                        .align(Alignment.Start)
                        .padding(top = MonarchAiFlowTokens.Gap)
                        .background(MonarchTheme.colors.bgMuted, MonarchTheme.shapes.full)
                        .padding(horizontal = MonarchAiFlowTokens.Gap, vertical = MonarchAiFlowTokens.TextGap)
                        .semantics { heading() },
                    style = MonarchTheme.typography.label,
                    color = MonarchTheme.colors.textMuted,
                )
                AiFlowList(scope, if (then) step.then else step.otherwise, step.id, then)
            }
        }
    }
}
