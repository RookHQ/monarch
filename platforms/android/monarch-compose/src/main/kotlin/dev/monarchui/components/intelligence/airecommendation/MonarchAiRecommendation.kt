@file:OptIn(ExperimentalMonarchApi::class)

package dev.monarchui.components.intelligence.airecommendation

import androidx.compose.foundation.background
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.ColumnScope
import androidx.compose.foundation.layout.FlowRow
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.width
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.saveable.rememberSaveable
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.res.stringResource
import androidx.compose.ui.semantics.LiveRegionMode
import androidx.compose.ui.semantics.clearAndSetSemantics
import androidx.compose.ui.semantics.heading
import androidx.compose.ui.semantics.isTraversalGroup
import androidx.compose.ui.semantics.liveRegion
import androidx.compose.ui.semantics.semantics
import androidx.compose.ui.semantics.stateDescription
import dev.monarchui.ExperimentalMonarchApi
import dev.monarchui.R
import dev.monarchui.components.actions.button.MonarchButton
import dev.monarchui.components.actions.button.MonarchButtonSize
import dev.monarchui.components.actions.button.MonarchButtonVariant
import dev.monarchui.components.datadisplay.card.MonarchCard
import dev.monarchui.components.forms.radiogroup.MonarchRadioGroup
import dev.monarchui.components.forms.radiorow.MonarchRadioRow
import dev.monarchui.components.intelligence.aiconfidencemeter.MonarchAiConfidenceLevel
import dev.monarchui.foundation.icon.MonarchIcon
import dev.monarchui.foundation.icon.MonarchIconSize
import dev.monarchui.internal.MonarchGlyphs
import dev.monarchui.internal.monarchString
import dev.monarchui.theme.MonarchTheme

/**
 * One suggestion from the assistant with its reason, how sure it is in words,
 * and other options on request, in a `MonarchCard`. Nothing happens until the
 * person accepts; they can pick another option first or dismiss it. Afterwards
 * the card is a quiet record of what they chose.
 *
 * @param title the suggestion as a question or short statement.
 * @param onAccept called with the id of the chosen option, or `null` when [option] is not set.
 * @param modifier the modifier of the card.
 * @param reason why, in a sentence or two.
 * @param confidence how sure the assistant is, shown in words; `null` when it is not known.
 * @param confidenceReason what the confidence rests on, shown after it.
 * @param option the suggested option; with [alternatives] it is the first choice.
 * @param alternatives other options the person can take instead, shown on request.
 * @param onDismiss shows Dismiss.
 * @param decision the decision when the app controls it; `null` lets the card remember its own.
 * @param acceptedOption the accepted option's id, when the app controls [decision].
 * @param initiallyOpen whether the alternatives are open at first.
 * @param labels replacements for the built-in strings.
 */
@ExperimentalMonarchApi
@Composable
public fun MonarchAiRecommendation(
    title: String,
    onAccept: (optionId: String?) -> Unit,
    modifier: Modifier = Modifier,
    reason: String? = null,
    confidence: MonarchAiConfidenceLevel? = null,
    confidenceReason: String? = null,
    option: MonarchAiRecommendationOption? = null,
    alternatives: List<MonarchAiRecommendationOption> = emptyList(),
    onDismiss: (() -> Unit)? = null,
    decision: MonarchAiRecommendationDecision? = null,
    acceptedOption: String? = null,
    initiallyOpen: Boolean = false,
    labels: MonarchAiRecommendationLabels = MonarchAiRecommendationLabels(),
) {
    var own by rememberSaveable(title) { mutableStateOf(MonarchAiRecommendationDecision.Pending) }
    var open by rememberSaveable(title) { mutableStateOf(initiallyOpen) }
    var picked by rememberSaveable(title) { mutableStateOf<String?>(null) }
    val current = decision ?: own
    val all = listOfNotNull(option) + alternatives
    val chosen = picked ?: option?.id
    MonarchCard(modifier = modifier.semantics { isTraversalGroup = true }) {
        Column(
            modifier = Modifier.fillMaxWidth(),
            verticalArrangement = Arrangement.spacedBy(MonarchAiRecommendationTokens.SectionGap),
        ) {
            Heading(title, reason)
            if (current == MonarchAiRecommendationDecision.Pending) {
                if (open && alternatives.isNotEmpty()) {
                    Options(all, chosen, option?.id, labels) { picked = it }
                }
                if (confidence != null) Confidence(confidence, confidenceReason, labels)
                Actions(
                    labels = labels,
                    open = open,
                    canAccept = option != null || alternatives.isEmpty() || chosen != null,
                    onToggle = if (alternatives.isEmpty()) null else ({ open = !open }),
                    onDismiss = onDismiss?.let { dismiss ->
                        {
                            if (decision == null) own = MonarchAiRecommendationDecision.Dismissed
                            dismiss()
                        }
                    },
                    onAccept = {
                        if (decision == null) own = MonarchAiRecommendationDecision.Accepted
                        onAccept(chosen)
                    },
                )
            } else {
                Outcome(current, all.firstOrNull { it.id == (acceptedOption ?: chosen) }?.label, labels)
            }
        }
    }
}

@Composable
private fun Heading(title: String, reason: String?) {
    Column(verticalArrangement = Arrangement.spacedBy(MonarchAiRecommendationTokens.TextGap)) {
        Text(
            text = title,
            modifier = Modifier.semantics { heading() },
            style = MonarchTheme.typography.bodyStrong,
            color = MonarchTheme.colors.textDefault,
        )
        if (reason != null) {
            Text(text = reason, style = MonarchTheme.typography.body, color = MonarchTheme.colors.textMuted)
        }
    }
}

