@file:OptIn(ExperimentalMonarchApi::class)

package dev.monarchui.components.intelligence.aicredentialsetup

import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.FlowRow
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.text.KeyboardOptions
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.rememberCoroutineScope
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.focus.FocusRequester
import androidx.compose.ui.focus.focusRequester
import androidx.compose.ui.focus.onFocusChanged
import androidx.compose.ui.platform.LocalClipboard
import androidx.compose.ui.platform.LocalUriHandler
import androidx.compose.ui.res.stringResource
import androidx.compose.ui.semantics.LiveRegionMode
import androidx.compose.ui.semantics.contentDescription
import androidx.compose.ui.semantics.heading
import androidx.compose.ui.semantics.isTraversalGroup
import androidx.compose.ui.semantics.liveRegion
import androidx.compose.ui.semantics.semantics
import androidx.compose.ui.text.input.KeyboardType
import androidx.compose.ui.text.input.PasswordVisualTransformation
import androidx.compose.ui.text.input.VisualTransformation
import dev.monarchui.ExperimentalMonarchApi
import dev.monarchui.R
import dev.monarchui.components.actions.button.MonarchButton
import dev.monarchui.components.actions.button.MonarchButtonSize
import dev.monarchui.components.actions.button.MonarchButtonVariant
import dev.monarchui.components.actions.iconbutton.MonarchIconButton
import dev.monarchui.components.datadisplay.card.MonarchCard
import dev.monarchui.components.forms.textfield.MonarchTextField
import dev.monarchui.components.intelligence.aicredentialsetup.MonarchAiCredentialSetupTokens.Note
import dev.monarchui.components.intelligence.aisourcelist.MonarchAiSourceListTokens
import dev.monarchui.components.layout.divider.MonarchDivider
import dev.monarchui.components.layout.divider.MonarchDividerVariant
import dev.monarchui.components.overlays.dialog.MonarchDialog
import dev.monarchui.foundation.icon.MonarchIcon
import dev.monarchui.foundation.icon.MonarchIconSize
import dev.monarchui.internal.MonarchGlyphs
import dev.monarchui.internal.monarchString
import dev.monarchui.theme.MonarchTheme
import kotlinx.coroutines.launch

/**
 * Connects a service with the keys it needs. Keys pasted anywhere, one or all
 * at once, are recognised by their format and put in the right field, which
 * says so. Keys are masked with a show button and live only in memory while
 * the card is on screen: they are never saved state, announced or logged, and
 * are dropped once the service is connected.
 *
 * @param service the name of the service.
 * @param fields the keys it needs.
 * @param onConnect called with the trimmed values by field id, after the format check.
 * @param modifier the modifier of the card.
 * @param state idle, verifying, failed or connected.
 * @param icon the service's mark, decorative.
 * @param url the service's site, linked as "Open name".
 * @param onDisconnect shows Disconnect when connected, after a confirmation.
 * @param onCancel shows Cancel while verifying.
 * @param error why the service refused the keys; `null` uses the built-in line.
 * @param fieldErrors the service's word on single fields, by field id.
 * @param account what the service is connected to.
 * @param labels replacements for the built-in strings.
 */
@ExperimentalMonarchApi
@Composable
public fun MonarchAiCredentialSetup(
    service: String,
    fields: List<MonarchAiCredentialField>,
    onConnect: (values: Map<String, String>) -> Unit,
    modifier: Modifier = Modifier,
    state: MonarchAiCredentialSetupState = MonarchAiCredentialSetupState.Idle,
    icon: (@Composable () -> Unit)? = null,
    url: String? = null,
    onDisconnect: (() -> Unit)? = null,
    onCancel: (() -> Unit)? = null,
    error: String? = null,
    fieldErrors: Map<String, String> = emptyMap(),
    account: String? = null,
    labels: MonarchAiCredentialSetupLabels = MonarchAiCredentialSetupLabels(),
) {
    val form = remember(service) { AiCredentialSetupForm() }
    var replacing by remember(service) { mutableStateOf(false) }
    LaunchedEffect(state) {
        if (state == MonarchAiCredentialSetupState.Connected) {
            replacing = false
            form.clear()
        } else {
            form.changed.clear()
            if (state != MonarchAiCredentialSetupState.Idle) form.notes.clear()
        }
    }
    val connected = state == MonarchAiCredentialSetupState.Connected && !replacing
    MonarchCard(modifier = modifier.semantics { isTraversalGroup = true }) {
        Column(
            modifier = Modifier.fillMaxWidth(),
            verticalArrangement = Arrangement.spacedBy(MonarchAiCredentialSetupTokens.SectionGap),
        ) {
            Header(service, connected, icon, url, labels)
            if (connected) {
                Connected(service, fields, account, onDisconnect, labels) { replacing = true }
            } else {
                Fields(form, service, fields, state, error, fieldErrors, onConnect, onCancel, labels)
            }
        }
    }
}

