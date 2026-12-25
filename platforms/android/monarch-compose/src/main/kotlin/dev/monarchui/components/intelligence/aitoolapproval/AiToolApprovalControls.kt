package dev.monarchui.components.intelligence.aitoolapproval

import android.content.res.Configuration
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.ExperimentalLayoutApi
import androidx.compose.foundation.layout.FlowRow
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.text.KeyboardOptions
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.ui.Modifier
import androidx.compose.ui.input.key.Key
import androidx.compose.ui.input.key.KeyEventType
import androidx.compose.ui.input.key.isCtrlPressed
import androidx.compose.ui.input.key.isMetaPressed
import androidx.compose.ui.input.key.key
import androidx.compose.ui.input.key.onPreviewKeyEvent
import androidx.compose.ui.input.key.type
import androidx.compose.ui.platform.LocalConfiguration
import androidx.compose.ui.res.stringResource
import androidx.compose.ui.text.input.KeyboardCapitalization
import dev.monarchui.R
import dev.monarchui.components.actions.button.MonarchButton
import dev.monarchui.components.actions.button.MonarchButtonSize
import dev.monarchui.components.actions.button.MonarchButtonVariant
import dev.monarchui.components.forms.checkboxrow.MonarchCheckboxRow
import dev.monarchui.components.forms.radio.MonarchRadio
import dev.monarchui.components.forms.radiogroup.MonarchRadioGroup
import dev.monarchui.components.forms.textfield.MonarchTextField
import dev.monarchui.components.intelligence.aiconversation.MonarchAiToolApprovalScope
import dev.monarchui.components.intelligence.aiconversation.MonarchAiToolCallPart
import dev.monarchui.internal.monarchString
import dev.monarchui.theme.MonarchTheme

/** The editor, the reason field, Always allow or the scope choice, and the buttons, while the call waits. */
@Composable
internal fun AiToolApprovalControls(
    part: MonarchAiToolCallPart,
    state: AiToolApprovalState,
    config: AiToolApprovalConfig,
    labels: MonarchAiToolApprovalLabels,
) {
    val tokens = MonarchAiToolApprovalTokens
    val original = MonarchAiToolApprovalFormat.editableText(part.input)
    // The scope choice replaces the checkbox.
    val offerAlways = tokens.offersAlwaysAllow(config.onAlwaysAllow != null, config.risk) && config.scopes.isEmpty()
    val scope = state.scope.value.takeIf { config.scopes.isNotEmpty() }
    val approve = {
        when (val edit = MonarchAiToolApprovalFormat.edit(state.editing.value, state.json.value, original)) {
            AiToolApprovalEdit.Invalid -> state.jsonError.value = true
            else -> {
                val always = (state.always.value && offerAlways) || scope == MonarchAiToolApprovalScope.Always
                if (always) config.onAlwaysAllow?.invoke(part.name)
                state.decision.value = AiToolApprovalDecision.Approved
                if (scope != null) config.onApproveScope?.invoke(scope)
                config.onApprove((edit as? AiToolApprovalEdit.Edited)?.input)
            }
        }
    }
    val deny = {
        state.decision.value = AiToolApprovalDecision.Denied
        config.onDeny(MonarchAiToolApprovalFormat.reason(state.reason.value))
    }
    Column(
        modifier = Modifier.approveShortcut(config.shortcut, approve),
        verticalArrangement = Arrangement.spacedBy(tokens.Gap),
    ) {
        AiToolApprovalFields(state, labels)
        if (offerAlways) {
            MonarchCheckboxRow(
                checked = state.always.value,
                onCheckedChange = { state.always.value = it },
                label = monarchString(labels.alwaysAllow, R.string.monarch_aitoolapproval_always_allow),
            )
        }
        if (config.scopes.size > 1) AiToolApprovalScopes(config.scopes, state, labels)
        AiToolApprovalButtons(state, config, labels, original, approve, deny)
        if (config.shortcut) AiToolApprovalShortcutHint(labels)
    }
}

/**
 * Ctrl+Enter (or Meta+Enter) from a hardware keyboard approves while focus is in the controls. Only [enabled] for
 * a low or medium risk: never for a call that can do harm.
 */
private fun Modifier.approveShortcut(enabled: Boolean, approve: () -> Unit): Modifier {
    if (!enabled) return this
    return onPreviewKeyEvent { event ->
        val enter = event.key == Key.Enter || event.key == Key.NumPadEnter
        val chord = event.isCtrlPressed || event.isMetaPressed
        val pressed = enter && chord && event.type == KeyEventType.KeyDown
        if (pressed) approve()
        pressed
    }
}

