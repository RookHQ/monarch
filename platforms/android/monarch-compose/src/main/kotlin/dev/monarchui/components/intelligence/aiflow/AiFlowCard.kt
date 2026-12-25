@file:OptIn(ExperimentalMonarchApi::class)
@file:Suppress("LongParameterList") // One private builder of a card.

package dev.monarchui.components.intelligence.aiflow

import androidx.compose.foundation.background
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.defaultMinSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.size
import androidx.compose.material3.CircularProgressIndicator
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.vector.ImageVector
import androidx.compose.ui.semantics.Role
import androidx.compose.ui.semantics.contentDescription
import androidx.compose.ui.semantics.semantics
import androidx.compose.ui.semantics.stateDescription
import dev.monarchui.ExperimentalMonarchApi
import dev.monarchui.components.actions.button.MonarchButtonSize
import dev.monarchui.components.actions.iconbutton.MonarchIconButton
import dev.monarchui.components.datadisplay.card.MonarchCard
import dev.monarchui.components.forms.select.MonarchSelect
import dev.monarchui.components.forms.select.MonarchSelectOption
import dev.monarchui.components.layout.divider.MonarchDivider
import dev.monarchui.components.layout.divider.MonarchDividerVariant
import dev.monarchui.components.overlays.menu.MonarchMenu
import dev.monarchui.components.overlays.menu.MonarchMenuItem
import dev.monarchui.components.workflow.conditioneditor.MonarchConditionEditor
import dev.monarchui.foundation.icon.MonarchIcon
import dev.monarchui.foundation.icon.MonarchIconSize
import dev.monarchui.internal.MonarchGlyphs
import dev.monarchui.theme.MonarchTheme

/** What one card shows, for the trigger and for a step alike. */
private class AiFlowFace(
    val id: String,
    val kind: String?,
    val title: List<String>,
    val line: String?,
    val missing: String?,
    val icon: ImageVector,
    val name: String,
)

private fun AiFlowScope.face(trigger: MonarchAiAutomationTrigger): AiFlowFace {
    val block = AiAutomationTree.trigger(catalog, trigger.type)
    val name = block?.label ?: words.unknown
    return face(trigger.id, words.trigger, name, block, trigger.params, MonarchGlyphs.PlayArrow)
}

private fun AiFlowScope.face(step: MonarchAiAutomationStep): AiFlowFace = when (step) {
    is MonarchAiAutomationStep.Action -> {
        val block = AiAutomationTree.action(catalog, step.type)
        face(step.id, words.action, name(step), block, step.params, MonarchGlyphs.ArrowForward)
    }
    is MonarchAiAutomationStep.Condition -> {
        val vocabulary = words.automation()
        val tests = step.conditions.map { AiAutomationTree.condition(it, catalog.fields, vocabulary) }
        val joiner = if (step.match.name == "All") vocabulary.and else vocabulary.or
        val title = tests.mapIndexed { index, test ->
            val word = if (index == 0) words.ifWord else joiner
            listOf(word, test.field, test.operator, test.value).filter { it.isNotEmpty() }.joinToString(" ")
        }.ifEmpty { listOf(words.ifWord) }
        val open = tests.filter { it.value == vocabulary.anything }.joinToString(", ") { it.field }
        val missing = when {
            problems.none { it.stepId == step.id } || run != null -> null
            step.conditions.isEmpty() -> words.noConditions
            else -> words.missing(open.ifEmpty { words.condition })
        }
        AiFlowFace(step.id, null, title, null, missing, MonarchGlyphs.FilterList, words.condition)
    }
}

private fun AiFlowScope.face(
    id: String,
    kind: String,
    name: String,
    block: MonarchAiAutomationBlock?,
    params: Map<String, String>,
    fallback: ImageVector,
): AiFlowFace {
    val absent = AiAutomationTree.missing(block, params).joinToString(", ") { it.label }
    val set = block?.params.orEmpty()
        .map { AiAutomationTree.valueText(it, params[it.id]) }
        .filter { it.isNotEmpty() }
    val status = run?.get(id)
    val line = when {
        status?.state == MonarchAiAutomationStepRun.State.Failed && status.detail != null -> status.detail
        set.isNotEmpty() -> set.joinToString(" · ")
        absent.isEmpty() -> block?.description
        else -> null
    }
    val missing = when {
        run != null || problems.none { it.stepId == id } -> null
        absent.isNotEmpty() -> words.missing(absent)
        else -> words.unknown
    }
    return AiFlowFace(id, kind, listOf(name), line, missing, block?.icon ?: fallback, name)
}

@Composable
internal fun AiFlowCard(scope: AiFlowScope, trigger: MonarchAiAutomationTrigger) {
    Card(scope, scope.face(trigger), step = null) { TriggerFields(scope, trigger) }
}

@Composable
internal fun AiFlowCard(scope: AiFlowScope, step: MonarchAiAutomationStep) {
    Card(scope, scope.face(step), step) { StepFields(scope, step) }
}

