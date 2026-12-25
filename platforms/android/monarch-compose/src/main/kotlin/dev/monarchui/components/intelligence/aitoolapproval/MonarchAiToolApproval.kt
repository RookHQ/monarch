package dev.monarchui.components.intelligence.aitoolapproval

import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.material3.LocalContentColor
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.CompositionLocalProvider
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.MutableState
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.rememberUpdatedState
import androidx.compose.runtime.saveable.rememberSaveable
import androidx.compose.runtime.setValue
import androidx.compose.runtime.staticCompositionLocalOf
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.platform.LocalConfiguration
import androidx.compose.ui.res.pluralStringResource
import androidx.compose.ui.res.stringResource
import androidx.compose.ui.semantics.LiveRegionMode
import androidx.compose.ui.semantics.heading
import androidx.compose.ui.semantics.isTraversalGroup
import androidx.compose.ui.semantics.liveRegion
import androidx.compose.ui.semantics.semantics
import dev.monarchui.ExperimentalMonarchApi
import dev.monarchui.R
import dev.monarchui.components.actions.button.MonarchButton
import dev.monarchui.components.actions.button.MonarchButtonSize
import dev.monarchui.components.datadisplay.card.MonarchCard
import dev.monarchui.components.intelligence.aiconversation.MonarchAiJSON
import dev.monarchui.components.intelligence.aiconversation.MonarchAiTimestamp
import dev.monarchui.components.intelligence.aiconversation.MonarchAiToolApprovalOutcome
import dev.monarchui.components.intelligence.aiconversation.MonarchAiToolApprovalScope
import dev.monarchui.components.intelligence.aiconversation.MonarchAiToolCallPart
import dev.monarchui.components.intelligence.aiconversation.MonarchAiToolCallRisk
import dev.monarchui.components.intelligence.aitoolcall.MonarchAiToolCallTokens
import dev.monarchui.foundation.icon.MonarchIcon
import dev.monarchui.foundation.icon.MonarchIconSize
import dev.monarchui.internal.MonarchDefaultIcons
import dev.monarchui.internal.MonarchGlyphs
import dev.monarchui.internal.MonarchLiveStatus
import dev.monarchui.internal.monarchString
import dev.monarchui.theme.MonarchTheme
import kotlinx.coroutines.delay

/**
 * The approval gate for a tool call the assistant wants to run ("Send email
 * to 3 people", "Delete 12 records"): what it will do, its arguments as
 * labelled values, the risk, and Approve and Deny.
 *
 * Built by Monarch from `MonarchCard`, `MonarchBadge`, `MonarchButton`,
 * `MonarchTextField` and `MonarchCheckboxRow`. People can edit the
 * arguments as JSON before approving, add a reason when denying and, when
 * [onAlwaysAllow] is set, always allow the tool. A destructive call uses the
 * danger tone and a danger Approve button, states that it cannot be undone,
 * and never offers Always allow. Once decided, or when [part] is no longer
 * waiting, the buttons are replaced by the outcome ("Approved", "Denied",
 * "Cancelled"). The card is announced through a polite live region when it
 * appears ("Approval needed: Send email").
 *
 * The decision is kept per [MonarchAiToolCallPart.id]: a new call resets the card.
 *
 * @param part the tool call waiting for a decision, in the `PendingApproval` state.
 * @param onApprove called on Approve with the edited arguments, or `null` when they were not edited, so
 * `conversation.approveTool(part.id, input)` passes them on.
 * @param onDeny called on Deny with the trimmed reason, or `null` when none was given.
 * @param modifier the modifier of the card.
 * @param risk how much harm approving can do. Defaults to the part's risk, else medium.
 * @param consequence what happens if this is approved. `null` uses the risk's default line.
 * @param toolLabels display names per tool name; other tools get a humanized name.
 * @param argumentLabels labels per argument key, such as `"to" to "Recipients"`; other keys are humanized.
 * @param editable offers Edit arguments.
 * @param onAlwaysAllow shows "Always allow this tool"; when ticked it is called with the tool name just before
 * [onApprove]. Never offered for a destructive call.
 * @param icon the icon before the eyebrow: the warning sign, as on the web. Decorative; `null` draws none.
 * @param labels replacements for the built-in strings.
 * @param describeTool the title in plain words for a call, such as "Send email to 3 people". `null`, or `null`
 * from it, uses the tool's display name.
 * @param showArguments shows the arguments section. Pass `false` for a plain confirmation that only asks the
 * question in [describeTool]; Edit arguments goes with it.
 * @param allowReason offers Add a reason for a denial.
 * @param showRisk shows the risk badge.
 * @param expiresAtMillis until when the person can decide, in epoch milliseconds (UTC). Defaults to the part's
 * `approvalExpiresAt`. The card counts down to it ("Expires in 0:42"), then shows Expired and can no longer be
 * approved. The countdown is announced at one minute, 30 and 10 seconds left only.
 * @param onExpire called once when the countdown reaches zero, for example `conversation.expireTool(part.id)`.
 * @param outcome how the approval ended when nobody decided. Defaults to the part's `approvalOutcome`. The card
 * shows it with its explanation and offers no buttons.
 * @param scopes the choices of how long the approval holds, in this order, for example
 * `listOf(Once, Session, Always)`; they replace the Always allow checkbox and the first is selected. Never
 * offered for a destructive call, which is always approved once.
 * @param onApproveScope called with the chosen scope just before [onApprove], when [scopes] are offered, so
 * `conversation.approveTool(part.id, input, scope)` can pass it on.
 * @param approveShortcut lets Ctrl+Enter on a hardware keyboard approve while focus is in the card, and shows the
 * hint when a keyboard is attached. Only for a low or medium risk: a high or destructive call never has an approve
 * shortcut.
 * @param description why the assistant asks, in a sentence under the title.
 * @param evidence what the reason rests on; keep it to two or three.
 * @param onAskAgain shows "Ask again" once the request expired, timed out or failed. Send a new request (a new
 * `part.id`) from it.
 */
