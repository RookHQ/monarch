@file:OptIn(ExperimentalMonarchApi::class)

package dev.monarchui.components.intelligence.aiinsightdeck

import androidx.compose.foundation.gestures.detectHorizontalDragGestures
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.FlowRow
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.CompositionLocalProvider
import androidx.compose.runtime.getValue
import androidx.compose.runtime.key
import androidx.compose.runtime.mutableIntStateOf
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.rememberUpdatedState
import androidx.compose.runtime.saveable.rememberSaveable
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.input.key.Key
import androidx.compose.ui.input.key.KeyEvent
import androidx.compose.ui.input.key.KeyEventType
import androidx.compose.ui.input.key.key
import androidx.compose.ui.input.key.onKeyEvent
import androidx.compose.ui.input.key.type
import androidx.compose.ui.input.pointer.pointerInput
import androidx.compose.ui.platform.LocalLayoutDirection
import androidx.compose.ui.res.stringResource
import androidx.compose.ui.semantics.LiveRegionMode
import androidx.compose.ui.semantics.contentDescription
import androidx.compose.ui.semantics.heading
import androidx.compose.ui.semantics.isTraversalGroup
import androidx.compose.ui.semantics.liveRegion
import androidx.compose.ui.semantics.semantics
import androidx.compose.ui.semantics.stateDescription
import androidx.compose.ui.unit.Dp
import androidx.compose.ui.unit.LayoutDirection
import dev.monarchui.ExperimentalMonarchApi
import dev.monarchui.R
import dev.monarchui.components.actions.button.MonarchButton
import dev.monarchui.components.actions.button.MonarchButtonSize
import dev.monarchui.components.actions.button.MonarchButtonVariant
import dev.monarchui.components.actions.iconbutton.MonarchIconButton
import dev.monarchui.components.charts.deltaindicator.MonarchDeltaIndicator
import dev.monarchui.components.charts.linechart.MonarchLineChart
import dev.monarchui.components.datadisplay.card.MonarchCard
import dev.monarchui.components.feedback.inlineerrorretry.MonarchInlineErrorRetry
import dev.monarchui.components.feedback.skeleton.MonarchSkeleton
import dev.monarchui.components.feedback.skeleton.MonarchSkeletonShape
import dev.monarchui.components.intelligence.aisourcelist.MonarchAiSourceList
import dev.monarchui.components.intelligence.aisourcelist.MonarchAiSourceListItem
import dev.monarchui.foundation.icon.MonarchIcon
import dev.monarchui.foundation.icon.MonarchIconSize
import dev.monarchui.internal.LocalMonarchChartBare
import dev.monarchui.internal.MonarchGlyphs
import dev.monarchui.internal.monarchString
import dev.monarchui.theme.MonarchTheme

/**
 * Several insights in one card, one at a time. Each is a sentence with its key
 * figures, a small chart and one question to ask next. Turn the page with the
 * buttons, the arrow keys of a keyboard or a sideways swipe on the sentence;
 * after the last comes the first. The chart is a `MonarchLineChart`, so each
 * point can be read in words or the whole chart viewed as a table. The reason
 * and its sources open on request.
 *
 * @param insights the insights, most useful first. Remove one when [onDismiss] reports it.
 * @param modifier the modifier of the card.
 * @param index the page in view when the app controls it.
 * @param onIndexChange called with the page asked for.
 * @param onAsk asks the follow-up question; without it the question is not shown.
 * @param onDismiss dismisses the insight in view; without it there is no dismiss button.
 * @param onOpenSource opens a source; without it the list opens safe addresses itself.
 * @param status ready, loading or error.
 * @param onRetry loads the insights again after an error.
 * @param chartHeight the height of the chart.
 * @param labels replacements for the built-in strings.
 */
