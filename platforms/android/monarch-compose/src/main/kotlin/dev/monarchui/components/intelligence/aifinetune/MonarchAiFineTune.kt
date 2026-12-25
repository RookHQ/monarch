@file:OptIn(ExperimentalMonarchApi::class)

package dev.monarchui.components.intelligence.aifinetune

import androidx.compose.foundation.background
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.FlowRow
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.size
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.rememberUpdatedState
import androidx.compose.runtime.saveable.rememberSaveable
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.platform.LocalConfiguration
import androidx.compose.ui.res.pluralStringResource
import androidx.compose.ui.res.stringResource
import androidx.compose.ui.semantics.contentDescription
import androidx.compose.ui.semantics.heading
import androidx.compose.ui.semantics.isTraversalGroup
import androidx.compose.ui.semantics.semantics
import dev.monarchui.ExperimentalMonarchApi
import dev.monarchui.R
import dev.monarchui.components.actions.button.MonarchButton
import dev.monarchui.components.actions.button.MonarchButtonSize
import dev.monarchui.components.actions.button.MonarchButtonVariant
import dev.monarchui.components.actions.iconbutton.MonarchIconButton
import dev.monarchui.components.datadisplay.card.MonarchCard
import dev.monarchui.components.forms.numberinput.MonarchNumberInput
import dev.monarchui.components.forms.segmentedcontrol.MonarchSegmentedControl
import dev.monarchui.components.forms.select.MonarchSelect
import dev.monarchui.components.forms.select.MonarchSelectOption
import dev.monarchui.components.forms.switch.MonarchSwitch
import dev.monarchui.components.forms.textfield.MonarchTextField
import dev.monarchui.components.layout.divider.MonarchDivider
import dev.monarchui.components.layout.divider.MonarchDividerVariant
import dev.monarchui.foundation.icon.MonarchIcon
import dev.monarchui.foundation.icon.MonarchIconSize
import dev.monarchui.internal.MonarchAnnouncer
import dev.monarchui.internal.MonarchAnnouncerNode
import dev.monarchui.internal.MonarchGlyphs
import dev.monarchui.internal.monarchString
import dev.monarchui.internal.rememberMonarchAnnouncer
import dev.monarchui.theme.MonarchTheme

/**
 * A compact inspector whose properties the person adjusts directly or by
 * asking the assistant: numbers, choices, colours, on and off, and text. What
 * the assistant suggests shows in place with its old value and counts only
 * once accepted, one by one or together. Undo and reset are included.
 *
 * @param sections the properties, grouped.
 * @param values the accepted values by field id.
 * @param onValuesChange called with all values and the ids that changed.
 * @param modifier the modifier of the card.
 * @param title replaces "Adjust".
 * @param resetValues what Reset goes back to; `null` uses the first values.
 * @param proposal what the assistant suggests.
 * @param onDecide called when suggestions are accepted, turned down or replaced.
 * @param onAsk shows the field to ask for a change.
 * @param asking the assistant is working on a request.
 * @param onPreview called with the values including open suggestions, to draw a live preview.
 * @param labels replacements for the built-in strings.
 */