@ExperimentalMonarchApi
@Composable
@Suppress("LongParameterList")
public fun MonarchAiToolApproval(
    part: MonarchAiToolCallPart,
    onApprove: (input: MonarchAiJSON?) -> Unit,
    onDeny: (reason: String?) -> Unit,
    modifier: Modifier = Modifier,
    risk: MonarchAiToolCallRisk = part.risk ?: MonarchAiToolCallRisk.Medium,
    consequence: String? = null,
    toolLabels: Map<String, String> = emptyMap(),
    argumentLabels: Map<String, String> = emptyMap(),
    editable: Boolean = true,
    onAlwaysAllow: ((toolName: String) -> Unit)? = null,
    icon: (@Composable () -> Unit)? = MonarchDefaultIcons.Warning,
    labels: MonarchAiToolApprovalLabels = MonarchAiToolApprovalLabels(),
    describeTool: ((MonarchAiToolCallPart) -> String?)? = null,
    showArguments: Boolean = true,
    allowReason: Boolean = true,
    showRisk: Boolean = true,
    expiresAtMillis: Long? = part.approvalExpiresAt?.let(MonarchAiTimestamp::millis),
    onExpire: (() -> Unit)? = null,
    outcome: MonarchAiToolApprovalOutcome? = part.approvalOutcome,
    scopes: List<MonarchAiToolApprovalScope> = emptyList(),
    onApproveScope: ((MonarchAiToolApprovalScope) -> Unit)? = null,
    approveShortcut: Boolean = false,
    description: String? = null,
    evidence: List<MonarchAiToolApprovalEvidence> = emptyList(),
    onAskAgain: ((MonarchAiToolCallPart) -> Unit)? = null,
) {
    val tokens = MonarchAiToolApprovalTokens
    val title = describeTool?.invoke(part) ?: MonarchAiToolCallTokens.label(part.name, toolLabels)
    val state = rememberAiToolApprovalState(
        part,
        tokens.offeredScopes(scopes, risk).firstOrNull() ?: MonarchAiToolApprovalScope.Once,
    )
    val shown = tokens.outcome(part.state, state.decision.value, outcome)
    val announcement = aiToolApprovalAnnouncement(part.id, title, pending = shown == null, labels = labels)
    val left = aiToolApprovalDeadline(expiresAtMillis, pending = shown == null, state = state, onExpire = onExpire)
    MonarchCard(modifier = modifier.semantics { isTraversalGroup = true }) {
        Column(verticalArrangement = Arrangement.spacedBy(tokens.Gap)) {
            // Once it is over, how it ended takes the place of "Approval needed".
            if (shown == null) {
                AiToolApprovalHeader(title, risk, showRisk, icon, labels)
            } else {
                AiToolApprovalOutcomeLine(shown, labels)
                AiToolApprovalTitle(title)
            }
            AiToolApprovalReason(description, evidence)
            if (shown == null) AiToolApprovalConsequence(consequence, risk, labels)
            if (showArguments) AiToolApprovalArguments(part.input, argumentLabels, labels)
            if (shown != null) {
                AiToolApprovalUnanswered(shown, labels, part.error, onAskAgain?.let { again -> { again(part) } })
            } else {
                if (left != null) AiToolApprovalExpiry(left, labels)
                AiToolApprovalControls(
                    part = part,
                    state = state,
                    // Without the arguments on screen there is nothing to edit.
                    config = AiToolApprovalConfig(
                        risk = risk,
                        editable = editable && showArguments,
                        allowReason = allowReason,
                        onAlwaysAllow = onAlwaysAllow,
                        onApprove = onApprove,
                        onDeny = onDeny,
                        scopes = tokens.offeredScopes(scopes, risk),
                        onApproveScope = onApproveScope,
                        shortcut = tokens.shortcut(approveShortcut, risk),
                    ),
                    labels = labels,
                )
            }
            // Always present, so TalkBack announces the card once it is on screen.
            MonarchLiveStatus(text = announcement.takeIf { it.isNotEmpty() }, visible = false)
            // The countdown is read at a few moments only, then that the request expired.
            MonarchLiveStatus(text = aiToolApprovalStatus(state, shown, labels), visible = false)
        }
    }
}