@ExperimentalMonarchApi
@Composable
public fun MonarchAiInsightDeck(
    insights: List<MonarchAiInsight>,
    modifier: Modifier = Modifier,
    index: Int? = null,
    onIndexChange: ((Int) -> Unit)? = null,
    onAsk: ((question: String, insight: MonarchAiInsight) -> Unit)? = null,
    onDismiss: ((MonarchAiInsight) -> Unit)? = null,
    onOpenSource: ((MonarchAiSourceListItem) -> Unit)? = null,
    status: MonarchAiInsightDeckStatus = MonarchAiInsightDeckStatus.Ready,
    onRetry: (() -> Unit)? = null,
    chartHeight: Dp = MonarchAiInsightDeckTokens.ChartHeight,
    labels: MonarchAiInsightDeckLabels = MonarchAiInsightDeckLabels(),
) {
    var own by rememberSaveable { mutableIntStateOf(0) }
    val count = insights.size
    val page = MonarchAiInsightDeckTokens.clamped(index ?: own, count)
    val insight = if (status == MonarchAiInsightDeckStatus.Ready) insights.getOrNull(page) else null
    val turn = rememberUpdatedState { by: Int ->
        if (count > 1) {
            val to = MonarchAiInsightDeckTokens.turned(page, by, count)
            if (index == null) own = to
            onIndexChange?.invoke(to)
        }
    }
    val forward = if (LocalLayoutDirection.current == LayoutDirection.Rtl) -1 else 1
    MonarchCard(
        modifier = modifier
            .semantics { isTraversalGroup = true }
            .onKeyEvent { event -> arrowKey(event, forward, count) { turn.value(it) } },
    ) {
        Column(
            modifier = Modifier.fillMaxWidth(),
            verticalArrangement = Arrangement.spacedBy(MonarchAiInsightDeckTokens.SectionGap),
        ) {
            Header(insight, page, count, labels, { turn.value(it) }, onDismiss)
            if (insight != null) {
                key(insight.id) {
                    val spoken = labels.announce?.invoke(page + 1, count)
                        ?: stringResource(R.string.monarch_aiinsightdeck_announce, page + 1, count)
                    Sentence(insight, spoken, forward) { turn.value(it) }
                    if (insight.figures.isNotEmpty()) Figures(insight.figures)
                    insight.chart?.let { Chart(it, chartHeight, labels) }
                    Footer(insight, labels, onAsk, onOpenSource)
                }
            } else {
                NoInsight(status, chartHeight, labels, onRetry)
            }
        }
    }
}

private fun arrowKey(event: KeyEvent, forward: Int, count: Int, onTurn: (Int) -> Unit): Boolean {
    val by = when (event.key) {
        Key.DirectionRight -> forward
        Key.DirectionLeft -> -forward
        else -> 0
    }
    val turns = by != 0 && event.type == KeyEventType.KeyDown && count > 1
    if (turns) onTurn(by)
    return turns
}

@Composable
private fun NoInsight(
    status: MonarchAiInsightDeckStatus,
    chartHeight: Dp,
    labels: MonarchAiInsightDeckLabels,
    onRetry: (() -> Unit)?,
) {
    when (status) {
        MonarchAiInsightDeckStatus.Loading -> Loading(chartHeight, labels)
        MonarchAiInsightDeckStatus.Error -> {
            val message = monarchString(labels.error, R.string.monarch_aiinsightdeck_error)
            if (onRetry != null) {
                MonarchInlineErrorRetry(
                    message = message,
                    onRetry = onRetry,
                    retryLabel = monarchString(labels.retry, R.string.monarch_aiinsightdeck_retry),
                )
            } else {
                Muted(message, Modifier.semantics { liveRegion = LiveRegionMode.Polite })
            }
        }
        MonarchAiInsightDeckStatus.Ready -> Muted(monarchString(labels.empty, R.string.monarch_aiinsightdeck_empty))
    }
}

@Composable
private fun Muted(text: String, modifier: Modifier = Modifier) {
    Text(text = text, modifier = modifier, style = MonarchTheme.typography.body, color = MonarchTheme.colors.textMuted)
}

