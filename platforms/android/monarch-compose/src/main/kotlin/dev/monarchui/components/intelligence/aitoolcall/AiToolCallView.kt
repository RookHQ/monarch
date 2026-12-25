package dev.monarchui.components.intelligence.aitoolcall

import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.FlowRow
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.padding
import androidx.compose.material3.LocalContentColor
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.CompositionLocalProvider
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.platform.LocalConfiguration
import androidx.compose.ui.res.pluralStringResource
import androidx.compose.ui.res.stringResource
import androidx.compose.ui.semantics.clearAndSetSemantics
import androidx.compose.ui.semantics.contentDescription
import dev.monarchui.R
import dev.monarchui.components.intelligence.aiconversation.MonarchAiToolCallPart
import dev.monarchui.components.intelligence.aiconversation.MonarchAiToolCallState
import dev.monarchui.internal.MonarchDefaultIcons
import dev.monarchui.internal.MonarchTonePalette
import dev.monarchui.internal.monarchSurface
import dev.monarchui.theme.MonarchTheme
import java.text.NumberFormat

/**
 * What a tool call shows, worked out once for the card and the chip.
 *
 * @property label the tool in plain words, for announcements.
 * @property title the one-line summary.
 * @property stateText the state as a word.
 * @property duration how long the call took, or `null`.
 * @property icon the icon before the title: the pencil for a file edit, else the caller's.
 * @property stateIcon the mark of the state: the clock for an approval nobody decided, else the caller's.
 * @property added the lines added as `+12`, or `null`.
 * @property removed the lines removed as `−3`, or `null`.
 * @property addedSpoken the lines added as TalkBack reads them, "12 lines added".
 * @property removedSpoken the lines removed as TalkBack reads them, "3 lines removed".
 */
internal class AiToolCallView(
    val label: String,
    val title: String,
    val stateText: String,
    val duration: String?,
    val icon: (@Composable () -> Unit)?,
    val stateIcon: (@Composable (MonarchAiToolCallState) -> Unit)?,
    val added: String? = null,
    val removed: String? = null,
    val addedSpoken: String? = null,
    val removedSpoken: String? = null,
) {
    /** Everything the header says, for one TalkBack element. */
    fun spoken(): String =
        listOfNotNull(title, addedSpoken, removedSpoken, stateText, duration).joinToString(", ")
}

/** Works out what a tool call shows. */
@Composable
internal fun aiToolCallView(
    part: MonarchAiToolCallPart,
    title: String?,
    toolLabels: Map<String, String>,
    edit: MonarchAiToolFileEdit?,
    icon: (@Composable () -> Unit)?,
    stateIcon: (@Composable (MonarchAiToolCallState) -> Unit)?,
    labels: MonarchAiToolCallLabels,
): AiToolCallView {
    val tokens = MonarchAiToolCallTokens
    val label = tokens.label(part.name, toolLabels)
    val ended = MonarchAiToolCallForms.approvalOutcome(part)
    // The clock for an approval nobody decided, as on the web; an app's own state icons are kept.
    val clock: @Composable (MonarchAiToolCallState) -> Unit = { MonarchDefaultIcons.Clock() }
    val numbers = NumberFormat.getIntegerInstance(LocalConfiguration.current.locales[0])
    return AiToolCallView(
        label = label,
        title = title ?: edit?.let { aiToolCallEditTitle(it, labels) } ?: label,
        stateText = aiToolCallStateText(part, labels),
        duration = tokens.duration(part)?.let { aiToolCallDurationText(it, labels.formatDuration) },
        // The pencil for a file edit, as on the web; an app's own icon is kept.
        icon = if (edit != null && icon === MonarchDefaultIcons.Wrench) MonarchDefaultIcons.Pencil else icon,
        stateIcon = if (ended != null && stateIcon === MonarchDefaultIcons.toolCallState) clock else stateIcon,
        added = edit?.additions?.let { "+" + numbers.format(it) },
        removed = edit?.deletions?.let { "\u2212" + numbers.format(it) },
        addedSpoken = edit?.additions?.let { aiToolCallLinesSpoken(it, added = true, labels = labels) },
        removedSpoken = edit?.deletions?.let { aiToolCallLinesSpoken(it, added = false, labels = labels) },
    )
}