/** The JSON editor and the reason field, each while it is open. */
@Composable
private fun AiToolApprovalFields(state: AiToolApprovalState, labels: MonarchAiToolApprovalLabels) {
    if (state.editing.value) {
        MonarchTextField(
            value = state.json.value,
            onValueChange = {
                state.json.value = it
                state.jsonError.value = false
            },
            modifier = Modifier.fillMaxWidth(),
            label = monarchString(labels.argumentsJson, R.string.monarch_aitoolapproval_arguments_json),
            errorText = if (state.jsonError.value) {
                monarchString(labels.invalidJson, R.string.monarch_aitoolapproval_invalid_json)
            } else {
                null
            },
            singleLine = false,
            keyboardOptions = KeyboardOptions(
                capitalization = KeyboardCapitalization.None,
                autoCorrectEnabled = false,
            ),
        )
    }
    if (state.reasonOpen.value) {
        MonarchTextField(
            value = state.reason.value,
            onValueChange = { state.reason.value = it },
            modifier = Modifier.fillMaxWidth(),
            label = monarchString(labels.reason, R.string.monarch_aitoolapproval_reason),
            singleLine = false,
            keyboardOptions = KeyboardOptions(capitalization = KeyboardCapitalization.Sentences),
        )
    }
}

/** How long the approval holds: one radio row per scope, named "Allow". */
@Composable
private fun AiToolApprovalScopes(
    scopes: List<MonarchAiToolApprovalScope>,
    state: AiToolApprovalState,
    labels: MonarchAiToolApprovalLabels,
) {
    MonarchRadioGroup(label = monarchString(labels.scope, R.string.monarch_aitoolapproval_scope)) {
        scopes.forEach { choice ->
            MonarchRadio(
                selected = state.scope.value == choice,
                onClick = { state.scope.value = choice },
                label = labels.scopeName?.invoke(choice)
                    ?: stringResource(MonarchAiToolApprovalLifecycle.scopeText(choice)),
                description = labels.scopeDescription?.invoke(choice)?.takeIf { it.isNotEmpty() },
            )
        }
    }
}

/** Edit arguments, Add a reason, Deny and Approve. */
@OptIn(ExperimentalLayoutApi::class)
@Composable
private fun AiToolApprovalButtons(
    state: AiToolApprovalState,
    config: AiToolApprovalConfig,
    labels: MonarchAiToolApprovalLabels,
    original: String,
    approve: () -> Unit,
    deny: () -> Unit,
) {
    val tokens = MonarchAiToolApprovalTokens
    FlowRow(
        horizontalArrangement = Arrangement.spacedBy(tokens.ButtonGap),
        verticalArrangement = Arrangement.spacedBy(tokens.ButtonGap),
    ) {
        if (config.editable) {
            MonarchButton(
                text = if (state.editing.value) {
                    monarchString(labels.discardEdits, R.string.monarch_aitoolapproval_discard_edits)
                } else {
                    monarchString(labels.editArguments, R.string.monarch_aitoolapproval_edit_arguments)
                },
                onClick = {
                    if (state.editing.value) {
                        state.json.value = original
                        state.jsonError.value = false
                    }
                    state.editing.value = !state.editing.value
                },
                variant = MonarchButtonVariant.Ghost,
                size = MonarchButtonSize.Sm,
            )
        }
        if (config.allowReason && !state.reasonOpen.value) {
            MonarchButton(
                text = monarchString(labels.addReason, R.string.monarch_aitoolapproval_add_reason),
                onClick = { state.reasonOpen.value = true },
                variant = MonarchButtonVariant.Ghost,
                size = MonarchButtonSize.Sm,
            )
        }
        MonarchButton(
            text = monarchString(labels.deny, R.string.monarch_aitoolapproval_deny),
            onClick = deny,
            size = MonarchButtonSize.Sm,
        )
        MonarchButton(
            text = monarchString(labels.approve, R.string.monarch_aitoolapproval_approve),
            onClick = approve,
            variant = tokens.approveVariant(config.risk),
            size = MonarchButtonSize.Sm,
        )
    }
}

/** The hint of the approve shortcut, only where there is a keyboard to press it on. */
@Composable
private fun AiToolApprovalShortcutHint(labels: MonarchAiToolApprovalLabels) {
    if (LocalConfiguration.current.keyboard != Configuration.KEYBOARD_QWERTY) return
    val chord = stringResource(R.string.monarch_aitoolapproval_shortcut_keys)
    Text(
        text = labels.shortcutHint?.invoke(chord)
            ?: stringResource(R.string.monarch_aitoolapproval_shortcut_hint, chord),
        style = MonarchTheme.typography.caption,
        color = MonarchTheme.colors.textMuted,
    )
}