@Composable
private fun Header(
    service: String,
    connected: Boolean,
    icon: (@Composable () -> Unit)?,
    url: String?,
    labels: MonarchAiCredentialSetupLabels,
) {
    val title = labels.title?.invoke(service)
        ?: stringResource(R.string.monarch_aicredentialsetup_title, service)
    Column(verticalArrangement = Arrangement.spacedBy(MonarchAiCredentialSetupTokens.TextGap)) {
        Row(
            horizontalArrangement = Arrangement.spacedBy(MonarchAiCredentialSetupTokens.ActionGap),
            verticalAlignment = Alignment.CenterVertically,
        ) {
            icon?.invoke()
            Text(
                text = if (connected) service else title,
                modifier = Modifier.semantics { heading() },
                style = MonarchTheme.typography.subheading,
                color = MonarchTheme.colors.textDefault,
            )
        }
        val link = MonarchAiSourceListTokens.safeUrl(url)
        if (connected) {
            Status(monarchString(labels.connected, R.string.monarch_aicredentialsetup_connected), bad = false)
        } else if (link != null) {
            Link(
                text = labels.open?.invoke(service)
                    ?: stringResource(R.string.monarch_aicredentialsetup_open, service),
                url = link,
            )
        }
    }
}

@Composable
private fun Link(text: String, url: String, spoken: String? = null) {
    val uriHandler = LocalUriHandler.current
    MonarchButton(
        text = text,
        onClick = { uriHandler.openUri(url) },
        modifier = if (spoken == null) Modifier else Modifier.semantics { contentDescription = spoken },
        variant = MonarchButtonVariant.Ghost,
        size = MonarchButtonSize.Sm,
        trailingIcon = {
            MonarchIcon(MonarchGlyphs.OpenInNew, contentDescription = null, size = MonarchIconSize.Sm)
        },
    )
}

/** A line with a check or a warning, so the tone is never colour alone. */
@Composable
private fun Status(text: String, bad: Boolean, announce: Boolean = false) {
    Row(
        modifier = Modifier.semantics(mergeDescendants = true) {
            if (announce) liveRegion = LiveRegionMode.Polite
        },
        horizontalArrangement = Arrangement.spacedBy(MonarchAiCredentialSetupTokens.ActionGap),
        verticalAlignment = Alignment.CenterVertically,
    ) {
        MonarchIcon(
            if (bad) MonarchGlyphs.Warning else MonarchGlyphs.Check,
            contentDescription = null,
            size = MonarchIconSize.Sm,
            tint = MonarchAiCredentialSetupTokens.noteColor(bad, MonarchTheme.colors),
        )
        Text(text = text, style = MonarchTheme.typography.caption, color = MonarchTheme.colors.textDefault)
    }
}

@Composable
private fun Fields(
    form: AiCredentialSetupForm,
    service: String,
    fields: List<MonarchAiCredentialField>,
    state: MonarchAiCredentialSetupState,
    error: String?,
    fieldErrors: Map<String, String>,
    onConnect: (Map<String, String>) -> Unit,
    onCancel: (() -> Unit)?,
    labels: MonarchAiCredentialSetupLabels,
) {
    val busy = state == MonarchAiCredentialSetupState.Verifying
    val failed = state == MonarchAiCredentialSetupState.Failed
    val focus = remember(fields) { fields.associate { it.id to FocusRequester() } }
    fields.forEach { field ->
        val refused = if (failed && form.changed[field.id] != true) fieldErrors[field.id] else null
        Field(form, field, fields, refused, busy, focus.getValue(field.id), labels)
    }
    if (form.recognised.isNotEmpty()) {
        Status(
            labels.recognised?.invoke(form.recognised)
                ?: stringResource(R.string.monarch_aicredentialsetup_recognised, form.recognised.joinToString()),
            bad = false,
            announce = true,
        )
    }
    if (form.unrecognised) {
        Status(
            monarchString(labels.noneRecognised, R.string.monarch_aicredentialsetup_none_recognised),
            bad = true,
            announce = true,
        )
    }
    if (failed && form.changed.isEmpty()) {
        val text = error ?: labels.failed?.invoke(service)
            ?: stringResource(R.string.monarch_aicredentialsetup_failed, service)
        Status(text, bad = true, announce = true)
    }
    Actions(form, fields, busy, labels, onCancel) {
        val notes = MonarchAiCredentialSetupTokens.submitted(fields, form.values)
        form.notes.clear()
        form.notes.putAll(notes)
        val wrong = fields.firstOrNull { MonarchAiCredentialSetupTokens.bad(notes[it.id]) }
        if (wrong != null) {
            focus.getValue(wrong.id).requestFocus()
        } else {
            onConnect(
                fields.mapNotNull { field ->
                    form.values[field.id]?.trim()?.takeIf { it.isNotEmpty() }?.let { field.id to it }
                }.toMap(),
            )
        }
    }
}