@Composable
private fun Header(
    insight: MonarchAiInsight?,
    page: Int,
    count: Int,
    labels: MonarchAiInsightDeckLabels,
    onTurn: (Int) -> Unit,
    onDismiss: ((MonarchAiInsight) -> Unit)?,
) {
    Row(verticalAlignment = Alignment.CenterVertically) {
        Text(
            text = monarchString(labels.title, R.string.monarch_aiinsightdeck_title),
            modifier = Modifier.weight(1f).semantics { heading() },
            style = MonarchTheme.typography.subheading,
            color = MonarchTheme.colors.textDefault,
        )
        if (insight == null) return@Row
        if (count > 1) {
            Turn(labels.previous, R.string.monarch_aiinsightdeck_previous, false) { onTurn(-1) }
            Text(
                text = labels.position?.invoke(page + 1, count)
                    ?: stringResource(R.string.monarch_aiinsightdeck_position, page + 1, count),
                style = MonarchTheme.typography.caption,
                color = MonarchTheme.colors.textMuted,
            )
            Turn(labels.next, R.string.monarch_aiinsightdeck_next, true) { onTurn(1) }
        }
        if (onDismiss != null) {
            MonarchIconButton(
                label = monarchString(labels.dismiss, R.string.monarch_aiinsightdeck_dismiss),
                onClick = { onDismiss(insight) },
                size = MonarchButtonSize.Sm,
            ) {
                MonarchIcon(MonarchGlyphs.Close, contentDescription = null, size = MonarchIconSize.Sm)
            }
        }
    }
}

@Composable
private fun Turn(label: String?, default: Int, forward: Boolean, onClick: () -> Unit) {
    MonarchIconButton(label = monarchString(label, default), onClick = onClick, size = MonarchButtonSize.Sm) {
        MonarchIcon(
            if (forward) MonarchGlyphs.KeyboardArrowRight else MonarchGlyphs.KeyboardArrowLeft,
            contentDescription = null,
            size = MonarchIconSize.Sm,
        )
    }
}

/** The sentence: a swipe on it turns the page, and a change of page is announced with it. */
@Composable
private fun Sentence(insight: MonarchAiInsight, position: String, forward: Int, onTurn: (Int) -> Unit) {
    val turn by rememberUpdatedState(onTurn)
    Text(
        text = MonarchAiInsightDeckTokens.emphasised(insight.text, insight.highlights),
        modifier = Modifier
            .fillMaxWidth()
            .pointerInput(forward) {
                var travelled = 0f
                detectHorizontalDragGestures(
                    onDragStart = { travelled = 0f },
                    onDragEnd = {
                        if (kotlin.math.abs(travelled) >= MonarchAiInsightDeckTokens.Swipe.toPx()) {
                            turn(if (travelled < 0) forward else -forward)
                        }
                    },
                ) { change, amount ->
                    change.consume()
                    travelled += amount
                }
            }
            .semantics {
                contentDescription = "$position. ${insight.text}"
                liveRegion = LiveRegionMode.Polite
            },
        style = MonarchTheme.typography.body,
        color = MonarchTheme.colors.textDefault,
    )
}

@Composable
private fun Figures(figures: List<MonarchAiInsightFigure>) {
    FlowRow(
        horizontalArrangement = Arrangement.spacedBy(MonarchAiInsightDeckTokens.FigureGap),
        verticalArrangement = Arrangement.spacedBy(MonarchAiInsightDeckTokens.SectionGap),
    ) {
        figures.forEach { figure ->
            Column(
                modifier = Modifier.semantics(mergeDescendants = true) {},
                verticalArrangement = Arrangement.spacedBy(MonarchAiInsightDeckTokens.TextGap),
            ) {
                Text(
                    text = figure.label,
                    style = MonarchTheme.typography.caption,
                    color = MonarchTheme.colors.textMuted,
                )
                Text(
                    text = figure.value,
                    style = MonarchTheme.typography.heading,
                    color = MonarchTheme.colors.textDefault,
                )
                if (figure.change != null) {
                    MonarchDeltaIndicator(
                        value = figure.change,
                        comparison = figure.comparison,
                        goodDirection = figure.goodDirection,
                        formatValue = figure.changeText?.let { changeWriter(it) },
                    )
                }
            }
        }
    }
}

/** Writes the app's text for a change; zero stays zero so that only no change reads as flat. */
private fun changeWriter(text: String): (Double) -> String = { value -> if (value == 0.0) "0" else text }