/** The state as a word: how an approval nobody decided ended, else the state of the call. */
@Composable
private fun aiToolCallStateText(part: MonarchAiToolCallPart, labels: MonarchAiToolCallLabels): String {
    val ended = MonarchAiToolCallForms.approvalOutcome(part)
    return if (ended != null) {
        labels.approvalOutcome?.invoke(ended) ?: stringResource(MonarchAiToolCallForms.approvalOutcomeText(ended))
    } else {
        labels.state?.invoke(part.state) ?: stringResource(MonarchAiToolCallTokens.stateText(part.state))
    }
}

/** The summary of a file edit: the verb and the last segment of the path, "Edited plan.md". */
@Composable
private fun aiToolCallEditTitle(edit: MonarchAiToolFileEdit, labels: MonarchAiToolCallLabels): String {
    val verb = labels.fileAction?.invoke(edit.action)
        ?: stringResource(MonarchAiToolCallForms.fileActionText(edit.action))
    return stringResource(R.string.monarch_aitoolcall_file_title, verb, MonarchAiToolCallForms.fileBaseName(edit.path))
}

/** The lines of a file edit as TalkBack reads them: "12 lines added", "1 line removed". */
@Composable
private fun aiToolCallLinesSpoken(count: Int, added: Boolean, labels: MonarchAiToolCallLabels): String {
    val custom = if (added) labels.linesAdded else labels.linesRemoved
    val plural = if (added) R.plurals.monarch_aitoolcall_lines_added else R.plurals.monarch_aitoolcall_lines_removed
    return custom?.invoke(count) ?: pluralStringResource(plural, count, count)
}

/** The lines added and removed by a file edit: `+12` in the success colour, `−3` in the danger colour. */
@Composable
internal fun AiToolCallLines(view: AiToolCallView) {
    val colors = MonarchTheme.colors
    view.added?.let { Text(text = it, style = MonarchTheme.typography.caption, color = colors.successStrong) }
    view.removed?.let { Text(text = it, style = MonarchTheme.typography.caption, color = colors.dangerStrong) }
}

/**
 * A tool call on one line: the icon, the summary, the lines of a file edit, the state as a mark and, unless the
 * call simply finished, a word, and the duration. It has nothing to open, so it is read as one element.
 */
@Composable
internal fun AiToolCallChip(part: MonarchAiToolCallPart, view: AiToolCallView, modifier: Modifier = Modifier) {
    val tokens = MonarchAiToolCallTokens
    val colors = MonarchTheme.colors
    val spoken = view.spoken()
    Row(
        modifier = modifier
            .monarchSurface(tokens.chipColors(colors), MonarchTheme.shapes.md)
            .padding(horizontal = tokens.Padding, vertical = tokens.Gap)
            .clearAndSetSemantics { contentDescription = spoken },
        horizontalArrangement = Arrangement.spacedBy(tokens.Gap),
        verticalAlignment = Alignment.CenterVertically,
    ) {
        view.icon?.let { CompositionLocalProvider(LocalContentColor provides colors.aiTool, content = it) }
        // Without room for one line, the state moves under the title.
        FlowRow(
            modifier = Modifier.weight(1f, fill = false),
            horizontalArrangement = Arrangement.spacedBy(tokens.Gap),
            itemVerticalAlignment = Alignment.CenterVertically,
        ) {
            Text(text = view.title, style = MonarchTheme.typography.caption, color = colors.textDefault)
            AiToolCallLines(view)
            Row(
                horizontalArrangement = Arrangement.spacedBy(tokens.Gap),
                verticalAlignment = Alignment.CenterVertically,
            ) {
                view.stateIcon?.let { mark ->
                    val tint = MonarchTonePalette.of(tokens.tone(part.state), colors).strong
                    CompositionLocalProvider(LocalContentColor provides tint) { mark(part.state) }
                }
                // A finished call shows its state as a mark; anything else also says it in words.
                if (!MonarchAiToolCallForms.quiet(part)) {
                    Text(text = view.stateText, style = MonarchTheme.typography.caption, color = colors.textMuted)
                }
                view.duration?.let {
                    Text(text = it, style = MonarchTheme.typography.caption, color = colors.textMuted)
                }
            }
        }
    }
}