/** The local state of one card, reset for each call id. */
internal class AiToolApprovalState(
    val decision: MutableState<AiToolApprovalDecision?>,
    val editing: MutableState<Boolean>,
    val json: MutableState<String>,
    val jsonError: MutableState<Boolean>,
    val reasonOpen: MutableState<Boolean>,
    val reason: MutableState<String>,
    val always: MutableState<Boolean>,
    val scope: MutableState<MonarchAiToolApprovalScope>,
    val announcedAt: MutableState<Int?>,
)

@Composable
private fun rememberAiToolApprovalState(
    part: MonarchAiToolCallPart,
    firstScope: MonarchAiToolApprovalScope,
): AiToolApprovalState {
    val original = MonarchAiToolApprovalFormat.editableText(part.input)
    return AiToolApprovalState(
        decision = rememberSaveable(part.id) { mutableStateOf(null) },
        editing = rememberSaveable(part.id) { mutableStateOf(false) },
        json = rememberSaveable(part.id) { mutableStateOf(original) },
        jsonError = rememberSaveable(part.id) { mutableStateOf(false) },
        reasonOpen = rememberSaveable(part.id) { mutableStateOf(false) },
        reason = rememberSaveable(part.id) { mutableStateOf("") },
        always = rememberSaveable(part.id) { mutableStateOf(false) },
        scope = rememberSaveable(part.id) { mutableStateOf(firstScope) },
        announcedAt = rememberSaveable(part.id) { mutableStateOf(null) },
    )
}

/** The text of the live region: set once the card is on screen, while the call waits. */
@Composable
private fun aiToolApprovalAnnouncement(
    id: String,
    title: String,
    pending: Boolean,
    labels: MonarchAiToolApprovalLabels,
): String {
    val locale = LocalConfiguration.current.locales[0]
    val format = stringResource(R.string.monarch_aitoolapproval_announce)
    val text = labels.announce?.invoke(title) ?: String.format(locale, format, title)
    var shown by rememberSaveable(id) { mutableStateOf(false) }
    LaunchedEffect(id) { shown = true }
    return if (shown && pending) text else ""
}

