package dev.monarchui.components.intelligence.aiplan

import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.ExperimentalLayoutApi
import androidx.compose.foundation.layout.FlowRow
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.size
import androidx.compose.material3.CircularProgressIndicator
import androidx.compose.material3.LocalContentColor
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.CompositionLocalProvider
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.runtime.staticCompositionLocalOf
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.res.stringResource
import androidx.compose.ui.semantics.semantics
import dev.monarchui.R
import dev.monarchui.components.actions.button.MonarchButton
import dev.monarchui.components.actions.button.MonarchButtonSize
import dev.monarchui.components.actions.button.MonarchButtonVariant
import dev.monarchui.components.intelligence.aiconversation.MonarchAiPlanStep
import dev.monarchui.internal.MonarchAnnouncer
import dev.monarchui.internal.MonarchDefaultIcons
import dev.monarchui.internal.monarchString
import dev.monarchui.theme.MonarchTheme
import kotlinx.coroutines.delay

/** The clock of a running plan, so tests move time without waiting. */
internal val LocalAiPlanClock = staticCompositionLocalOf<() -> Long> { System::currentTimeMillis }

/** What the person can do with a running plan. */
internal class AiPlanRunActions(
    val onPause: (() -> Unit)?,
    val onResume: (() -> Unit)?,
    val onStop: (() -> Unit)?,
    val onApproveStep: ((MonarchAiPlanStep) -> Unit)?,
    val onRejectStep: ((MonarchAiPlanStep) -> Unit)?,
)

/**
 * The time now, read once the plan is shown and then every second while it is [ticking]; `null` until read, and
 * when no step has a start time. The service has another clock, so nothing is assumed before the first read.
 */
@Composable
internal fun aiPlanNow(hasTimes: Boolean, ticking: Boolean): Long? {
    val clock = LocalAiPlanClock.current
    var now by remember { mutableStateOf<Long?>(null) }
    LaunchedEffect(hasTimes, ticking) {
        if (!hasTimes) return@LaunchedEffect
        now = clock()
        while (ticking) {
            delay(MonarchAiPlanRunLogic.TICK_MILLIS)
            now = clock()
        }
    }
    return now.takeIf { hasTimes }
}

/** A time as the plan writes it: the app's form, else `m:ss`. */
internal fun aiPlanElapsed(millis: Long, labels: MonarchAiPlanLabels): String =
    labels.elapsed?.invoke(millis) ?: MonarchAiPlanRunLogic.elapsed(millis)

/** The words of a run state: the app's, else the built-in ones. */
@Composable
internal fun aiPlanRunText(run: MonarchAiPlanRun, labels: MonarchAiPlanLabels): String =
    labels.runState?.invoke(run) ?: stringResource(MonarchAiPlanRunLogic.text(run))

/**
 * Says once that the run needs the person, was paused or was stopped. Never when the card first appears, and
 * never the clocks.
 */
@Composable
internal fun AiPlanRunAnnouncements(
    run: MonarchAiPlanRun,
    waiting: MonarchAiPlanStep?,
    announcer: MonarchAnnouncer,
    labels: MonarchAiPlanLabels,
) {
    val state = aiPlanRunText(run, labels)
    val waitingFor = waiting?.let {
        labels.waitingFor?.invoke(it.label) ?: stringResource(R.string.monarch_aiplan_waiting_for, it.label)
    }
    var last by remember { mutableStateOf(run to waiting?.id) }
    LaunchedEffect(run, waiting?.id) {
        val now = run to waiting?.id
        if (now == last) return@LaunchedEffect
        last = now
        when {
            run == MonarchAiPlanRun.Waiting && waitingFor != null -> announcer.announce(waitingFor)
            run == MonarchAiPlanRun.Paused || run == MonarchAiPlanRun.Stopped -> announcer.announce(state)
            else -> Unit
        }
    }
}

/**
 * The run of an approved plan: its state as an icon and words, where it is ("Step 2 of 4"), the time so far, and
 * Pause or Resume and Stop until it has ended.
 */
