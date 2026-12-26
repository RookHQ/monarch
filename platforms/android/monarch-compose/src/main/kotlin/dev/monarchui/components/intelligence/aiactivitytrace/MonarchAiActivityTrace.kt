package dev.monarchui.components.intelligence.aiactivitytrace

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
import androidx.compose.foundation.layout.ExperimentalLayoutApi
import androidx.compose.foundation.layout.FlowRow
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
import androidx.compose.ui.platform.LocalConfiguration
import androidx.compose.ui.platform.LocalLayoutDirection
import androidx.compose.ui.platform.LocalResources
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
import dev.monarchui.ExperimentalMonarchApi
import dev.monarchui.R
import dev.monarchui.accessibility.monarchFocusRing
import dev.monarchui.internal.MonarchDefaultIcons
import dev.monarchui.internal.MonarchLiveStatus
import dev.monarchui.internal.monarchString
import dev.monarchui.theme.MonarchTheme

/**
 * Everything the assistant did for one answer, in one disclosure: its reasoning, the steps it took, what it
 * searched for (with how many sources came back) and the files it changed. Closed, it is one line: the current
 * step while it works ("Searching for “Q3 plan”…"), then "Worked for 42s". Open, it is the list, each line with
 * an icon for its kind and its state in words.
 *
 * Built by Monarch from a clickable summary with expand and collapse semantics, `AnimatedVisibility` and one row
 * per line. The outcome is announced once through a polite live region when the work ends ("Worked for 42s, 1
 * failed"), never line by line. Each line is one TalkBack element that reads its state as a word and the lines
 * of a file edit as "12 lines added". Queries, steps and reasoning take the direction of their own text.
 *
 * @param items what the assistant did, oldest first. `MonarchAiActivityItem.fromParts` builds them from the
 * parts of a message.
 * @param modifier the modifier of the trace.
 * @param durationMs how long the whole thing took, for the summary. `null` sums the durations of the lines.
 * @param expanded whether the list is shown, when the app controls it. `null` keeps the state in the trace.
 * @param onExpandedChange called with the new state when the person opens or closes the list.
 * @param initiallyExpanded whether the list starts open while the trace keeps the state.
 * @param announces whether the outcome is announced when the work ends. Turn it off when the thread announces.
 * @param toolLabels display names per tool name, for tool lines without a label.
 * @param labels replacements for the built-in strings.
 */
@ExperimentalMonarchApi
@Composable
public fun MonarchAiActivityTrace(
    items: List<MonarchAiActivityItem>,
    modifier: Modifier = Modifier,
    durationMs: Long? = null,
    expanded: Boolean? = null,
    onExpandedChange: ((Boolean) -> Unit)? = null,
    initiallyExpanded: Boolean = false,
    announces: Boolean = true,
    toolLabels: Map<String, String> = emptyMap(),
    labels: MonarchAiActivityTraceLabels = MonarchAiActivityTraceLabels(),
) {
    val tokens = MonarchAiActivityTraceTokens
    val resources = LocalResources.current
    val locale = LocalConfiguration.current.locales[0]
    val texts = remember(resources, locale, labels, toolLabels) {
        AiActivityTexts(resources, locale, labels, toolLabels)
    }
    var expandedInside by rememberSaveable { mutableStateOf(initiallyExpanded) }
    val open = expanded ?: expandedInside
    val state = tokens.state(items)
    val failed = tokens.failed(items)
    val total = tokens.total(items, durationMs)
    val list = monarchString(labels.list, R.string.monarch_aiactivitytrace_list)
    Column(modifier = modifier.fillMaxWidth()) {
        ActivitySummary(
            state = state,
            summary = texts.summary(items, total),
            failed = failed.takeIf { it > 0 && state != AiActivityTraceState.Running }?.let(texts::failed),
            open = open,
            setOpen = {
                if (expanded == null) expandedInside = it
                onExpandedChange?.invoke(it)
            },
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
                    .padding(bottom = tokens.Gap)
                    .semantics {
                        contentDescription = list
                        collectionInfo = CollectionInfo(rowCount = items.size, columnCount = 1)
                    },
                verticalArrangement = Arrangement.spacedBy(tokens.LineGap),
            ) {
                items.forEach { item -> ActivityLine(item, texts) }
            }
        }
        // Always present, so the outcome is announced once as a change of this live region.
        MonarchLiveStatus(
            text = activityAnnouncement(state, texts.outcome(total, failed)).takeIf { announces },
            visible = false,
        )
    }
}

/** The outcome, said once when the work ends; never the lines one by one. */
@Composable
private fun activityAnnouncement(state: AiActivityTraceState, outcome: String): String? {
    var last by remember { mutableStateOf(state) }
    var announcement by remember { mutableStateOf<String?>(null) }
    LaunchedEffect(state) {
        val was = last
        last = state
        if (was == AiActivityTraceState.Running && state != AiActivityTraceState.Running) announcement = outcome
    }
    return announcement
}