@Composable
private fun Field(
    form: AiCredentialSetupForm,
    field: MonarchAiCredentialField,
    fields: List<MonarchAiCredentialField>,
    refused: String?,
    busy: Boolean,
    focus: FocusRequester,
    labels: MonarchAiCredentialSetupLabels,
) {
    val note = form.notes[field.id]
    val bad = refused != null || MonarchAiCredentialSetupTokens.bad(note)
    val message = fieldMessage(field, note, refused, labels)
    val shown = form.revealed[field.id] == true
    var focused by remember { mutableStateOf(false) }
    Column(verticalArrangement = Arrangement.spacedBy(MonarchAiCredentialSetupTokens.TextGap)) {
        MonarchTextField(
            value = form.values[field.id].orEmpty(),
            onValueChange = { form.edit(field, it, fields) },
            modifier = Modifier
                .fillMaxWidth()
                .focusRequester(focus)
                .onFocusChanged {
                    // Leaving a field checks its format, once.
                    val left = focused && !it.isFocused
                    if (left && form.notes[field.id] == null && refused == null) {
                        val now = MonarchAiCredentialSetupTokens.check(field, form.values[field.id].orEmpty())
                        if (now != null) form.notes[field.id] = now
                    }
                    focused = it.isFocused
                },
            label = field.label,
            placeholder = field.format,
            readOnly = busy,
            invalid = bad,
            optionalText = if (field.optional) {
                monarchString(labels.optional, R.string.monarch_aicredentialsetup_optional)
            } else {
                null
            },
            visualTransformation = if (shown) VisualTransformation.None else PasswordVisualTransformation(),
            keyboardOptions = KeyboardOptions(autoCorrectEnabled = false, keyboardType = KeyboardType.Password),
            trailingIcon = { Reveal(field.label, shown, labels) { form.revealed[field.id] = !shown } },
        )
        if (message != null) Status(message, bad, announce = true)
        val where = MonarchAiSourceListTokens.safeUrl(field.whereUrl)
        if (where != null && field.whereLabel != null) {
            Link(
                text = field.whereLabel,
                url = where,
                spoken = labels.where?.invoke(field.label, field.whereLabel)
                    ?: stringResource(R.string.monarch_aicredentialsetup_where, field.label, field.whereLabel),
            )
        }
    }
}

@Composable
private fun fieldMessage(
    field: MonarchAiCredentialField,
    note: Note?,
    refused: String?,
    labels: MonarchAiCredentialSetupLabels,
): String? = when (note) {
    Note.Invalid -> labels.invalid?.invoke(field.label, field.format) ?: listOfNotNull(
        stringResource(R.string.monarch_aicredentialsetup_invalid, field.label),
        field.format?.let { "$it." },
    ).joinToString(" ")
    Note.Missing -> labels.missing?.invoke(field.label)
        ?: stringResource(R.string.monarch_aicredentialsetup_missing, field.label)
    Note.Moved -> refused ?: labels.moved?.invoke(field.label)
        ?: stringResource(R.string.monarch_aicredentialsetup_moved, field.label)
    Note.Valid -> refused ?: monarchString(labels.valid, R.string.monarch_aicredentialsetup_valid)
    null -> refused
}

@Composable
private fun Reveal(label: String, shown: Boolean, labels: MonarchAiCredentialSetupLabels, onToggle: () -> Unit) {
    val name = if (shown) {
        labels.hide?.invoke(label) ?: stringResource(R.string.monarch_aicredentialsetup_hide, label)
    } else {
        labels.show?.invoke(label) ?: stringResource(R.string.monarch_aicredentialsetup_show, label)
    }
    MonarchIconButton(label = name, onClick = onToggle, size = MonarchButtonSize.Sm) {
        MonarchIcon(
            if (shown) MonarchGlyphs.VisibilityOff else MonarchGlyphs.Visibility,
            contentDescription = null,
            size = MonarchIconSize.Sm,
        )
    }
}