@OptIn(ExperimentalLayoutApi::class)
@Composable
internal fun AiPlanRunBar(
    run: MonarchAiPlanRun,
    steps: List<MonarchAiPlanStep>,
    totalMillis: Long?,
    actions: AiPlanRunActions,
    labels: MonarchAiPlanLabels,
) {
    val tokens = MonarchAiPlanTokens
    val colors = MonarchTheme.colors
    val color = MonarchAiPlanRunLogic.color(run, colors)
    val caption = MonarchTheme.typography.caption
    Column(verticalArrangement = Arrangement.spacedBy(tokens.RowGap)) {
        FlowRow(
            modifier = Modifier.semantics(mergeDescendants = true) {},
            horizontalArrangement = Arrangement.spacedBy(tokens.RowGap),
            itemVerticalAlignment = Alignment.CenterVertically,
        ) {
            CompositionLocalProvider(LocalContentColor provides color) {
                when (run) {
                    MonarchAiPlanRun.Running -> CircularProgressIndicator(
                        modifier = Modifier.size(tokens.Spinner),
                        color = color,
                        strokeWidth = tokens.FieldBorder * 2,
                    )
                    MonarchAiPlanRun.Waiting -> MonarchDefaultIcons.Warning()
                    MonarchAiPlanRun.Paused -> MonarchDefaultIcons.Clock()
                    MonarchAiPlanRun.Stopped -> MonarchDefaultIcons.Dash()
                    MonarchAiPlanRun.Done -> MonarchDefaultIcons.Check()
                    MonarchAiPlanRun.Failed -> MonarchDefaultIcons.Error()
                }
            }
            Text(text = aiPlanRunText(run, labels), style = MonarchTheme.typography.label, color = color)
            if (steps.isNotEmpty() && !run.hasEnded) {
                val position = MonarchAiPlanRunLogic.position(steps)
                Text(
                    text = labels.progress?.invoke(position, steps.size)
                        ?: stringResource(R.string.monarch_aiplan_progress, position, steps.size),
                    style = caption,
                    color = colors.textMuted,
                )
            }
            // Not a live region: the clock is read on focus, never every second.
            if (totalMillis != null) {
                Text(text = aiPlanElapsed(totalMillis, labels), style = caption, color = colors.textMuted)
            }
        }
        if (!run.hasEnded) AiPlanRunButtons(run, actions, labels)
    }
}

@OptIn(ExperimentalLayoutApi::class)
@Composable
private fun AiPlanRunButtons(run: MonarchAiPlanRun, actions: AiPlanRunActions, labels: MonarchAiPlanLabels) {
    val tokens = MonarchAiPlanTokens
    val paused = run == MonarchAiPlanRun.Paused
    val toggle = if (paused) actions.onResume else actions.onPause
    if (toggle == null && actions.onStop == null) return
    FlowRow(
        horizontalArrangement = Arrangement.spacedBy(tokens.RowGap),
        verticalArrangement = Arrangement.spacedBy(tokens.RowGap),
    ) {
        if (toggle != null) {
            MonarchButton(
                text = if (paused) {
                    monarchString(labels.resume, R.string.monarch_aiplan_resume)
                } else {
                    monarchString(labels.pause, R.string.monarch_aiplan_pause)
                },
                onClick = toggle,
                size = MonarchButtonSize.Sm,
            )
        }
        actions.onStop?.let { stop ->
            MonarchButton(
                text = monarchString(labels.stop, R.string.monarch_aiplan_stop),
                onClick = stop,
                size = MonarchButtonSize.Sm,
            )
        }
    }
}

/** The gate of a step that waits for the person: "Needs your go-ahead", Skip this step and Continue. */
@OptIn(ExperimentalLayoutApi::class)
@Composable
internal fun AiPlanStepGate(step: MonarchAiPlanStep, actions: AiPlanRunActions, labels: MonarchAiPlanLabels) {
    val tokens = MonarchAiPlanTokens
    val colors = MonarchTheme.colors
    Column(verticalArrangement = Arrangement.spacedBy(tokens.RowGap)) {
        Row(
            horizontalArrangement = Arrangement.spacedBy(tokens.HeaderGap),
            verticalAlignment = Alignment.CenterVertically,
        ) {
            CompositionLocalProvider(LocalContentColor provides colors.warningStrong) { MonarchDefaultIcons.Warning() }
            Text(
                text = monarchString(labels.stepWaiting, R.string.monarch_aiplan_step_waiting),
                style = MonarchTheme.typography.caption,
                color = colors.warningStrong,
            )
        }
        FlowRow(
            horizontalArrangement = Arrangement.spacedBy(tokens.RowGap),
            verticalArrangement = Arrangement.spacedBy(tokens.RowGap),
        ) {
            actions.onRejectStep?.let { reject ->
                MonarchButton(
                    text = monarchString(labels.rejectStep, R.string.monarch_aiplan_reject_step),
                    onClick = { reject(step) },
                    size = MonarchButtonSize.Sm,
                )
            }
            actions.onApproveStep?.let { approve ->
                MonarchButton(
                    text = monarchString(labels.approveStep, R.string.monarch_aiplan_approve_step),
                    onClick = { approve(step) },
                    variant = MonarchButtonVariant.Primary,
                    size = MonarchButtonSize.Sm,
                )
            }
        }
    }
}