@ExperimentalMonarchApi
@Composable
@Suppress("CyclomaticComplexMethod") // One state machine; its parts are separate composables.
public fun MonarchAiFineTune(
    sections: List<MonarchAiFineTuneSection>,
    values: Map<String, MonarchAiFineTuneValue>,
    onValuesChange: (values: Map<String, MonarchAiFineTuneValue>, changed: List<String>) -> Unit,
    modifier: Modifier = Modifier,
    title: String? = null,
    resetValues: Map<String, MonarchAiFineTuneValue>? = null,
    proposal: MonarchAiFineTuneProposal? = null,
    onDecide: ((MonarchAiFineTuneDecision, List<String>) -> Unit)? = null,
    onAsk: ((String) -> Unit)? = null,
    asking: Boolean = false,
    onPreview: ((Map<String, MonarchAiFineTuneValue>) -> Unit)? = null,
    labels: MonarchAiFineTuneLabels = MonarchAiFineTuneLabels(),
) {
    val state = remember { AiFineTuneState() }
    val first = remember { values }
    val base = resetValues ?: first
    val fields = sections.flatMap { it.fields }
    val inReview = MonarchAiFineTuneTokens.inReview(fields, proposal, values, state.decided(proposal?.id))
    val effective = values + inReview.associate { it.id to proposal!!.values.getValue(it.id) }
    val preview by rememberUpdatedState(onPreview)
    LaunchedEffect(effective) { preview?.invoke(effective) }
    val words = AiFineTuneWords.remember(labels)
    val announcer = rememberMonarchAnnouncer()
    Announce(announcer, proposal, inReview, values, words, labels)
    val dirty = fields.map { it.id }.filter { base[it] != values[it] }

    val set: (MonarchAiFineTuneField, MonarchAiFineTuneValue) -> Unit = set@{ field, value ->
        if (value == effective[field.id]) return@set
        val typed = field is MonarchAiFineTuneField.Number || field is MonarchAiFineTuneField.Text
        state.remember(values, if (typed) field.id else null)
        if (inReview.any { it.id == field.id }) {
            state.decide(proposal?.id, listOf(field.id))
            onDecide?.invoke(MonarchAiFineTuneDecision.Replaced, listOf(field.id))
        }
        if (value != values[field.id]) onValuesChange(values + (field.id to value), listOf(field.id))
    }
    val resolve: (MonarchAiFineTuneDecision, List<MonarchAiFineTuneField>) -> Unit = { decision, which ->
        val ids = which.map { it.id }
        state.remember(values, null)
        state.decide(proposal?.id, ids)
        if (decision == MonarchAiFineTuneDecision.Accepted && proposal != null) {
            onValuesChange(values + ids.associateWith { proposal.values.getValue(it) }, ids)
        }
        onDecide?.invoke(decision, ids)
        announcer.announce(words.decided(decision, ids.size))
    }

    MonarchCard(modifier = modifier.semantics { isTraversalGroup = true }) {
        Column(
            modifier = Modifier.fillMaxWidth(),
            verticalArrangement = Arrangement.spacedBy(MonarchAiFineTuneTokens.SectionGap),
        ) {
            Header(
                title = title,
                labels = labels,
                canUndo = state.canUndo,
                canReset = dirty.isNotEmpty(),
                onUndo = {
                    state.undo()?.let { last ->
                        val changed = fields.map { it.id }.filter { last[it] != values[it] }
                        if (changed.isNotEmpty()) onValuesChange(last, changed)
                        announcer.announce(words.undone)
                    }
                },
                onReset = {
                    state.remember(values, null)
                    onValuesChange(values + dirty.mapNotNull { id -> base[id]?.let { id to it } }, dirty)
                    announcer.announce(words.resetDone)
                },
            )
            sections.forEach { section ->
                Section(section, values, effective, inReview, words, labels, set) { decision, field ->
                    resolve(decision, listOf(field))
                }
            }
            if (inReview.isNotEmpty()) Review(proposal?.note, inReview.size, labels) { resolve(it, inReview) }
            if (onAsk != null) Ask(onAsk, asking, labels)
        }
        MonarchAnnouncerNode(announcer)
    }
}

@Composable
private fun Section(
    section: MonarchAiFineTuneSection,
    values: Map<String, MonarchAiFineTuneValue>,
    effective: Map<String, MonarchAiFineTuneValue>,
    inReview: List<MonarchAiFineTuneField>,
    words: AiFineTuneWords,
    labels: MonarchAiFineTuneLabels,
    onChange: (MonarchAiFineTuneField, MonarchAiFineTuneValue) -> Unit,
    onDecide: (MonarchAiFineTuneDecision, MonarchAiFineTuneField) -> Unit,
) {
    MonarchDivider(variant = MonarchDividerVariant.Subtle)
    if (section.title != null) SectionTitle(section.title)
    section.fields.forEach { field ->
        Control(field, effective[field.id], words) { onChange(field, it) }
        if (inReview.any { it.id == field.id }) {
            Suggestion(field, values[field.id], effective[field.id], words, labels) { onDecide(it, field) }
        }
    }
}