@Composable
private fun Chart(chart: MonarchAiInsightChart, height: Dp, labels: MonarchAiInsightDeckLabels) {
    var active by remember { mutableStateOf<Int?>(null) }
    val noValue = monarchString(labels.noValue, R.string.monarch_aiinsightdeck_no_value)
    val from = chart.categories.firstOrNull().orEmpty()
    val to = chart.categories.lastOrNull().orEmpty()
    val at = active
    val description = if (at == null) {
        labels.period?.invoke(from, to) ?: stringResource(R.string.monarch_aiinsightdeck_period, from, to)
    } else {
        MonarchAiInsightDeckTokens.point(
            MonarchAiInsightDeckTokens.PointSource(
                chart.categories,
                chart.series.map { it.label to it.values },
                chart.formatValue ?: { value -> value.toBigDecimal().stripTrailingZeros().toPlainString() },
            ),
            at,
            noValue,
        )
    }
    CompositionLocalProvider(LocalMonarchChartBare provides true) {
        MonarchLineChart(
            title = chart.title,
            categories = chart.categories,
            series = chart.series,
            description = description,
            xTitle = chart.xTitle,
            variant = chart.variant,
            curve = chart.curve,
            activeIndex = active,
            onActiveIndexChange = { active = it },
            valueRange = chart.valueRange,
            includeZero = chart.includeZero,
            legendToggle = false,
            height = height,
            formatValue = chart.formatValue,
        )
    }
}

@Composable
private fun Footer(
    insight: MonarchAiInsight,
    labels: MonarchAiInsightDeckLabels,
    onAsk: ((String, MonarchAiInsight) -> Unit)?,
    onOpenSource: ((MonarchAiSourceListItem) -> Unit)?,
) {
    var open by rememberSaveable { mutableStateOf(false) }
    val question = insight.question?.takeIf { onAsk != null }
    val hasWhy = insight.reason != null || insight.sources.isNotEmpty()
    if (question != null || hasWhy) {
        FlowRow(
            horizontalArrangement = Arrangement.spacedBy(MonarchAiInsightDeckTokens.ActionGap),
            itemVerticalAlignment = Alignment.CenterVertically,
        ) {
            if (question != null) {
                MonarchButton(
                    text = question,
                    onClick = { onAsk?.invoke(question, insight) },
                    size = MonarchButtonSize.Sm,
                )
            }
            if (hasWhy) {
                val state = stringResource(
                    if (open) R.string.monarch_aiinsightdeck_open else R.string.monarch_aiinsightdeck_closed,
                )
                MonarchButton(
                    text = monarchString(labels.why, R.string.monarch_aiinsightdeck_why),
                    onClick = { open = !open },
                    modifier = Modifier.semantics { stateDescription = state },
                    variant = MonarchButtonVariant.Ghost,
                    size = MonarchButtonSize.Sm,
                    trailingIcon = {
                        MonarchIcon(
                            if (open) MonarchGlyphs.KeyboardArrowUp else MonarchGlyphs.KeyboardArrowDown,
                            contentDescription = null,
                            size = MonarchIconSize.Sm,
                        )
                    },
                )
            }
        }
    }
    if (open) {
        insight.reason?.let { Muted(it) }
        if (insight.sources.isNotEmpty()) {
            MonarchAiSourceList(items = insight.sources, numbered = false, onOpen = onOpenSource, plain = true)
        }
    }
}

@Composable
private fun Loading(chartHeight: Dp, labels: MonarchAiInsightDeckLabels) {
    val spoken = monarchString(labels.loading, R.string.monarch_aiinsightdeck_loading)
    Column(
        modifier = Modifier.fillMaxWidth().semantics(mergeDescendants = true) {
            contentDescription = spoken
            liveRegion = LiveRegionMode.Polite
        },
        verticalArrangement = Arrangement.spacedBy(MonarchAiInsightDeckTokens.ActionGap),
    ) {
        MonarchSkeleton(shape = MonarchSkeletonShape.Text)
        MonarchSkeleton(shape = MonarchSkeletonShape.Text)
        MonarchSkeleton(modifier = Modifier.height(chartHeight))
    }
}