@Composable
private fun ActivitySummary(
    state: AiActivityTraceState,
    summary: String,
    failed: String?,
    open: Boolean,
    setOpen: (Boolean) -> Unit,
    labels: MonarchAiActivityTraceLabels,
) {
    val tokens = MonarchAiActivityTraceTokens
    val colors = MonarchTheme.colors
    val openState = if (open) {
        monarchString(labels.expanded, R.string.monarch_aiactivitytrace_expanded)
    } else {
        monarchString(labels.collapsed, R.string.monarch_aiactivitytrace_collapsed)
    }
    val spoken = stringResource(
        R.string.monarch_aiactivitytrace_spoken_summary,
        monarchString(labels.prefix, R.string.monarch_aiactivitytrace_prefix),
        listOfNotNull(summary, failed).joinToString(", "),
    )
    val rtl = LocalLayoutDirection.current == LayoutDirection.Rtl
    val rotation by animateFloatAsState(
        targetValue = if (open) tokens.expandedRotation(rtl) else 0f,
        animationSpec = MonarchTheme.motion.spec(),
        label = "activity trace toggle",
    )
    Row(
        modifier = Modifier
            .fillMaxWidth()
            .monarchFocusRing(MonarchTheme.shapes.md)
            .clip(MonarchTheme.shapes.md)
            .clickable(indication = ripple(), interactionSource = null, role = Role.Button) { setOpen(!open) }
            .semantics(mergeDescendants = true) {
                contentDescription = spoken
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
            .heightIn(min = tokens.SummaryMinHeight),
        horizontalArrangement = Arrangement.spacedBy(tokens.Gap),
        verticalAlignment = Alignment.CenterVertically,
    ) {
        CompositionLocalProvider(LocalContentColor provides colors.textMuted) {
            Box(Modifier.graphicsLayer { rotationZ = rotation }) { MonarchDefaultIcons.ChevronRight() }
        }
        CompositionLocalProvider(LocalContentColor provides tokens.summaryIconColor(state, colors)) {
            when (state) {
                AiActivityTraceState.Running -> MonarchDefaultIcons.Spinner()
                AiActivityTraceState.Failed -> MonarchDefaultIcons.Error()
                AiActivityTraceState.Done -> MonarchDefaultIcons.Bot()
            }
        }
        Text(
            text = summary,
            modifier = Modifier.weight(1f, fill = false),
            style = MonarchTheme.typography.label,
            color = colors.textMuted,
        )
        if (failed != null) {
            Text(text = failed, style = MonarchTheme.typography.caption, color = colors.dangerStrong)
        }
    }
}

/** The icon of a line: the spinner while it runs, the error mark once failed, else the icon of its kind. */
@Composable
private fun ActivityIcon(item: MonarchAiActivityItem) {
    when {
        item.state == MonarchAiActivityState.Running -> MonarchDefaultIcons.Spinner()
        item.state == MonarchAiActivityState.Failed -> MonarchDefaultIcons.Error()
        item is MonarchAiActivityItem.Reasoning -> MonarchDefaultIcons.Bot()
        item is MonarchAiActivityItem.Step -> MonarchDefaultIcons.Check()
        item is MonarchAiActivityItem.Search -> MonarchDefaultIcons.Search()
        item is MonarchAiActivityItem.Edit -> MonarchDefaultIcons.Pencil()
        else -> MonarchDefaultIcons.Wrench()
    }
}

/** One line: its icon, what was done, its numbers, its state when it is not simply done, and its duration. */
@OptIn(ExperimentalLayoutApi::class)
@Composable
private fun ActivityLine(item: MonarchAiActivityItem, texts: AiActivityTexts) {
    val tokens = MonarchAiActivityTraceTokens
    val colors = MonarchTheme.colors
    val caption = MonarchTheme.typography.caption
    val spoken = texts.spoken(item)
    Row(
        modifier = Modifier
            .fillMaxWidth()
            .semantics(mergeDescendants = true) { contentDescription = spoken },
        horizontalArrangement = Arrangement.spacedBy(tokens.Gap),
    ) {
        CompositionLocalProvider(LocalContentColor provides tokens.iconColor(item, colors)) { ActivityIcon(item) }
        Column(modifier = Modifier.weight(1f), verticalArrangement = Arrangement.spacedBy(tokens.DetailGap)) {
            FlowRow(
                horizontalArrangement = Arrangement.spacedBy(tokens.Gap),
                itemVerticalAlignment = Alignment.CenterVertically,
            ) {
                Text(text = texts.line(item), style = MonarchTheme.typography.body, color = colors.textDefault)
                (item as? MonarchAiActivityItem.Search)?.sourceCount?.let {
                    Text(text = texts.sources(it), style = caption, color = colors.textMuted)
                }
                (item as? MonarchAiActivityItem.Edit)?.additions?.let {
                    Text(text = texts.lines(it, added = true), style = caption, color = colors.successStrong)
                }
                (item as? MonarchAiActivityItem.Edit)?.deletions?.let {
                    Text(text = texts.lines(it, added = false), style = caption, color = colors.dangerStrong)
                }
                // A finished line says "Done" to TalkBack only; a running or failed one shows the word.
                if (item.state != MonarchAiActivityState.Done) {
                    val failed = item.state == MonarchAiActivityState.Failed
                    Text(
                        text = texts.state(item.state),
                        style = caption,
                        color = if (failed) colors.dangerStrong else colors.textMuted,
                    )
                }
                item.durationMs?.takeIf { item.state != MonarchAiActivityState.Running }?.let {
                    Text(text = texts.duration(it), style = caption, color = colors.textMuted)
                }
            }
            texts.detail(item)?.let { Text(text = it, style = caption, color = colors.textMuted) }
        }
    }
}