@Composable
private fun Actions(
    form: AiCredentialSetupForm,
    fields: List<MonarchAiCredentialField>,
    busy: Boolean,
    labels: MonarchAiCredentialSetupLabels,
    onCancel: (() -> Unit)?,
    onSubmit: () -> Unit,
) {
    val clipboard = LocalClipboard.current
    val scope = rememberCoroutineScope()
    val verifying = monarchString(labels.verifying, R.string.monarch_aicredentialsetup_verifying)
    FlowRow(
        modifier = Modifier.fillMaxWidth(),
        horizontalArrangement = Arrangement.SpaceBetween,
    ) {
        MonarchButton(
            text = monarchString(labels.paste, R.string.monarch_aicredentialsetup_paste),
            onClick = {
                scope.launch {
                    val text = clipboard.getClipEntry()?.clipData?.takeIf { it.itemCount > 0 }
                        ?.getItemAt(0)?.text?.toString().orEmpty()
                    if (form.place(text, fields, null) == 0) form.unrecognised = true
                }
            },
            variant = MonarchButtonVariant.Ghost,
            size = MonarchButtonSize.Sm,
            enabled = !busy,
        )
        Row(horizontalArrangement = Arrangement.spacedBy(MonarchAiCredentialSetupTokens.ActionGap)) {
            if (busy && onCancel != null) {
                MonarchButton(
                    text = monarchString(labels.cancel, R.string.monarch_aicredentialsetup_cancel),
                    onClick = onCancel,
                    variant = MonarchButtonVariant.Ghost,
                    size = MonarchButtonSize.Sm,
                )
            }
            MonarchButton(
                text = if (busy) {
                    verifying
                } else {
                    monarchString(labels.connect, R.string.monarch_aicredentialsetup_connect)
                },
                onClick = onSubmit,
                variant = MonarchButtonVariant.Primary,
                size = MonarchButtonSize.Sm,
                loading = busy,
                loadingLabel = verifying,
            )
        }
    }
}

@Composable
private fun Connected(
    service: String,
    fields: List<MonarchAiCredentialField>,
    account: String?,
    onDisconnect: (() -> Unit)?,
    labels: MonarchAiCredentialSetupLabels,
    onReplace: () -> Unit,
) {
    var confirming by remember { mutableStateOf(false) }
    val saved = monarchString(labels.saved, R.string.monarch_aicredentialsetup_saved)
    if (account != null) {
        Text(text = account, style = MonarchTheme.typography.body, color = MonarchTheme.colors.textMuted)
    }
    Column {
        fields.forEach { field ->
            MonarchDivider(variant = MonarchDividerVariant.Subtle)
            Row(
                modifier = Modifier
                    .fillMaxWidth()
                    .padding(vertical = MonarchAiCredentialSetupTokens.RowPadding)
                    .semantics(mergeDescendants = true) {},
                horizontalArrangement = Arrangement.SpaceBetween,
            ) {
                Text(text = field.label, style = MonarchTheme.typography.body, color = MonarchTheme.colors.textDefault)
                Text(text = saved, style = MonarchTheme.typography.body, color = MonarchTheme.colors.textMuted)
            }
        }
        MonarchDivider(variant = MonarchDividerVariant.Subtle)
    }
    val disconnect = monarchString(labels.disconnect, R.string.monarch_aicredentialsetup_disconnect)
    FlowRow(modifier = Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.SpaceBetween) {
        if (onDisconnect != null) {
            MonarchButton(
                text = disconnect,
                onClick = { confirming = true },
                variant = MonarchButtonVariant.Ghost,
                size = MonarchButtonSize.Sm,
            )
        }
        MonarchButton(
            text = monarchString(labels.replace, R.string.monarch_aicredentialsetup_replace),
            onClick = onReplace,
            size = MonarchButtonSize.Sm,
        )
    }
    if (confirming && onDisconnect != null) {
        MonarchDialog(
            onDismissRequest = { confirming = false },
            title = labels.disconnectTitle?.invoke(service)
                ?: stringResource(R.string.monarch_aicredentialsetup_disconnect_title, service),
            description = monarchString(
                labels.disconnectDescription,
                R.string.monarch_aicredentialsetup_disconnect_description,
            ),
            actions = {
                MonarchButton(
                    text = monarchString(labels.cancel, R.string.monarch_aicredentialsetup_cancel),
                    onClick = { confirming = false },
                    variant = MonarchButtonVariant.Ghost,
                )
                MonarchButton(
                    text = disconnect,
                    onClick = {
                        confirming = false
                        onDisconnect()
                    },
                    variant = MonarchButtonVariant.Danger,
                )
            },
        )
    }
}
