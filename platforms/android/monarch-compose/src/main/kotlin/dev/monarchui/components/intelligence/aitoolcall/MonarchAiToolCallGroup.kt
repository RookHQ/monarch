package dev.monarchui.components.intelligence.aitoolcall

import androidx.compose.animation.AnimatedVisibility
import androidx.compose.animation.core.animateFloatAsState
import androidx.compose.animation.expandVertically
import androidx.compose.animation.fadeIn
import androidx.compose.animation.fadeOut
import androidx.compose.animation.shrinkVertically
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.heightIn
import androidx.compose.foundation.layout.padding
import androidx.compose.material3.LocalContentColor
import androidx.compose.material3.Text
import androidx.compose.material3.ripple
import androidx.compose.runtime.Composable
import androidx.compose.runtime.CompositionLocalProvider
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.saveable.rememberSaveable
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.graphicsLayer
import androidx.compose.ui.res.pluralStringResource
import androidx.compose.ui.platform.LocalLayoutDirection
import androidx.compose.ui.res.stringResource
import androidx.compose.ui.semantics.CollectionInfo
import androidx.compose.ui.semantics.Role
import androidx.compose.ui.semantics.collapse
import androidx.compose.ui.semantics.collectionInfo
import androidx.compose.ui.semantics.contentDescription
import androidx.compose.ui.semantics.expand
import androidx.compose.ui.semantics.semantics
import androidx.compose.ui.semantics.stateDescription
import androidx.compose.ui.unit.LayoutDirection
import dev.monarchui.R
import dev.monarchui.accessibility.monarchFocusRing
import dev.monarchui.components.intelligence.aiconversation.MonarchAiToolCallPart
import dev.monarchui.internal.MonarchDefaultIcons
import dev.monarchui.internal.MonarchLiveStatus
import dev.monarchui.internal.MonarchTonePalette
import dev.monarchui.internal.monarchString
import dev.monarchui.internal.monarchSurface
import dev.monarchui.theme.MonarchTheme

/**
 * Several tool calls that ran in a row, folded into one line: "Ran 4 steps", with the state as a mark and words
 * and the total time. While they run it names the current step ("Running step 2 of 4: Search documents"); while
 * one waits for the person it says "Waiting for you". Opening it shows each call as a `MonarchAiToolCall`. Use it
 * so a reply that took many steps stays short.
 *
 * Built by Monarch from a clickable header with expand and collapse semantics, `AnimatedVisibility` and one
 * `MonarchAiToolCall` per step. The steps do not announce themselves: the group says the outcome once, when the
 * last step ends ("Ran 4 steps", or "Ran 4 steps, 1 failed"), through a polite live region.
 *
 * @param parts the tool calls that ran one after another, oldest first.
 * @param modifier the modifier of the group.
 * @param summary replaces the summary line.
 * @param expanded whether the steps are shown, when the app controls it. `null` keeps the state in the group,
 * closed at first.
 * @param onExpandedChange called with the new state when the header is activated.
 * @param itemVariant how each step is drawn once expanded.
 * @param toolLabels display names by tool name. Unlisted tools get a humanized name.
 * @param announces whether the outcome is announced when the group finishes.
 * @param labels replacements for the built-in strings of the group.
 * @param toolCallLabels replacements for the built-in strings of each step.
 * @param describeTool builds the summary of a step from the call. Return `null` to keep the tool's label.
 * @param fileEdit marks a step as a file edit. Return `null` for other tools.
 */
@Composable
public fun MonarchAiToolCallGroup(
    parts: List<MonarchAiToolCallPart>,
    modifier: Modifier = Modifier,
    summary: String? = null,
    expanded: Boolean? = null,
    onExpandedChange: ((Boolean) -> Unit)? = null,
    itemVariant: MonarchAiToolCallVariant = MonarchAiToolCallVariant.Card,
    toolLabels: Map<String, String> = emptyMap(),
    announces: Boolean = true,
    labels: MonarchAiToolCallGroupLabels = MonarchAiToolCallGroupLabels(),
    toolCallLabels: MonarchAiToolCallLabels = MonarchAiToolCallLabels(),
    describeTool: ((MonarchAiToolCallPart) -> String?)? = null,
    fileEdit: ((MonarchAiToolCallPart) -> MonarchAiToolFileEdit?)? = null,
) {
    val tokens = MonarchAiToolCallTokens
    val group = MonarchAiToolCallGroupTokens
    var expandedInside by rememberSaveable { mutableStateOf(false) }
    val open = expanded ?: expandedInside
    val setOpen: (Boolean) -> Unit = {
        if (expanded == null) expandedInside = it
        onExpandedChange?.invoke(it)
    }
    val state = group.state(parts)
    val failed = group.failed(parts)
    val ran = labels.ran?.invoke(parts.size)
        ?: pluralStringResource(R.plurals.monarch_aitoolcall_group_ran, parts.size, parts.size)
    val failedText = if (failed > 0) {
        labels.failed?.invoke(failed) ?: stringResource(R.string.monarch_aitoolcall_group_failed, failed)
    } else {
        null
    }
    val total = group.totalDuration(parts).takeIf { it > 0 && state != AiToolCallGroupState.Running }
    val steps = monarchString(labels.steps, R.string.monarch_aitoolcall_group_steps)
    Column(modifier = modifier) {
        Column(
            modifier = Modifier
                .fillMaxWidth()
                .monarchSurface(tokens.cardColors(MonarchTheme.colors), MonarchTheme.shapes.md),
        ) {
            ToolCallGroupHeader(
                state = state,
                title = summary ?: groupTitle(parts, state, ran, toolLabels, labels),
                failed = failedText,
                duration = total?.let { aiToolCallDurationText(it, labels.formatDuration) },
                open = open,
                setOpen = setOpen,
                labels = labels,
            )
            AnimatedVisibility(
                visible = open,
                enter = expandVertically(MonarchTheme.motion.spec()) + fadeIn(MonarchTheme.motion.spec()),
                exit = shrinkVertically(MonarchTheme.motion.spec()) + fadeOut(MonarchTheme.motion.spec()),
            ) {
                Column(
                    modifier = Modifier
                        .fillMaxWidth()
                        .padding(start = tokens.Padding, end = tokens.Padding, bottom = tokens.Padding)
                        .semantics {
                            contentDescription = steps
                            collectionInfo = CollectionInfo(rowCount = parts.size, columnCount = 1)
                        },
                    verticalArrangement = Arrangement.spacedBy(tokens.Gap),
                ) {
                    parts.forEach { part ->
                        MonarchAiToolCall(
                            part = part,
                            toolLabels = toolLabels,
                            // The group speaks for its steps.
                            announcesChanges = false,
                            labels = toolCallLabels,
                            describeTool = describeTool,
                            variant = itemVariant,
                            fileEdit = fileEdit,
                        )
                    }
                }
            }
        }
        // Always present, so the outcome is announced once as a change of this live region.
        MonarchLiveStatus(
            text = groupAnnouncement(state, ran, failedText).takeIf { announces },
            visible = false,
        )
    }
}

