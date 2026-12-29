@file:OptIn(ExperimentalMonarchApi::class)

package dev.monarchui.components.intelligence.aiflow

import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.saveable.rememberSaveable
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.platform.LocalResources
import androidx.compose.ui.semantics.contentDescription
import androidx.compose.ui.semantics.isTraversalGroup
import androidx.compose.ui.semantics.semantics
import dev.monarchui.ExperimentalMonarchApi
import dev.monarchui.components.actions.button.MonarchButton
import dev.monarchui.components.actions.button.MonarchButtonSize
import dev.monarchui.components.actions.button.MonarchButtonVariant
import dev.monarchui.components.datadisplay.card.MonarchCard
import dev.monarchui.components.feedback.inlineerrorretry.MonarchInlineErrorRetry
import dev.monarchui.components.feedback.skeleton.MonarchSkeleton
import dev.monarchui.components.feedback.skeleton.MonarchSkeletonShape
import dev.monarchui.internal.MonarchAnnouncerNode
import dev.monarchui.internal.rememberMonarchAnnouncer
import dev.monarchui.theme.MonarchTheme

/**
 * An automation drawn as a flow in one column: a trigger, then actions and
 * conditions with two branches, in the order they run. A step opens in place,
 * can be added after any other, moved up or down, and removed with undo. While
 * [run] is given it shows how each step went, in words.
 *
 * @param value the automation, the same value MonarchAiAutomationSentence reads.
 * @param catalog the triggers, actions and condition fields the app offers.
 * @param onValueChange called after every edit; `null` makes the flow read-only.
 * @param modifier the modifier of the component.
 * @param run how each step went, by step id; while given, nothing can be edited.
 * @param readOnly shows the flow without any way to change it.
 * @param initiallySelectedId the step whose details start open.
 * @param onSelectedChange called when a step is opened or closed.
 * @param detail more to show in an open step, given its id.
 * @param loading the automation is on its way: shows placeholders.
 * @param error why it could not be loaded.
 * @param onRetry shows Try again with the error.
 * @param createId makes the id of a new step; `null` generates one.
 * @param labels replacements for the built-in strings.
 */
@ExperimentalMonarchApi
@Composable
@Suppress("CyclomaticComplexMethod") // One state machine; its parts are separate composables.
public fun MonarchAiFlow(
    value: MonarchAiAutomation,
    catalog: MonarchAiAutomationCatalog,
    onValueChange: ((MonarchAiAutomation) -> Unit)?,
    modifier: Modifier = Modifier,
    run: Map<String, MonarchAiAutomationStepRun>? = null,
    readOnly: Boolean = false,
    initiallySelectedId: String? = null,
    onSelectedChange: ((String?) -> Unit)? = null,
    detail: (@Composable (stepId: String) -> Unit)? = null,
    loading: Boolean = false,
    error: String? = null,
    onRetry: (() -> Unit)? = null,
    createId: (() -> String)? = null,
    labels: MonarchAiFlowLabels = MonarchAiFlowLabels(),
) {
    val resources = LocalResources.current
    val words = remember(labels, resources) { AiFlowWords(labels, resources) }
    val announcer = rememberMonarchAnnouncer()
    var selected by rememberSaveable { mutableStateOf(initiallySelectedId) }
    var undo by remember { mutableStateOf<AiFlowUndo?>(null) }
    val editable = onValueChange != null && !readOnly && run == null

    AiFlowRunNews(announcer, value, catalog, run, words)

    val scope = AiFlowScope(
        value = value,
        catalog = catalog,
        words = words,
        run = run,
        editable = editable,
        selected = selected,
        problems = monarchAiAutomationProblems(value, catalog),
        detail = detail,
        onSelect = {
            selected = it
            onSelectedChange?.invoke(it)
        },
        onChange = { onValueChange?.invoke(it) },
        createId = { createId?.invoke() ?: AiAutomationTree.freshId(value) },
        announce = announcer::announce,
        onRemoved = { after, text -> undo = AiFlowUndo(value, after, text) },
    )

    Column(
        modifier = modifier.fillMaxWidth().semantics {
            contentDescription = words.label
            isTraversalGroup = true
        },
        horizontalAlignment = Alignment.CenterHorizontally,
    ) {
        when {
            loading -> Loading(words)
            error != null -> Failed(error.ifEmpty { words.failed }, words, onRetry)
            else -> {
                AiFlowTrigger(scope)
                AiFlowList(scope, value.steps, parent = null, then = true)
            }
        }
        undo?.takeIf { it.after == value }?.let { last ->
            Row(verticalAlignment = Alignment.CenterVertically) {
                Text(
                    text = last.text,
                    style = MonarchTheme.typography.body,
                    color = MonarchTheme.colors.textDefault,
                )
                MonarchButton(
                    text = words.undo,
                    onClick = {
                        undo = null
                        onValueChange?.invoke(last.before)
                        announcer.announce(words.restored)
                    },
                    variant = MonarchButtonVariant.Ghost,
                    size = MonarchButtonSize.Sm,
                )
            }
        }
        MonarchAnnouncerNode(announcer)
    }
}

/** The automation before the last removal. */
internal data class AiFlowUndo(val before: MonarchAiAutomation, val after: MonarchAiAutomation, val text: String)

/** Says each step of a run as it moves on. */
@Composable
private fun AiFlowRunNews(
    announcer: dev.monarchui.internal.MonarchAnnouncer,
    value: MonarchAiAutomation,
    catalog: MonarchAiAutomationCatalog,
    run: Map<String, MonarchAiAutomationStepRun>?,
    words: AiFlowWords,
) {
    var before by remember { mutableStateOf(run) }
    LaunchedEffect(run) {
        if (run != null && run != before) {
            val steps = listOfNotNull(value.trigger?.let { it.id to AiAutomationTree.trigger(catalog, it.type) }) +
                AiAutomationTree.all(value.steps).map { step ->
                    val block = (step as? MonarchAiAutomationStep.Action)
                        ?.let { AiAutomationTree.action(catalog, it.type) }
                    step.id to block
                }
            val news = steps.mapNotNull { (id, block) ->
                val now = run[id]
                if (now == null || now.state == before?.get(id)?.state || now.state.isQuiet()) return@mapNotNull null
                val why = now.detail?.takeIf { now.state == MonarchAiAutomationStepRun.State.Failed }
                listOfNotNull("${block?.label ?: words.condition}: ${words.state(now.state)}", why).joinToString(". ")
            }
            if (news.isNotEmpty()) announcer.announce(news.joinToString(". "))
        }
        before = run
    }
}

private fun MonarchAiAutomationStepRun.State.isQuiet(): Boolean =
    this == MonarchAiAutomationStepRun.State.Waiting || this == MonarchAiAutomationStepRun.State.Skipped

@Composable
private fun Failed(message: String, words: AiFlowWords, onRetry: (() -> Unit)?) {
    if (onRetry != null) {
        MonarchInlineErrorRetry(message = message, onRetry = onRetry, retryLabel = words.retry)
    } else {
        Text(text = message, style = MonarchTheme.typography.body, color = MonarchTheme.colors.textDefault)
    }
}

@Composable
private fun Loading(words: AiFlowWords) {
    Column(
        modifier = Modifier.semantics { contentDescription = words.loading },
        verticalArrangement = Arrangement.spacedBy(MonarchAiFlowTokens.Connector),
    ) {
        repeat(MonarchAiFlowTokens.PLACEHOLDERS) {
            MonarchCard {
                MonarchSkeleton(shape = MonarchSkeletonShape.Text, modifier = Modifier.fillMaxWidth())
            }
        }
    }
}