@Composable
private fun AiToolApprovalHeader(
    title: String,
    risk: MonarchAiToolCallRisk,
    showRisk: Boolean,
    icon: (@Composable () -> Unit)?,
    labels: MonarchAiToolApprovalLabels,
) {
    val tokens = MonarchAiToolApprovalTokens
    val colors = MonarchTheme.colors
    val eyebrow = monarchString(labels.eyebrow, R.string.monarch_aitoolapproval_eyebrow)
    Column(verticalArrangement = Arrangement.spacedBy(tokens.InnerGap)) {
        // An empty eyebrow shows nothing, as on the web.
        if (icon != null || eyebrow.isNotEmpty()) {
            Row(
                horizontalArrangement = Arrangement.spacedBy(tokens.InnerGap),
                verticalAlignment = Alignment.CenterVertically,
            ) {
                // A low risk is a question, not a warning.
                if (risk == MonarchAiToolCallRisk.Low && icon === MonarchDefaultIcons.Warning) {
                    MonarchIcon(MonarchGlyphs.Help, contentDescription = null, size = MonarchIconSize.Sm)
                } else {
                    icon?.invoke()
                }
                if (eyebrow.isNotEmpty()) {
                    Text(text = eyebrow, style = MonarchTheme.typography.caption, color = colors.textMuted)
                }
            }
        }
        AiToolApprovalTitle(title)
        val riskText = if (showRisk) labels.risk?.invoke(risk) ?: stringResource(tokens.riskText(risk)) else ""
        if (riskText.isNotEmpty()) {
            Text(text = riskText, style = MonarchTheme.typography.caption, color = colors.textMuted)
        }
    }
}

@Composable
private fun AiToolApprovalTitle(title: String) {
    Text(
        text = title,
        modifier = Modifier.semantics { heading() },
        style = MonarchTheme.typography.bodyStrong,
        color = MonarchTheme.colors.textDefault,
    )
}

/** Why the assistant asks, and what that rests on. */
@Composable
private fun AiToolApprovalReason(description: String?, evidence: List<MonarchAiToolApprovalEvidence>) {
    val colors = MonarchTheme.colors
    if (description != null) {
        Text(text = description, style = MonarchTheme.typography.body, color = colors.textDefault)
    }
    evidence.forEach { item ->
        Column(modifier = Modifier.semantics(mergeDescendants = true) {}) {
            Text(text = item.text, style = MonarchTheme.typography.body, color = colors.textDefault)
            item.source?.let { Text(text = it, style = MonarchTheme.typography.caption, color = colors.textMuted) }
        }
    }
}

@Composable
private fun AiToolApprovalArguments(
    input: MonarchAiJSON,
    argumentLabels: Map<String, String>,
    labels: MonarchAiToolApprovalLabels,
) {
    val tokens = MonarchAiToolApprovalTokens
    val colors = MonarchTheme.colors
    val empty = labels.emptyValue ?: MonarchAiToolApprovalFormat.EMPTY_VALUE
    val rows = MonarchAiToolApprovalFormat.rows(input, argumentLabels, empty)
    Column(modifier = Modifier.fillMaxWidth(), verticalArrangement = Arrangement.spacedBy(tokens.InnerGap)) {
        Text(
            text = monarchString(labels.details, R.string.monarch_aitoolapproval_details),
            modifier = Modifier.semantics { heading() },
            style = MonarchTheme.typography.label,
            color = colors.textMuted,
        )
        when {
            !rows.isNullOrEmpty() -> rows.forEach { (key, value) ->
                Column(modifier = Modifier.semantics(mergeDescendants = true) {}) {
                    Text(text = key, style = MonarchTheme.typography.caption, color = colors.textMuted)
                    Text(text = value, style = MonarchTheme.typography.body, color = colors.textDefault)
                }
            }
            rows != null || input == MonarchAiJSON.Null -> Text(
                text = monarchString(labels.noArguments, R.string.monarch_aitoolapproval_no_arguments),
                style = MonarchTheme.typography.body,
                color = colors.textMuted,
            )
            else -> Text(
                text = MonarchAiToolApprovalFormat.readable(input, empty),
                style = MonarchTheme.typography.code,
                color = colors.textDefault,
            )
        }
    }
}

