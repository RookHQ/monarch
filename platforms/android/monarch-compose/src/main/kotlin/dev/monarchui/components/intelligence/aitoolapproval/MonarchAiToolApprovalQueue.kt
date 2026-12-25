package dev.monarchui.components.intelligence.aitoolapproval

import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.ExperimentalLayoutApi
import androidx.compose.foundation.layout.FlowRow
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.padding
import androidx.compose.material3.Text
import androidx.compose.material3.minimumInteractiveComponentSize
import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.getValue
import androidx.compose.runtime.key
import androidx.compose.runtime.mutableIntStateOf
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.saveable.rememberSaveable
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.res.pluralStringResource
import androidx.compose.ui.res.stringResource
import androidx.compose.ui.semantics.Role
import androidx.compose.ui.semantics.isTraversalGroup
import androidx.compose.ui.semantics.semantics
import dev.monarchui.ExperimentalMonarchApi
import dev.monarchui.R
import dev.monarchui.components.intelligence.aiconversation.MonarchAiJSON
import dev.monarchui.components.intelligence.aiconversation.MonarchAiToolApprovalScope
import dev.monarchui.components.intelligence.aiconversation.MonarchAiToolCallPart
import dev.monarchui.components.intelligence.aimessagebranch.MonarchAiMessageBranch
import dev.monarchui.components.intelligence.aitoolcall.MonarchAiToolCallTokens
import dev.monarchui.internal.MonarchDefaultIcons
import dev.monarchui.internal.MonarchLiveStatus
import dev.monarchui.internal.monarchString
import dev.monarchui.theme.MonarchTheme

/**
 * Several tool calls waiting for approval, shown one at a time with the position ("1 of 3") and Previous
 * approval and Next approval. Deciding one shows the next, once the app has taken the decided call out of
 * [parts]. With a single call it is just the approval card.
 *
 * Built by Monarch from a `Column` with a line that counts the approvals ("3 approvals waiting"), a
 * `MonarchAiMessageBranch` for the position and one `MonarchAiToolApproval` for the call in view, keyed by the
 * call's id so the edits of one request never reach the next. When another call comes into view TalkBack hears
 * "Approval 2 of 3: Send email" through a polite live region. Focus is never moved, so it never lands on
 * Approve.
 *
 * @param parts the tool calls waiting for a decision, oldest first. Pass only the pending ones: a call leaves the
 * queue when it leaves this list.
 * @param onApprove called when the person approves the call in view, with the edited arguments or `null`.
 * @param onDeny called when the person denies the call in view, with the reason typed or `null`.
 * @param modifier the modifier of the queue.
 * @param index the call in view, counted from 0, when the app controls it. `null` keeps it in the queue.
 * @param onIndexChange called with the new position when the person moves to another call.
 * @param onExpire called once when the deadline of the call in view passes.
 * @param onApproveScope called with the chosen scope just before [onApprove], when the options offer scopes.
 * @param onAlwaysAllow offers Always allow on a card, given the tool's name.
 * @param options the options of the card of a call: what it hides, its names and its scope choices.
 * @param describeTool the title of a call in plain words. `null`, or `null` from it, uses the tool's name.
 * @param previousIcon the icon of Previous approval, mirrored for right to left.
 * @param nextIcon the icon of Next approval, mirrored for right to left.
 * @param labels replacements for the built-in strings, and those of the cards.
 * @param showWaiting shows the next two requests behind the card in view by name.
 */