/** The built-in words, read once so that event handlers can use them. */
private class AiFineTuneWords(
    val values: MonarchAiFineTuneTokens.Words,
    val undone: String,
    val resetDone: String,
    val decided: (MonarchAiFineTuneDecision, Int) -> String,
    val change: (String, String, String) -> String,
) {
    companion object {
        @Composable
        fun remember(labels: MonarchAiFineTuneLabels): AiFineTuneWords {
            val resources = androidx.compose.ui.platform.LocalResources.current
            val change = stringResource(R.string.monarch_aifinetune_change)
            return AiFineTuneWords(
                values = MonarchAiFineTuneTokens.Words(
                    on = monarchString(labels.on, R.string.monarch_aifinetune_on),
                    off = monarchString(labels.off, R.string.monarch_aifinetune_off),
                    empty = monarchString(labels.empty, R.string.monarch_aifinetune_empty),
                ),
                undone = monarchString(labels.undone, R.string.monarch_aifinetune_undone),
                resetDone = monarchString(labels.resetDone, R.string.monarch_aifinetune_reset_done),
                decided = { decision, count ->
                    val accepted = decision == MonarchAiFineTuneDecision.Accepted
                    val own = if (accepted) labels.accepted else labels.reverted
                    own?.invoke(count) ?: resources.getQuantityString(
                        if (accepted) {
                            R.plurals.monarch_aifinetune_accepted
                        } else {
                            R.plurals.monarch_aifinetune_reverted
                        },
                        count,
                        count,
                    )
                },
                change = labels.change ?: { label, now, before -> change.format(label, now, before) },
            )
        }
    }
}

/** A new proposal is said once, with what each value was. */
@Composable
private fun Announce(
    announcer: MonarchAnnouncer,
    proposal: MonarchAiFineTuneProposal?,
    inReview: List<MonarchAiFineTuneField>,
    values: Map<String, MonarchAiFineTuneValue>,
    words: AiFineTuneWords,
    labels: MonarchAiFineTuneLabels,
) {
    val locale = LocalConfiguration.current.locales[0]
    val count = inReview.size
    val heading = labels.count?.invoke(count)
        ?: pluralStringResource(R.plurals.monarch_aifinetune_suggested_count, count, count)
    LaunchedEffect(proposal?.id) {
        if (proposal != null && inReview.isNotEmpty()) {
            val changes = inReview.joinToString("; ") { field ->
                words.change(
                    field.label,
                    MonarchAiFineTuneTokens.text(field, proposal.values[field.id], words.values, locale),
                    MonarchAiFineTuneTokens.text(field, values[field.id], words.values, locale),
                )
            }
            announcer.announce("$heading: $changes")
        }
    }
}

@Composable
private fun Header(
    title: String?,
    labels: MonarchAiFineTuneLabels,
    canUndo: Boolean,
    canReset: Boolean,
    onUndo: () -> Unit,
    onReset: () -> Unit,
) {
    Row(verticalAlignment = Alignment.CenterVertically) {
        Text(
            text = title ?: monarchString(labels.title, R.string.monarch_aifinetune_title),
            modifier = Modifier.weight(1f).semantics { heading() },
            style = MonarchTheme.typography.subheading,
            color = MonarchTheme.colors.textDefault,
        )
        MonarchButton(
            text = monarchString(labels.undo, R.string.monarch_aifinetune_undo),
            onClick = onUndo,
            variant = MonarchButtonVariant.Ghost,
            size = MonarchButtonSize.Sm,
            enabled = canUndo,
        )
        MonarchButton(
            text = monarchString(labels.reset, R.string.monarch_aifinetune_reset),
            onClick = onReset,
            variant = MonarchButtonVariant.Ghost,
            size = MonarchButtonSize.Sm,
            enabled = canReset,
        )
    }
}

@Composable
private fun SectionTitle(text: String) {
    Text(
        text = text,
        modifier = Modifier.semantics { heading() },
        style = MonarchTheme.typography.bodyStrong,
        color = MonarchTheme.colors.textDefault,
    )
}

@Composable
private fun Caption(text: String) {
    Text(text = text, style = MonarchTheme.typography.caption, color = MonarchTheme.colors.textMuted)
}