/** The text of an outcome: the app's, else the built-in one. */
@Composable
private fun aiToolApprovalOutcomeText(outcome: AiToolApprovalOutcome, labels: MonarchAiToolApprovalLabels): String {
    val override = when (outcome) {
        AiToolApprovalOutcome.Approved -> labels.approved
        AiToolApprovalOutcome.Denied -> labels.denied
        AiToolApprovalOutcome.Cancelled -> labels.cancelled
        AiToolApprovalOutcome.Expired -> labels.expired
        AiToolApprovalOutcome.TimedOut -> labels.timedOut
        AiToolApprovalOutcome.Failed -> labels.failed
    }
    return monarchString(override, MonarchAiToolApprovalLifecycle.outcomeText(outcome))
}

/** The line that explains an outcome nobody decided, or `null`: the app's, else the built-in one. */
@Composable
private fun aiToolApprovalOutcomeDetail(outcome: AiToolApprovalOutcome, labels: MonarchAiToolApprovalLabels): String? {
    val ended = MonarchAiToolApprovalLifecycle.ended(outcome) ?: return null
    val text = labels.outcomeDetail?.invoke(ended)
        ?: MonarchAiToolApprovalLifecycle.outcomeDetail(outcome)?.let { stringResource(it) }
    return text?.takeIf { it.isNotEmpty() }
}

/** What the status live region says: that the request expired, else the last countdown moment. */
@Composable
private fun aiToolApprovalStatus(
    state: AiToolApprovalState,
    shown: AiToolApprovalOutcome?,
    labels: MonarchAiToolApprovalLabels,
): String? {
    val mark = state.announcedAt.value?.takeIf { shown == null }
    val custom = labels.expiresSoon
    return when {
        state.decision.value == AiToolApprovalDecision.Expired -> {
            val expired = aiToolApprovalOutcomeText(AiToolApprovalOutcome.Expired, labels)
            aiToolApprovalOutcomeDetail(AiToolApprovalOutcome.Expired, labels)?.let { detail ->
                stringResource(R.string.monarch_aitoolapproval_expired_announcement, expired, detail)
            } ?: expired
        }
        mark == null -> null
        custom != null -> custom(mark)
        mark >= SecondsPerMinute -> stringResource(R.string.monarch_aitoolapproval_expires_soon_minute)
        else -> pluralStringResource(R.plurals.monarch_aitoolapproval_expires_soon_seconds, mark, mark)
    }
}

private const val SecondsPerMinute = 60
private const val TickMillis = 1000L

/** The consequence line: the app's, else the one of the risk, in the strong colour of the risk's tone. */
@Composable
private fun AiToolApprovalConsequence(
    consequence: String?,
    risk: MonarchAiToolCallRisk,
    labels: MonarchAiToolApprovalLabels,
) {
    val tokens = MonarchAiToolApprovalTokens
    val line = consequence ?: labels.consequence?.invoke(risk)
        ?: tokens.consequenceText(risk)?.let { stringResource(it) }
    if (line != null) {
        Text(
            text = line,
            style = MonarchTheme.typography.body,
            color = tokens.consequenceColor(risk, MonarchTheme.colors),
        )
    }
}

/**
 * The seconds left until the deadline while the card is [pending], or `null` without a deadline. When it reaches
 * zero the card can no longer be approved and the app is told once; on the way it notes the few moments that are
 * announced.
 */
@Composable
private fun aiToolApprovalDeadline(
    expiresAtMillis: Long?,
    pending: Boolean,
    state: AiToolApprovalState,
    onExpire: (() -> Unit)?,
): Long? {
    val expire by rememberUpdatedState(onExpire)
    val left = aiToolApprovalSecondsLeft(expiresAtMillis, running = pending)
    LaunchedEffect(left, pending) {
        if (left == null || !pending) return@LaunchedEffect
        if (left == 0L) {
            state.decision.value = AiToolApprovalDecision.Expired
            expire?.invoke()
        } else {
            MonarchAiToolApprovalLifecycle.announceMark(left)?.let { state.announcedAt.value = it }
        }
    }
    return left
}

/** The clock of the countdown, so tests move time without waiting. */
internal val LocalAiToolApprovalClock = staticCompositionLocalOf<() -> Long> { System::currentTimeMillis }

