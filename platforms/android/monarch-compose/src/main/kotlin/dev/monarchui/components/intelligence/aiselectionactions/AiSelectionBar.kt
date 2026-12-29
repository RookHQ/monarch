@file:OptIn(ExperimentalMonarchApi::class)

package dev.monarchui.components.intelligence.aiselectionactions

import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.FlowRow
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.text.KeyboardActions
import androidx.compose.foundation.text.KeyboardOptions
import androidx.compose.material3.CircularProgressIndicator
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.saveable.rememberSaveable
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.res.stringResource
import androidx.compose.ui.semantics.contentDescription
import androidx.compose.ui.semantics.heading
import androidx.compose.ui.semantics.semantics
import androidx.compose.ui.text.input.ImeAction
import dev.monarchui.ExperimentalMonarchApi
import dev.monarchui.R
import dev.monarchui.components.actions.button.MonarchButton
import dev.monarchui.components.actions.button.MonarchButtonSize
import dev.monarchui.components.actions.button.MonarchButtonVariant
import dev.monarchui.components.actions.copybutton.MonarchCopyButton
import dev.monarchui.components.actions.iconbutton.MonarchIconButton
import dev.monarchui.components.forms.textfield.MonarchTextField
import dev.monarchui.components.overlays.menu.MonarchMenu
import dev.monarchui.components.overlays.menu.MonarchMenuItem
import dev.monarchui.foundation.icon.MonarchIcon
import dev.monarchui.foundation.icon.MonarchIconSize
import dev.monarchui.internal.MonarchGlyphs
import dev.monarchui.internal.monarchString
import dev.monarchui.theme.MonarchTheme

/** Describe a change, or pick a quick action. */
@Composable
internal fun AiSelectionAsk(
    actions: List<MonarchAiSelectionAction>,
    visibleActions: Int,
    labels: MonarchAiSelectionActionsLabels,
    onTyped: (String) -> Unit,
    onAction: (MonarchAiSelectionAction) -> Unit,
) {
    var typed by rememberSaveable { mutableStateOf("") }
    val describe = monarchString(labels.describe, R.string.monarch_aiselectionactions_describe)
    val send = {
        val text = typed.trim()
        if (text.isNotEmpty()) {
            typed = ""
            onTyped(text)
        }
    }
    MonarchTextField(
        value = typed,
        onValueChange = { typed = it },
        modifier = Modifier.fillMaxWidth().semantics { contentDescription = describe },
        placeholder = describe,
        keyboardOptions = KeyboardOptions(imeAction = ImeAction.Send),
        keyboardActions = KeyboardActions(onSend = { send() }),
        trailingIcon = {
            MonarchIconButton(
                label = monarchString(labels.send, R.string.monarch_aiselectionactions_send),
                onClick = send,
                size = MonarchButtonSize.Sm,
                enabled = typed.isNotBlank(),
            ) { MonarchIcon(MonarchGlyphs.ArrowUpward, contentDescription = null, size = MonarchIconSize.Sm) }
        },
    )
    FlowRow(
        horizontalArrangement = Arrangement.spacedBy(MonarchAiSelectionActionsTokens.ActionGap),
        itemVerticalAlignment = Alignment.CenterVertically,
    ) {
        actions.take(visibleActions).forEach { action ->
            MonarchButton(text = action.label, onClick = { onAction(action) }, size = MonarchButtonSize.Sm)
        }
        val others = actions.drop(visibleActions)
        if (others.isNotEmpty()) More(others, labels, onAction)
    }
}

@Composable
private fun More(
    others: List<MonarchAiSelectionAction>,
    labels: MonarchAiSelectionActionsLabels,
    onAction: (MonarchAiSelectionAction) -> Unit,
) {
    var open by remember { mutableStateOf(false) }
    Box {
        MonarchIconButton(
            label = monarchString(labels.more, R.string.monarch_aiselectionactions_more),
            onClick = { open = true },
            size = MonarchButtonSize.Sm,
        ) { MonarchIcon(MonarchGlyphs.MoreHoriz, contentDescription = null, size = MonarchIconSize.Sm) }
        MonarchMenu(expanded = open, onDismissRequest = { open = false }) {
            var group: String? = null
            others.forEach { action ->
                if (action.group != null && action.group != group) {
                    Text(
                        text = action.group,
                        modifier = Modifier.semantics { heading() }.then(MonarchAiSelectionMenuPadding),
                        style = MonarchTheme.typography.caption,
                        color = MonarchTheme.colors.textMuted,
                    )
                }
                group = action.group
                MonarchMenuItem(
                    text = action.label,
                    onClick = {
                        open = false
                        onAction(action)
                    },
                )
            }
        }
    }
}