@Composable
private fun Control(
    field: MonarchAiFineTuneField,
    value: MonarchAiFineTuneValue?,
    words: AiFineTuneWords,
    onChange: (MonarchAiFineTuneValue) -> Unit,
) {
    when (field) {
        is MonarchAiFineTuneField.Number -> NumberControl(field, value, onChange)
        is MonarchAiFineTuneField.Choice -> ChoiceControl(field, value, onChange)
        is MonarchAiFineTuneField.Color -> MenuControl(field.label, field.options, value, onChange)
        is MonarchAiFineTuneField.Toggle -> {
            val on = (value as? MonarchAiFineTuneValue.Flag)?.value == true
            Row(verticalAlignment = Alignment.CenterVertically) {
                MonarchSwitch(
                    checked = on,
                    onCheckedChange = { onChange(MonarchAiFineTuneValue.Flag(it)) },
                    modifier = Modifier.weight(1f),
                    label = field.label,
                    description = if (on) words.values.on else words.values.off,
                )
            }
        }
        is MonarchAiFineTuneField.Text -> MonarchTextField(
            value = (value as? MonarchAiFineTuneValue.Text)?.value.orEmpty(),
            onValueChange = { next ->
                onChange(MonarchAiFineTuneValue.Text(field.maxLength?.let { next.take(it) } ?: next))
            },
            modifier = Modifier.fillMaxWidth(),
            label = field.label,
            placeholder = field.placeholder,
        )
    }
}

@Composable
private fun NumberControl(
    field: MonarchAiFineTuneField.Number,
    value: MonarchAiFineTuneValue?,
    onChange: (MonarchAiFineTuneValue) -> Unit,
) {
    val locale = LocalConfiguration.current.locales[0]
    MonarchNumberInput(
        value = (value as? MonarchAiFineTuneValue.Number)?.value,
        onValueChange = { next -> if (next != null) onChange(MonarchAiFineTuneValue.Number(next)) },
        modifier = Modifier.fillMaxWidth(),
        label = field.label,
        minimum = field.minimum,
        maximum = field.maximum,
        step = field.step,
        format = { MonarchAiFineTuneTokens.number(it, field.unit, locale) },
        parse = { text -> text.filter { it.isDigit() || it == '.' || it == '-' }.toDoubleOrNull() },
    )
}

@Composable
private fun ChoiceControl(
    field: MonarchAiFineTuneField.Choice,
    value: MonarchAiFineTuneValue?,
    onChange: (MonarchAiFineTuneValue) -> Unit,
) {
    if (field.options.size > MonarchAiFineTuneTokens.SEGMENTS) {
        MenuControl(field.label, field.options, value, onChange)
        return
    }
    Column(
        modifier = Modifier.semantics { contentDescription = field.label },
        verticalArrangement = Arrangement.spacedBy(MonarchAiFineTuneTokens.TextGap),
    ) {
        Caption(field.label)
        MonarchSegmentedControl(
            options = field.options.map { it.label },
            selectedIndex = field.options.indexOfFirst { it.value == (value as? MonarchAiFineTuneValue.Text)?.value },
            onSelect = { onChange(MonarchAiFineTuneValue.Text(field.options[it].value)) },
            modifier = Modifier.fillMaxWidth(),
            fillWidth = true,
        )
    }
}

/** A menu, with the chosen colour drawn beside it for a colour property. */
@Composable
private fun MenuControl(
    label: String,
    options: List<MonarchAiFineTuneOption>,
    value: MonarchAiFineTuneValue?,
    onChange: (MonarchAiFineTuneValue) -> Unit,
) {
    val chosen = (value as? MonarchAiFineTuneValue.Text)?.value
    Row(
        horizontalArrangement = Arrangement.spacedBy(MonarchAiFineTuneTokens.ActionGap),
        verticalAlignment = Alignment.Bottom,
    ) {
        MonarchSelect(
            options = options.map { MonarchSelectOption(it.value, it.label) },
            selected = chosen,
            onSelect = { onChange(MonarchAiFineTuneValue.Text(it)) },
            modifier = Modifier.weight(1f),
            label = label,
        )
        options.firstOrNull { it.value == chosen }?.swatch?.let { swatch ->
            Box(
                modifier = Modifier.size(MonarchAiFineTuneTokens.Swatch * 2),
                contentAlignment = Alignment.Center,
            ) {
                Box(Modifier.size(MonarchAiFineTuneTokens.Swatch).background(swatch, MonarchTheme.shapes.full))
            }
        }
    }
}