@Composable
private fun Card(
    scope: AiFlowScope,
    face: AiFlowFace,
    step: MonarchAiAutomationStep?,
    fields: @Composable () -> Unit,
) {
    val open = scope.selected == face.id
    val status = scope.run?.get(face.id)
    MonarchCard(modifier = Modifier.fillMaxWidth()) {
        Column(verticalArrangement = Arrangement.spacedBy(MonarchAiFlowTokens.Gap)) {
            Row(
                horizontalArrangement = Arrangement.spacedBy(MonarchAiFlowTokens.Gap),
                verticalAlignment = Alignment.CenterVertically,
            ) {
                Box(
                    modifier = Modifier
                        .size(MonarchAiFlowTokens.Tile)
                        .background(MonarchTheme.colors.bgMuted, MonarchTheme.shapes.md),
                    contentAlignment = Alignment.Center,
                ) { MonarchIcon(face.icon, contentDescription = null, size = MonarchIconSize.Sm) }
                Head(face, status, scope, Modifier.weight(1f)) { scope.onSelect(if (open) null else face.id) }
                if (scope.editable) StepMenu(scope, face, step)
            }
            if (status != null) Status(scope.words, status.state)
            if (open && hasBody(scope, step, face.id, status)) {
                MonarchDivider(variant = MonarchDividerVariant.Subtle)
                Outcome(status)
                if (scope.editable) fields() else Facts(scope, step, face.id)
                scope.detail?.invoke(face.id)
            }
        }
    }
}

/** Whether an open card has anything under its head. */
private fun hasBody(
    scope: AiFlowScope,
    step: MonarchAiAutomationStep?,
    id: String,
    status: MonarchAiAutomationStepRun?,
): Boolean {
    val block = when (step) {
        is MonarchAiAutomationStep.Condition -> return true
        is MonarchAiAutomationStep.Action -> AiAutomationTree.action(scope.catalog, step.type)
        null -> scope.value.trigger?.takeIf { it.id == id }?.let { AiAutomationTree.trigger(scope.catalog, it.type) }
    }
    val choosesTrigger = step == null && scope.editable
    val described = !scope.editable && block?.description != null
    val outcome = status?.duration != null || status?.detail != null
    return choosesTrigger || described || outcome || scope.detail != null || !block?.params.isNullOrEmpty()
}

@Composable
private fun Head(
    face: AiFlowFace,
    status: MonarchAiAutomationStepRun?,
    scope: AiFlowScope,
    modifier: Modifier,
    onClick: () -> Unit,
) {
    val state = status?.let { scope.words.state(it.state) }
    // The kind is read, not drawn, as on the web.
    val spoken = (listOfNotNull(face.kind) + face.title + listOfNotNull(face.line, face.missing)).joinToString(", ")
    Column(
        verticalArrangement = Arrangement.spacedBy(MonarchAiFlowTokens.TextGap),
        modifier = modifier
            .defaultMinSize(minHeight = MonarchAiFlowTokens.Target)
            .clickable(role = Role.Button, onClick = onClick)
            .semantics(mergeDescendants = true) {
                contentDescription = spoken
                if (state != null) stateDescription = state
            },
    ) {
        face.title.forEach {
            Text(text = it, style = MonarchTheme.typography.bodyStrong, color = MonarchTheme.colors.textDefault)
        }
        face.line?.let {
            Text(text = it, style = MonarchTheme.typography.caption, color = MonarchTheme.colors.textMuted)
        }
        face.missing?.let { Said(MonarchGlyphs.Warning, it, MonarchTheme.colors.warningStrong) }
    }
}

@Composable
private fun Said(glyph: ImageVector, text: String, tint: androidx.compose.ui.graphics.Color) {
    Row(
        horizontalArrangement = Arrangement.spacedBy(MonarchAiFlowTokens.TextGap),
        verticalAlignment = Alignment.CenterVertically,
    ) {
        MonarchIcon(glyph, contentDescription = null, size = MonarchIconSize.Sm, tint = tint)
        Text(text = text, style = MonarchTheme.typography.caption, color = MonarchTheme.colors.textMuted)
    }
}

/** How a step went, as an icon and a word. */
@Composable
private fun Status(words: AiFlowWords, state: MonarchAiAutomationStepRun.State) {
    val colors = MonarchTheme.colors
    val text = words.state(state)
    when (state) {
        MonarchAiAutomationStepRun.State.Waiting -> Said(MonarchGlyphs.Schedule, text, colors.textMuted)
        MonarchAiAutomationStepRun.State.Done -> Said(MonarchGlyphs.CheckCircle, text, colors.successStrong)
        MonarchAiAutomationStepRun.State.Failed -> Said(MonarchGlyphs.Cancel, text, colors.dangerStrong)
        MonarchAiAutomationStepRun.State.Skipped -> Said(MonarchGlyphs.Remove, text, colors.textMuted)
        MonarchAiAutomationStepRun.State.Running -> Row(
            horizontalArrangement = Arrangement.spacedBy(MonarchAiFlowTokens.TextGap),
            verticalAlignment = Alignment.CenterVertically,
        ) {
            CircularProgressIndicator(
                modifier = Modifier.size(MonarchAiFlowTokens.Spinner),
                color = colors.textMuted,
                strokeWidth = MonarchAiFlowTokens.Line * 2,
            )
            Text(text = text, style = MonarchTheme.typography.caption, color = colors.textMuted)
        }
    }
}