@ExperimentalMonarchApi
@OptIn(ExperimentalLayoutApi::class)
@Composable
@Suppress("LongParameterList")
public fun MonarchAiToolApprovalQueue(
    parts: List<MonarchAiToolCallPart>,
    onApprove: (part: MonarchAiToolCallPart, input: MonarchAiJSON?) -> Unit,
    onDeny: (part: MonarchAiToolCallPart, reason: String?) -> Unit,
    modifier: Modifier = Modifier,
    index: Int? = null,
    onIndexChange: ((Int) -> Unit)? = null,
    onExpire: ((MonarchAiToolCallPart) -> Unit)? = null,
    onApproveScope: ((part: MonarchAiToolCallPart, scope: MonarchAiToolApprovalScope) -> Unit)? = null,
    onAlwaysAllow: ((toolName: String) -> Unit)? = null,
    options: (MonarchAiToolCallPart) -> MonarchAiToolApprovalOptions = { MonarchAiToolApprovalOptions() },
    describeTool: ((MonarchAiToolCallPart) -> String?)? = null,
    previousIcon: @Composable () -> Unit = MonarchDefaultIcons.ChevronLeft,
    nextIcon: @Composable () -> Unit = MonarchDefaultIcons.ChevronRight,
    labels: MonarchAiToolApprovalQueueLabels = MonarchAiToolApprovalQueueLabels(),
    showWaiting: Boolean = true,
) {
    val tokens = MonarchAiToolApprovalTokens
    val count = parts.size
    var own by rememberSaveable { mutableIntStateOf(0) }
    val at = MonarchAiToolApprovalLifecycle.queueIndex(index ?: own, count)
    val part = parts.getOrNull(at) ?: return
    val card = options(part)
    val title = describeTool?.invoke(part) ?: MonarchAiToolCallTokens.label(part.name, card.toolLabels)
    val announcement = aiToolApprovalQueueAnnouncement(part.id, at + 1, count, title, labels)
    val positionFormat = stringResource(R.string.monarch_aitoolapproval_queue_position)
    Column(
        modifier = modifier.fillMaxWidth().semantics { isTraversalGroup = true },
        verticalArrangement = Arrangement.spacedBy(tokens.ButtonGap),
    ) {
        if (count > 1) {
            FlowRow(
                modifier = Modifier.fillMaxWidth(),
                horizontalArrangement = Arrangement.SpaceBetween,
                itemVerticalAlignment = Alignment.CenterVertically,
            ) {
                Text(
                    text = labels.waiting?.invoke(count)
                        ?: pluralStringResource(R.plurals.monarch_aitoolapproval_queue_waiting, count, count),
                    style = MonarchTheme.typography.label,
                    color = MonarchTheme.colors.textMuted,
                )
                MonarchAiMessageBranch(
                    selection = at,
                    count = count,
                    onSelectionChange = { next ->
                        if (index == null) own = next
                        onIndexChange?.invoke(next)
                    },
                    previousIcon = previousIcon,
                    nextIcon = nextIcon,
                    label = monarchString(labels.label, R.string.monarch_aitoolapproval_queue_label),
                    previousLabel = monarchString(labels.previous, R.string.monarch_aitoolapproval_queue_previous),
                    nextLabel = monarchString(labels.next, R.string.monarch_aitoolapproval_queue_next),
                    formatPosition = labels.position ?: { position, total -> positionFormat.format(position, total) },
                    // The queue announces the position together with the request's title.
                    formatAnnouncement = { _, _ -> "" },
                )
            }
        }
        // One card per call: local edits never leak from one request to the next.
        key(part.id) {
            MonarchAiToolApproval(
                part = part,
                onApprove = { input -> onApprove(part, input) },
                onDeny = { reason -> onDeny(part, reason) },
                consequence = card.consequence,
                toolLabels = card.toolLabels,
                argumentLabels = card.argumentLabels,
                editable = card.editable,
                onAlwaysAllow = onAlwaysAllow,
                labels = labels.approval,
                describeTool = describeTool,
                showArguments = card.showArguments,
                allowReason = card.allowReason,
                showRisk = card.showRisk,
                onExpire = onExpire?.let { expire -> { expire(part) } },
                scopes = card.scopes,
                onApproveScope = onApproveScope?.let { report -> { scope -> report(part, scope) } },
                approveShortcut = card.approveShortcut,
                description = card.description,
                evidence = card.evidence,
                onAskAgain = card.onAskAgain,
            )
        }
        if (showWaiting) {
            Waiting(parts, at, options, describeTool, labels) { next ->
                if (index == null) own = next
                onIndexChange?.invoke(next)
            }
        }
        // Always present, so the request that comes into view is announced as a change of this live region.
        MonarchLiveStatus(text = announcement, visible = false)
    }
}

/** What is announced when another call comes into view: nothing for the first one, nothing for a single call. */
private const val WaitingShown = 2

/** The next requests behind the card in view, by name. */
@Composable
private fun Waiting(
    parts: List<MonarchAiToolCallPart>,
    at: Int,
    options: (MonarchAiToolCallPart) -> MonarchAiToolApprovalOptions,
    describeTool: ((MonarchAiToolCallPart) -> String?)?,
    labels: MonarchAiToolApprovalQueueLabels,
    onShow: (Int) -> Unit,
) {
    val tokens = MonarchAiToolApprovalTokens
    for (next in at + 1 until minOf(at + 1 + WaitingShown, parts.size)) {
        val waiting = parts[next]
        val name = describeTool?.invoke(waiting)
            ?: MonarchAiToolCallTokens.label(waiting.name, options(waiting).toolLabels)
        val show = labels.show?.invoke(next + 1, parts.size, name)
            ?: stringResource(R.string.monarch_aitoolapproval_queue_show, next + 1, parts.size, name)
        Text(
            text = name,
            modifier = Modifier
                .fillMaxWidth()
                .clickable(role = Role.Button, onClickLabel = show) { onShow(next) }
                .minimumInteractiveComponentSize()
                .padding(horizontal = tokens.Gap),
            style = MonarchTheme.typography.body,
            color = MonarchTheme.colors.textMuted,
        )
    }
}

@Composable
private fun aiToolApprovalQueueAnnouncement(
    id: String,
    position: Int,
    count: Int,
    title: String,
    labels: MonarchAiToolApprovalQueueLabels,
): String? {
    val text = labels.announcement?.invoke(position, count, title)
        ?: stringResource(R.string.monarch_aitoolapproval_queue_announcement, position, count, title)
    var shownId by remember { mutableStateOf(id) }
    var announcement by remember { mutableStateOf<String?>(null) }
    LaunchedEffect(id) {
        if (shownId != id) {
            shownId = id
            announcement = text.takeIf { count > 1 }
        }
    }
    return announcement
}