/** The summary line: waiting, the step that runs, or how many steps ran. */
@Composable
private fun groupTitle(
    parts: List<MonarchAiToolCallPart>,
    state: AiToolCallGroupState,
    ran: String,
    toolLabels: Map<String, String>,
    labels: MonarchAiToolCallGroupLabels,
): String {
    val current = MonarchAiToolCallGroupTokens.currentIndex(parts)
    return when {
        state == AiToolCallGroupState.Waiting ->
            monarchString(labels.waiting, R.string.monarch_aitoolcall_group_waiting)
        state == AiToolCallGroupState.Running && current >= 0 -> {
            val name = MonarchAiToolCallTokens.label(parts[current].name, toolLabels)
            labels.running?.invoke(current + 1, parts.size, name)
                ?: stringResource(R.string.monarch_aitoolcall_group_running, current + 1, parts.size, name)
        }
        else -> ran
    }
}

/** The outcome, said once when the last step ends; never the steps one by one. */
@Composable
private fun groupAnnouncement(state: AiToolCallGroupState, ran: String, failed: String?): String? {
    var last by remember { mutableStateOf(state) }
    var announcement by remember { mutableStateOf<String?>(null) }
    val outcome = if (failed != null) stringResource(R.string.monarch_aitoolcall_group_outcome, ran, failed) else ran
    LaunchedEffect(state) {
        val was = last
        last = state
        val ended = state == AiToolCallGroupState.Done || state == AiToolCallGroupState.Failed
        if (was == AiToolCallGroupState.Running && ended) announcement = outcome
    }
    return announcement
}

@Composable
private fun ToolCallGroupHeader(
    state: AiToolCallGroupState,
    title: String,
    failed: String?,
    duration: String?,
    open: Boolean,
    setOpen: (Boolean) -> Unit,
    labels: MonarchAiToolCallGroupLabels,
) {
    val tokens = MonarchAiToolCallTokens
    val colors = MonarchTheme.colors
    val openState = if (open) {
        monarchString(labels.expanded, R.string.monarch_aitoolcall_expanded)
    } else {
        monarchString(labels.collapsed, R.string.monarch_aitoolcall_collapsed)
    }
    val rtl = LocalLayoutDirection.current == LayoutDirection.Rtl
    val rotation by animateFloatAsState(
        targetValue = if (open) MonarchAiToolCallForms.expandedRotation(rtl) else 0f,
        animationSpec = MonarchTheme.motion.spec(),
        label = "tool call group toggle",
    )
    Row(
        modifier = Modifier
            .fillMaxWidth()
            .monarchFocusRing(MonarchTheme.shapes.md)
            .clip(MonarchTheme.shapes.md)
            .clickable(indication = ripple(), interactionSource = null, role = Role.Button) { setOpen(!open) }
            .semantics(mergeDescendants = true) {
                stateDescription = openState
                if (open) {
                    collapse {
                        setOpen(false)
                        true
                    }
                } else {
                    expand {
                        setOpen(true)
                        true
                    }
                }
            }
            .heightIn(min = tokens.HeaderMinHeight)
            .padding(tokens.Padding),
        horizontalArrangement = Arrangement.spacedBy(tokens.Gap),
        verticalAlignment = Alignment.CenterVertically,
    ) {
        CompositionLocalProvider(LocalContentColor provides colors.textMuted) {
            Box(Modifier.graphicsLayer { rotationZ = rotation }) { MonarchDefaultIcons.ChevronRight() }
        }
        val tint = MonarchTonePalette.of(MonarchAiToolCallGroupTokens.tone(state), colors).strong
        CompositionLocalProvider(LocalContentColor provides tint) {
            when (state) {
                AiToolCallGroupState.Running -> MonarchDefaultIcons.Spinner()
                AiToolCallGroupState.Waiting -> MonarchDefaultIcons.Warning()
                AiToolCallGroupState.Failed -> MonarchDefaultIcons.Error()
                AiToolCallGroupState.Done -> MonarchDefaultIcons.Check()
            }
        }
        Text(
            text = title,
            modifier = Modifier.weight(1f),
            style = MonarchTheme.typography.bodyStrong,
            color = colors.textDefault,
        )
        if (failed != null) {
            Text(text = failed, style = MonarchTheme.typography.caption, color = colors.dangerStrong)
        }
        if (duration != null) {
            Text(text = duration, style = MonarchTheme.typography.caption, color = colors.textMuted)
        }
    }
}