@Composable
private fun Outcome(status: MonarchAiAutomationStepRun?) {
    val failed = status?.state == MonarchAiAutomationStepRun.State.Failed
    val text = listOfNotNull(status?.detail.takeUnless { failed }, status?.duration).joinToString(" · ")
    if (text.isNotEmpty()) {
        Text(text = text, style = MonarchTheme.typography.caption, color = MonarchTheme.colors.textMuted)
    }
}

/** What is set, for a flow that cannot be edited. */
@Composable
private fun Facts(scope: AiFlowScope, step: MonarchAiAutomationStep?, id: String) {
    val (block, params) = when (step) {
        null -> scope.value.trigger?.let { AiAutomationTree.trigger(scope.catalog, it.type) to it.params }
        is MonarchAiAutomationStep.Action -> AiAutomationTree.action(scope.catalog, step.type) to step.params
        is MonarchAiAutomationStep.Condition -> null
    } ?: return
    val set = block?.params.orEmpty().mapNotNull { param ->
        AiAutomationTree.valueText(param, params[param.id]).takeIf { it.isNotEmpty() }?.let { param.label to it }
    }
    Column(Modifier.semantics(mergeDescendants = true) { }) {
        set.forEach { (label, value) ->
            Text(text = label, style = MonarchTheme.typography.caption, color = MonarchTheme.colors.textMuted)
            Text(text = value, style = MonarchTheme.typography.body, color = MonarchTheme.colors.textDefault)
        }
        if (set.isEmpty() && block?.description != null && id.isNotEmpty()) {
            Text(
                text = block.description,
                style = MonarchTheme.typography.body,
                color = MonarchTheme.colors.textDefault,
            )
        }
    }
}

@Composable
private fun TriggerFields(scope: AiFlowScope, trigger: MonarchAiAutomationTrigger) {
    MonarchSelect(
        options = scope.catalog.triggers.map { MonarchSelectOption(it.type, it.label) },
        selected = trigger.type,
        onSelect = { type -> scope.catalog.triggers.firstOrNull { it.type == type }?.let(scope::pickTrigger) },
        modifier = Modifier.fillMaxWidth(),
        label = scope.words.triggerField,
    )
    AiAutomationTree.trigger(scope.catalog, trigger.type)?.params.orEmpty().forEach { param ->
        AiFlowParamField(param, trigger.params[param.id], scope.words.choose) { next ->
            scope.onChange(scope.value.copy(trigger = trigger.copy(params = trigger.params.with(param.id, next))))
        }
    }
}

private fun Map<String, String>.with(id: String, value: String?): Map<String, String> =
    if (value == null) this - id else this + (id to value)

@Composable
private fun StepFields(scope: AiFlowScope, step: MonarchAiAutomationStep) {
    when (step) {
        is MonarchAiAutomationStep.Action ->
            AiAutomationTree.action(scope.catalog, step.type)?.params.orEmpty().forEach { param ->
                AiFlowParamField(param, step.params[param.id], scope.words.choose) { next ->
                    val changed = step.copy(params = step.params.with(param.id, next))
                    scope.onChange(AiAutomationTree.replace(scope.value, changed))
                }
            }
        is MonarchAiAutomationStep.Condition -> MonarchConditionEditor(
            value = step.conditions,
            onValueChange = { scope.onChange(AiAutomationTree.replace(scope.value, step.copy(conditions = it))) },
            fields = scope.catalog.fields,
            match = step.match,
            onMatchChange = { scope.onChange(AiAutomationTree.replace(scope.value, step.copy(match = it))) },
        )
    }
}

@Composable
private fun StepMenu(scope: AiFlowScope, face: AiFlowFace, step: MonarchAiAutomationStep?) {
    var open by remember { mutableStateOf(false) }
    Box {
        MonarchIconButton(
            label = scope.words.options(face.name),
            onClick = { open = true },
            size = MonarchButtonSize.Sm,
        ) { MonarchIcon(MonarchGlyphs.MoreHoriz, contentDescription = null, size = MonarchIconSize.Sm) }
        MonarchMenu(expanded = open, onDismissRequest = { open = false }) {
            if (step != null) {
                listOf(scope.words.moveUp to -1, scope.words.moveDown to 1).forEach { (text, by) ->
                    MonarchMenuItem(
                        text = text,
                        enabled = AiAutomationTree.move(scope.value, step.id, by) != null,
                        onClick = {
                            open = false
                            scope.move(step, by)
                        },
                    )
                }
            }
            MonarchMenuItem(
                text = scope.words.remove,
                onClick = {
                    open = false
                    scope.remove(face.id, face.name)
                },
            )
        }
    }
}