/** What the assistant is doing or came back with. */
@Composable
internal fun AiSelectionOutcome(
    phase: AiSelectionPhase,
    labels: MonarchAiSelectionActionsLabels,
    canUndo: Boolean,
    onStop: () -> Unit,
    onRetry: (AiSelectionPhase.Working) -> Unit,
    onAccept: (AiSelectionPhase.Proposal) -> Unit,
    onReject: (AiSelectionPhase.Proposal) -> Unit,
    onUndo: (AiSelectionPhase.Accepted) -> Unit,
    onClose: () -> Unit,
) {
    when (phase) {
        AiSelectionPhase.Idle -> Unit
        is AiSelectionPhase.Working -> Row(verticalAlignment = Alignment.CenterVertically) {
            CircularProgressIndicator(
                modifier = Modifier.size(MonarchAiSelectionActionsTokens.Spinner),
                color = MonarchTheme.colors.textMuted,
                strokeWidth = MonarchAiSelectionActionsTokens.ActionGap / 4,
            )
            Text(
                text = labels.working?.invoke(phase.label)
                    ?: stringResource(R.string.monarch_aiselectionactions_working, phase.label),
                modifier = Modifier.weight(1f).then(MonarchAiSelectionMenuPadding),
                style = MonarchTheme.typography.body,
                color = MonarchTheme.colors.textDefault,
            )
            Ghost(monarchString(labels.stop, R.string.monarch_aiselectionactions_stop), onStop)
        }
        is AiSelectionPhase.Failed -> {
            Said(MonarchGlyphs.Cancel, phase.text, MonarchTheme.colors.dangerStrong)
            Ends {
                phase.ask?.let { ask ->
                    MonarchButton(
                        text = monarchString(labels.retry, R.string.monarch_aiselectionactions_retry),
                        onClick = { onRetry(ask) },
                        size = MonarchButtonSize.Sm,
                    )
                }
                Ghost(monarchString(labels.dismiss, R.string.monarch_aiselectionactions_dismiss), onClose)
            }
        }
        is AiSelectionPhase.Answer -> {
            Body(phase.ask.label, phase.text)
            Ends {
                MonarchCopyButton(
                    value = phase.text,
                    label = monarchString(labels.copy, R.string.monarch_aiselectionactions_copy),
                )
                MonarchButton(
                    text = monarchString(labels.done, R.string.monarch_aiselectionactions_done),
                    onClick = onClose,
                    size = MonarchButtonSize.Sm,
                )
            }
        }
        is AiSelectionPhase.Proposal -> {
            Body(monarchString(labels.proposal, R.string.monarch_aiselectionactions_proposal), phase.change.after)
            Ends {
                Ghost(monarchString(labels.retry, R.string.monarch_aiselectionactions_retry)) { onRetry(phase.ask) }
                Ghost(monarchString(labels.reject, R.string.monarch_aiselectionactions_reject)) { onReject(phase) }
                MonarchButton(
                    text = monarchString(labels.accept, R.string.monarch_aiselectionactions_accept),
                    onClick = { onAccept(phase) },
                    variant = MonarchButtonVariant.Primary,
                    size = MonarchButtonSize.Sm,
                )
            }
        }
        is AiSelectionPhase.Accepted -> Row(verticalAlignment = Alignment.CenterVertically) {
            Box(Modifier.weight(1f)) {
                Said(
                    MonarchGlyphs.CheckCircle,
                    monarchString(labels.accepted, R.string.monarch_aiselectionactions_accepted),
                    MonarchTheme.colors.successStrong,
                )
            }
            if (canUndo) Ghost(monarchString(labels.undo, R.string.monarch_aiselectionactions_undo)) { onUndo(phase) }
            MonarchIconButton(
                label = monarchString(labels.dismiss, R.string.monarch_aiselectionactions_dismiss),
                onClick = onClose,
                size = MonarchButtonSize.Sm,
            ) { MonarchIcon(MonarchGlyphs.Close, contentDescription = null, size = MonarchIconSize.Sm) }
        }
    }
}

@Composable
private fun Ghost(text: String, onClick: () -> Unit) {
    MonarchButton(text = text, onClick = onClick, variant = MonarchButtonVariant.Ghost, size = MonarchButtonSize.Sm)
}

@Composable
private fun Ends(content: @Composable () -> Unit) {
    FlowRow(
        modifier = Modifier.fillMaxWidth(),
        horizontalArrangement = Arrangement.spacedBy(MonarchAiSelectionActionsTokens.ActionGap, Alignment.End),
        itemVerticalAlignment = Alignment.CenterVertically,
    ) { content() }
}

@Composable
private fun Body(title: String, text: String) {
    Column(Modifier.fillMaxWidth().semantics(mergeDescendants = true) {}) {
        Text(text = title, style = MonarchTheme.typography.caption, color = MonarchTheme.colors.textMuted)
        Text(text = text, style = MonarchTheme.typography.body, color = MonarchTheme.colors.textDefault)
    }
}

@Composable
private fun Said(
    glyph: androidx.compose.ui.graphics.vector.ImageVector,
    text: String,
    tint: androidx.compose.ui.graphics.Color,
) {
    Row(
        horizontalArrangement = Arrangement.spacedBy(MonarchAiSelectionActionsTokens.ActionGap),
        verticalAlignment = Alignment.CenterVertically,
    ) {
        MonarchIcon(glyph, contentDescription = null, size = MonarchIconSize.Sm, tint = tint)
        Text(text = text, style = MonarchTheme.typography.body, color = MonarchTheme.colors.textDefault)
    }
}