/** Whole seconds until [deadline] (0 once passed, `null` without one), read every second while [running]. */
@Composable
private fun aiToolApprovalSecondsLeft(deadline: Long?, running: Boolean): Long? {
    val lifecycle = MonarchAiToolApprovalLifecycle
    val clock = LocalAiToolApprovalClock.current
    var left by remember(deadline) { mutableStateOf(deadline?.let { lifecycle.secondsLeft(it, clock()) }) }
    LaunchedEffect(deadline, running) {
        if (deadline == null || !running) return@LaunchedEffect
        while (true) {
            val next = MonarchAiToolApprovalLifecycle.secondsLeft(deadline, clock())
            left = next
            if (next == 0L) break
            delay(TickMillis)
        }
    }
    return left
}

/** The countdown line: the clock and "Expires in 0:42". It is not a live region: TalkBack reads it on focus only. */
@Composable
private fun AiToolApprovalExpiry(left: Long, labels: MonarchAiToolApprovalLabels) {
    val tokens = MonarchAiToolApprovalTokens
    val time = labels.timeLeft?.invoke(left) ?: MonarchAiToolApprovalLifecycle.timeLeft(left)
    val color = MonarchAiToolApprovalLifecycle.expiryColor(left, MonarchTheme.colors)
    Row(
        horizontalArrangement = Arrangement.spacedBy(tokens.InnerGap),
        verticalAlignment = Alignment.CenterVertically,
    ) {
        CompositionLocalProvider(LocalContentColor provides color) { MonarchDefaultIcons.Clock() }
        Text(
            text = labels.expiresIn?.invoke(time)
                ?: stringResource(R.string.monarch_aitoolapproval_expires_in, time),
            style = MonarchTheme.typography.caption,
            color = color,
        )
    }
}

/** The outcome with its mark. */
@Composable
private fun AiToolApprovalOutcomeLine(outcome: AiToolApprovalOutcome, labels: MonarchAiToolApprovalLabels) {
    val tokens = MonarchAiToolApprovalTokens
    val color = tokens.outcomeColor(outcome, MonarchTheme.colors)
    Row(
        modifier = Modifier.semantics(mergeDescendants = true) { liveRegion = LiveRegionMode.Polite },
        horizontalArrangement = Arrangement.spacedBy(tokens.InnerGap),
        verticalAlignment = Alignment.CenterVertically,
    ) {
        CompositionLocalProvider(LocalContentColor provides color) {
            when (outcome) {
                AiToolApprovalOutcome.Approved -> MonarchDefaultIcons.Check()
                AiToolApprovalOutcome.Denied -> MonarchDefaultIcons.Close()
                AiToolApprovalOutcome.Expired, AiToolApprovalOutcome.TimedOut -> MonarchDefaultIcons.Clock()
                AiToolApprovalOutcome.Failed -> MonarchDefaultIcons.Error()
                AiToolApprovalOutcome.Cancelled -> MonarchDefaultIcons.Dash()
            }
        }
        Text(
            text = aiToolApprovalOutcomeText(outcome, labels),
            style = MonarchTheme.typography.label,
            color = color,
        )
    }
}

/** For an approval nobody decided: the line that explains it, and Ask again. */
@Composable
private fun AiToolApprovalUnanswered(
    outcome: AiToolApprovalOutcome,
    labels: MonarchAiToolApprovalLabels,
    error: String?,
    onAskAgain: (() -> Unit)?,
) {
    val colors = MonarchTheme.colors
    val unanswered = outcome == AiToolApprovalOutcome.Expired ||
        outcome == AiToolApprovalOutcome.TimedOut ||
        outcome == AiToolApprovalOutcome.Failed
    if (!unanswered) return
    aiToolApprovalOutcomeDetail(outcome, labels)?.let { detail ->
        Text(text = detail, style = MonarchTheme.typography.caption, color = colors.textMuted)
    }
    // What the service said about a decision that could not be carried out.
    if (outcome == AiToolApprovalOutcome.Failed && !error.isNullOrBlank()) {
        Text(text = error, style = MonarchTheme.typography.caption, color = colors.textMuted)
    }
    if (onAskAgain != null) {
        MonarchButton(
            text = monarchString(labels.askAgain, R.string.monarch_aitoolapproval_ask_again),
            onClick = onAskAgain,
            size = MonarchButtonSize.Sm,
        )
    }
}