@Composable
private fun Options(
    all: List<MonarchAiRecommendationOption>,
    chosen: String?,
    suggestedId: String?,
    labels: MonarchAiRecommendationLabels,
    onPick: (String) -> Unit,
) {
    val suggested = monarchString(labels.suggested, R.string.monarch_airecommendation_suggested)
    val name = monarchString(labels.options, R.string.monarch_airecommendation_options)
    MonarchRadioGroup(modifier = Modifier.semantics { stateDescription = name }) {
        all.forEach { item ->
            val description = if (item.id == suggestedId) {
                listOfNotNull(suggested, item.description).joinToString(" · ")
            } else {
                item.description
            }
            MonarchRadioRow(
                selected = item.id == chosen,
                onClick = { onPick(item.id) },
                label = item.label,
                description = description,
            )
        }
    }
}

@Composable
private fun Confidence(level: MonarchAiConfidenceLevel, basis: String?, labels: MonarchAiRecommendationLabels) {
    val words = labels.confidence?.invoke(level) ?: stringResource(
        when (level) {
            MonarchAiConfidenceLevel.Low -> R.string.monarch_airecommendation_low
            MonarchAiConfidenceLevel.Medium -> R.string.monarch_airecommendation_medium
            MonarchAiConfidenceLevel.High -> R.string.monarch_airecommendation_high
        },
    )
    Row(
        modifier = Modifier.semantics(mergeDescendants = true) {},
        horizontalArrangement = Arrangement.spacedBy(MonarchAiRecommendationTokens.ActionGap),
        verticalAlignment = Alignment.CenterVertically,
    ) {
        Row(
            modifier = Modifier.clearAndSetSemantics {},
            horizontalArrangement = Arrangement.spacedBy(MonarchAiRecommendationTokens.BarGap),
            verticalAlignment = Alignment.Bottom,
        ) {
            repeat(MonarchAiRecommendationTokens.BARS) { index ->
                Box(
                    Modifier
                        .width(MonarchAiRecommendationTokens.BarWidth)
                        .height(MonarchAiRecommendationTokens.BarStep * (index + 2))
                        .background(
                            MonarchAiRecommendationTokens.barColor(
                                index < MonarchAiRecommendationTokens.filled(level),
                                MonarchTheme.colors,
                            ),
                            MonarchTheme.shapes.full,
                        ),
                )
            }
        }
        Text(
            text = if (basis == null) words else "$words · $basis",
            style = MonarchTheme.typography.caption,
            color = MonarchTheme.colors.textMuted,
        )
    }
}

@Composable
private fun ColumnScope.Actions(
    labels: MonarchAiRecommendationLabels,
    open: Boolean,
    canAccept: Boolean,
    onToggle: (() -> Unit)?,
    onDismiss: (() -> Unit)?,
    onAccept: () -> Unit,
) {
    FlowRow(
        modifier = Modifier.align(Alignment.End),
        horizontalArrangement = Arrangement.spacedBy(MonarchAiRecommendationTokens.ActionGap, Alignment.End),
        itemVerticalAlignment = Alignment.CenterVertically,
    ) {
        if (onDismiss != null) {
            MonarchButton(
                text = monarchString(labels.dismiss, R.string.monarch_airecommendation_dismiss),
                onClick = onDismiss,
                variant = MonarchButtonVariant.Ghost,
                size = MonarchButtonSize.Sm,
            )
        }
        if (onToggle != null) {
            val state = stringResource(
                if (open) R.string.monarch_airecommendation_open else R.string.monarch_airecommendation_closed,
            )
            MonarchButton(
                text = monarchString(labels.alternatives, R.string.monarch_airecommendation_alternatives),
                onClick = onToggle,
                modifier = Modifier.semantics { stateDescription = state },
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
        MonarchButton(
            text = monarchString(labels.accept, R.string.monarch_airecommendation_accept),
            onClick = onAccept,
            variant = MonarchButtonVariant.Primary,
            size = MonarchButtonSize.Sm,
            enabled = canAccept,
        )
    }
}

@Composable
private fun Outcome(
    decision: MonarchAiRecommendationDecision,
    taken: String?,
    labels: MonarchAiRecommendationLabels,
) {
    val accepted = decision == MonarchAiRecommendationDecision.Accepted
    val word = if (accepted) {
        monarchString(labels.accepted, R.string.monarch_airecommendation_accepted)
    } else {
        monarchString(labels.dismissed, R.string.monarch_airecommendation_dismissed)
    }
    val text = when {
        !accepted || taken == null -> word
        else -> labels.acceptedOption?.invoke(taken)
            ?: stringResource(R.string.monarch_airecommendation_accepted_option, taken)
    }
    Row(
        modifier = Modifier.fillMaxWidth().semantics(mergeDescendants = true) { liveRegion = LiveRegionMode.Polite },
        horizontalArrangement = Arrangement.spacedBy(MonarchAiRecommendationTokens.ActionGap),
        verticalAlignment = Alignment.CenterVertically,
    ) {
        MonarchIcon(
            if (accepted) MonarchGlyphs.Check else MonarchGlyphs.Remove,
            contentDescription = null,
            size = MonarchIconSize.Sm,
            tint = if (accepted) MonarchTheme.colors.successStrong else MonarchTheme.colors.textMuted,
        )
        Text(text = text, style = MonarchTheme.typography.label, color = MonarchTheme.colors.textDefault)
    }
}