@Composable
private fun Suggestion(
    field: MonarchAiFineTuneField,
    before: MonarchAiFineTuneValue?,
    now: MonarchAiFineTuneValue?,
    words: AiFineTuneWords,
    labels: MonarchAiFineTuneLabels,
    onDecide: (MonarchAiFineTuneDecision) -> Unit,
) {
    val locale = LocalConfiguration.current.locales[0]
    val old = MonarchAiFineTuneTokens.text(field, before, words.values, locale)
    val new = MonarchAiFineTuneTokens.text(field, now, words.values, locale)
    Row(
        horizontalArrangement = Arrangement.spacedBy(MonarchAiFineTuneTokens.ActionGap),
        verticalAlignment = Alignment.CenterVertically,
    ) {
        MonarchIcon(
            MonarchGlyphs.SmartToy,
            contentDescription = null,
            size = MonarchIconSize.Sm,
            tint = MonarchTheme.colors.textMuted,
        )
        Box(Modifier.weight(1f)) {
            Caption(labels.was?.invoke(old) ?: stringResource(R.string.monarch_aifinetune_was, old))
        }
        MonarchIconButton(
            label = labels.revert?.invoke(field.label, old)
                ?: stringResource(R.string.monarch_aifinetune_revert, field.label, old),
            onClick = { onDecide(MonarchAiFineTuneDecision.Reverted) },
            size = MonarchButtonSize.Sm,
        ) { MonarchIcon(MonarchGlyphs.Close, contentDescription = null, size = MonarchIconSize.Sm) }
        MonarchIconButton(
            label = labels.accept?.invoke(field.label, new)
                ?: stringResource(R.string.monarch_aifinetune_accept, field.label, new),
            onClick = { onDecide(MonarchAiFineTuneDecision.Accepted) },
            size = MonarchButtonSize.Sm,
        ) { MonarchIcon(MonarchGlyphs.Check, contentDescription = null, size = MonarchIconSize.Sm) }
    }
}

@Composable
private fun Review(
    note: String?,
    count: Int,
    labels: MonarchAiFineTuneLabels,
    onDecide: (MonarchAiFineTuneDecision) -> Unit,
) {
    MonarchDivider(variant = MonarchDividerVariant.Subtle)
    if (note != null) {
        Text(text = note, style = MonarchTheme.typography.body, color = MonarchTheme.colors.textDefault)
    }
    FlowRow(
        modifier = Modifier.fillMaxWidth(),
        horizontalArrangement = Arrangement.spacedBy(MonarchAiFineTuneTokens.ActionGap, Alignment.End),
        itemVerticalAlignment = Alignment.CenterVertically,
    ) {
        Box(Modifier.weight(1f)) {
            Caption(
                labels.count?.invoke(count)
                    ?: pluralStringResource(R.plurals.monarch_aifinetune_count, count, count),
            )
        }
        MonarchButton(
            text = monarchString(labels.revertAll, R.string.monarch_aifinetune_revert_all),
            onClick = { onDecide(MonarchAiFineTuneDecision.Reverted) },
            variant = MonarchButtonVariant.Ghost,
            size = MonarchButtonSize.Sm,
        )
        MonarchButton(
            text = monarchString(labels.acceptAll, R.string.monarch_aifinetune_accept_all),
            onClick = { onDecide(MonarchAiFineTuneDecision.Accepted) },
            variant = MonarchButtonVariant.Primary,
            size = MonarchButtonSize.Sm,
        )
    }
}

@Composable
private fun Ask(onAsk: (String) -> Unit, asking: Boolean, labels: MonarchAiFineTuneLabels) {
    var request by rememberSaveable { mutableStateOf("") }
    val name = monarchString(labels.ask, R.string.monarch_aifinetune_ask)
    val working = monarchString(labels.working, R.string.monarch_aifinetune_working)
    MonarchDivider(variant = MonarchDividerVariant.Subtle)
    Row(
        horizontalArrangement = Arrangement.spacedBy(MonarchAiFineTuneTokens.ActionGap),
        verticalAlignment = Alignment.CenterVertically,
    ) {
        MonarchTextField(
            value = request,
            onValueChange = { request = it },
            modifier = Modifier.weight(1f).semantics { contentDescription = name },
            placeholder = name,
        )
        MonarchButton(
            text = if (asking) working else monarchString(labels.send, R.string.monarch_aifinetune_send),
            onClick = {
                val text = request.trim()
                if (text.isNotEmpty()) {
                    request = ""
                    onAsk(text)
                }
            },
            size = MonarchButtonSize.Sm,
            loading = asking,
            loadingLabel = working,
        )
    }
}
