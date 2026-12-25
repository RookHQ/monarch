@file:OptIn(ExperimentalMonarchApi::class)

package dev.monarchui.components.intelligence.aiautomationsentence

import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.FlowRow
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.remember
import androidx.compose.runtime.rememberCoroutineScope
import androidx.compose.runtime.rememberUpdatedState
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.platform.LocalResources
import androidx.compose.ui.semantics.heading
import androidx.compose.ui.semantics.isTraversalGroup
import androidx.compose.ui.semantics.semantics
import dev.monarchui.ExperimentalMonarchApi
import dev.monarchui.components.actions.button.MonarchButton
import dev.monarchui.components.actions.button.MonarchButtonSize
import dev.monarchui.components.actions.button.MonarchButtonVariant
import dev.monarchui.components.datadisplay.card.MonarchCard
import dev.monarchui.components.intelligence.aiflow.AiFlowWords
import dev.monarchui.components.intelligence.aiflow.MonarchAiAutomation
import dev.monarchui.components.intelligence.aiflow.MonarchAiAutomationCatalog
import dev.monarchui.components.intelligence.aiflow.MonarchAiAutomationProblem
import dev.monarchui.components.intelligence.aiflow.MonarchAiFlowLabels
import dev.monarchui.components.intelligence.aiflow.monarchAiAutomationProblems
import dev.monarchui.components.layout.divider.MonarchDivider
import dev.monarchui.components.layout.divider.MonarchDividerVariant
import dev.monarchui.internal.MonarchAnnouncer
import dev.monarchui.internal.MonarchAnnouncerNode
import dev.monarchui.internal.MonarchGlyphs
import dev.monarchui.internal.rememberMonarchAnnouncer
import dev.monarchui.theme.MonarchTheme
import kotlinx.coroutines.CancellationException
import kotlinx.coroutines.CoroutineScope
import kotlinx.coroutines.launch

/**
 * An automation written as one sentence. Type to add a trigger, conditions and
 * actions from the suggestions under the field; every part opens to change it.
 * What is missing is marked in the sentence, the steps are listed once it is
 * complete, and it can be tested before it is turned on.
 *
 * @param value the automation, the same value MonarchAiFlow reads and returns.
 * @param catalog the triggers, actions and condition fields the app offers.
 * @param onValueChange called after every edit, and when it is turned on or off.
 * @param modifier the modifier of the card.
 * @param title the automation's name; `null` says "New automation".
 * @param onEnabledChange turns it on or off and shows the button; a thrown error leaves the state as it was.
 * @param onTest tries it without turning it on and shows Test; cancelled by Stop or an edit.
 * @param readOnly shows the sentence without any way to change it.
 * @param createId makes the id of a new step; `null` generates one.
 * @param labels replacements for the built-in strings.
 */
@ExperimentalMonarchApi
@Composable
@Suppress("CyclomaticComplexMethod") // One state machine; its parts are separate composables.
public fun MonarchAiAutomationSentence(
    value: MonarchAiAutomation,
    catalog: MonarchAiAutomationCatalog,
    onValueChange: (MonarchAiAutomation) -> Unit,
    modifier: Modifier = Modifier,
    title: String? = null,
    onEnabledChange: (suspend (enabled: Boolean, automation: MonarchAiAutomation) -> Unit)? = null,
    onTest: (suspend (MonarchAiAutomation) -> MonarchAiAutomationTestResult)? = null,
    readOnly: Boolean = false,
    createId: (() -> String)? = null,
    labels: MonarchAiAutomationSentenceLabels = MonarchAiAutomationSentenceLabels(),
) {
    val resources = LocalResources.current
    val flowWords = remember(resources) { AiFlowWords(MonarchAiFlowLabels(), resources) }
    val words = remember(labels, resources) { AiSentenceWords(labels, resources, flowWords.automation()) }
    val state = remember { AiSentenceState() }
    val announcer = rememberMonarchAnnouncer()
    val scope = rememberCoroutineScope()
    val latest by rememberUpdatedState(value)
    val edits = AiSentenceEdits(value, catalog, state, createId, onValueChange)
    val problems = monarchAiAutomationProblems(value, catalog)
    val pieces = AiSentenceModel.pieces(value, catalog, problems, words.vocabulary, state.tail, readOnly)
    val tags = pieces.filterIsInstance<AiSentencePiece.Tag>().map { it.tag }
    val missing = if (problems.isEmpty()) "" else words.missing(missingNames(problems, tags, words))
    val open = tags.firstOrNull { it.key == state.openTag } ?: state.openTag?.let {
        AiSentenceTag(it, words.vocabulary.something, missing = true)
    }

    /** True when it is complete. Otherwise says what is missing and opens it. */
    val ready = {
        if (problems.isNotEmpty()) {
            state.asked = true
            announcer.announce(missing)
            val first = problems.first()
            state.openTag = if (first.paramId != null) "${first.stepId}:${first.paramId}" else first.stepId
        }
        problems.isEmpty()
    }

    MonarchCard(modifier = modifier.fillMaxWidth().semantics { isTraversalGroup = true }) {
        Column(
            modifier = Modifier.fillMaxWidth(),
            verticalArrangement = Arrangement.spacedBy(MonarchAiAutomationSentenceTokens.SectionGap),
        ) {
            Header(title ?: words.title, value.enabled, words, state.canUndo && !readOnly) {
                state.undo()?.let {
                    onValueChange(it.copy(enabled = value.enabled))
                    announcer.announce(words.undone)
                }
            }
            AiSentenceLine(pieces, words.missingTag, if (readOnly) null else { tag -> state.openTag = tag.key })
            if (!readOnly && open != null) {
                MonarchDivider(variant = MonarchDividerVariant.Subtle)
                AiSentenceEditor(open, edits, words) { state.openTag = null }
            } else if (!readOnly) {
                Writing(edits, state, problems, words, announcer)
            }
            if (problems.isEmpty()) {
                MonarchDivider(variant = MonarchDividerVariant.Subtle)
                AiSentenceSummary(edits, words, state.result?.steps.orEmpty()) { flowWords.state(it) }
            }
            if (!readOnly && (onTest != null || onEnabledChange != null)) {
                MonarchDivider(variant = MonarchDividerVariant.Subtle)
                Note(state, missing.takeIf { state.asked || value.enabled }.orEmpty(), words)
                Actions(
                    state = state,
                    enabled = value.enabled,
                    words = words,
                    onTest = onTest?.let { test ->
                        { if (ready()) runTest(scope, state, announcer, words) { test(value) } }
                    },
                    onToggle = onEnabledChange?.let { change ->
                        toggle@{
                            val enabled = !value.enabled
                            if (state.saving || (enabled && !ready())) return@toggle
                            state.saveFailed = false
                            state.saving = true
                            scope.launch {
                                try {
                                    change(enabled, value.copy(enabled = enabled))
                                    onValueChange(latest.copy(enabled = enabled))
                                    if (enabled) announcer.announce(words.on)
                                } catch (cancelled: CancellationException) {
                                    throw cancelled
                                } catch (@Suppress("TooGenericExceptionCaught", "SwallowedException") e: Exception) {
                                    state.saveFailed = true
                                    announcer.announce(words.notSaved)
                                }
                                state.saving = false
                            }
                        }
                    },
                )
            }
        }
        MonarchAnnouncerNode(announcer)
    }
}

private fun runTest(
    scope: CoroutineScope,
    state: AiSentenceState,
    announcer: MonarchAnnouncer,
    words: AiSentenceWords,
    test: suspend () -> MonarchAiAutomationTestResult,
) {
    state.forgetTest()
    state.testing = true
    announcer.announce(words.testing)
    state.job = scope.launch {
        val result = try {
            test()
        } catch (cancelled: CancellationException) {
            throw cancelled
        } catch (@Suppress("TooGenericExceptionCaught", "SwallowedException") e: Exception) {
            MonarchAiAutomationTestResult(ok = false)
        }
        state.testing = false
        state.result = result
        announcer.announce(result.message ?: if (result.ok) words.passed else words.failed)
    }
}

private fun missingNames(
    problems: List<MonarchAiAutomationProblem>,
    tags: List<AiSentenceTag>,
    words: AiSentenceWords,
): String = problems.map { problem ->
    when (problem.kind) {
        MonarchAiAutomationProblem.Kind.Trigger -> words.missingTrigger
        MonarchAiAutomationProblem.Kind.Steps -> words.missingAction
        MonarchAiAutomationProblem.Kind.Condition -> words.missingCondition
        else -> {
            val key = if (problem.paramId != null) "${problem.stepId}:${problem.paramId}" else problem.stepId
            val tag = tags.firstOrNull { it.key == key }
            tag?.param?.label?.lowercase() ?: tag?.text ?: words.vocabulary.unknown
        }
    }
}.distinct().joinToString(", ")

@Composable
private fun Header(title: String, on: Boolean, words: AiSentenceWords, canUndo: Boolean, onUndo: () -> Unit) {
    Row(
        horizontalArrangement = Arrangement.spacedBy(MonarchAiAutomationSentenceTokens.Gap),
        verticalAlignment = Alignment.CenterVertically,
    ) {
        Text(
            text = title,
            modifier = Modifier.weight(1f).semantics { heading() },
            style = MonarchTheme.typography.body,
            color = MonarchTheme.colors.textMuted,
        )
        if (on) AiSentenceNote(MonarchGlyphs.CheckCircle, words.on, MonarchTheme.colors.successStrong)
        if (canUndo) {
            MonarchButton(
                text = words.undo,
                onClick = onUndo,
                variant = MonarchButtonVariant.Ghost,
                size = MonarchButtonSize.Sm,
            )
        }
    }
}

/** The field and what can be added next. */
@Composable
private fun Writing(
    edits: AiSentenceEdits,
    state: AiSentenceState,
    problems: List<MonarchAiAutomationProblem>,
    words: AiSentenceWords,
    announcer: MonarchAnnouncer,
) {
    val value = edits.value
    val started = value.trigger != null || value.steps.isNotEmpty()
    val here = AiSentenceModel.endOf(value.steps, state.tail)
    val placeholder = when {
        !started -> words.start
        here.index > 0 && state.tail != AiSentenceTail.Either -> words.more
        else -> words.act
    }
    var expanded = state.query.isNotBlank()
    AiSentenceField(words.write, placeholder, state.query) { state.query = it }
    // Before anything is written, the triggers are offered without typing.
    expanded = expanded || !started
    val skip = listOf(
        words.vocabulary.whenever,
        "and ${words.vocabulary.next}",
        words.vocabulary.next,
        words.vocabulary.conditions.and,
    )
    val text = AiSentenceModel.typed(state.query, skip)
    val options = aiSentenceSuggestions(edits, state, problems, words, text, announcer::announce)
    if (expanded && options.isEmpty()) {
        Text(text = words.noMatch, style = MonarchTheme.typography.body, color = MonarchTheme.colors.textMuted)
    } else if (expanded || problems.isNotEmpty()) {
        AiSentenceOptions(options) {
            it.pick()
            state.query = ""
        }
    }
}

@Composable
private fun Note(state: AiSentenceState, missing: String, words: AiSentenceWords) {
    val colors = MonarchTheme.colors
    val result = state.result
    when {
        state.saveFailed -> AiSentenceNote(MonarchGlyphs.Cancel, words.notSaved, colors.dangerStrong)
        missing.isNotEmpty() -> AiSentenceNote(MonarchGlyphs.Warning, missing, colors.warningStrong)
        state.testing -> AiSentenceNote(null, words.testing, colors.textMuted)
        result != null && result.ok ->
            AiSentenceNote(MonarchGlyphs.CheckCircle, result.message ?: words.passed, colors.successStrong)
        result != null -> AiSentenceNote(MonarchGlyphs.Cancel, result.message ?: words.failed, colors.dangerStrong)
    }
}

@Composable
private fun Actions(
    state: AiSentenceState,
    enabled: Boolean,
    words: AiSentenceWords,
    onTest: (() -> Unit)?,
    onToggle: (() -> Unit)?,
) {
    FlowRow(
        modifier = Modifier.fillMaxWidth(),
        horizontalArrangement = Arrangement.spacedBy(MonarchAiAutomationSentenceTokens.Gap, Alignment.End),
    ) {
        if (state.testing) {
            MonarchButton(
                text = words.stop,
                onClick = state::forgetTest,
                variant = MonarchButtonVariant.Ghost,
                size = MonarchButtonSize.Sm,
            )
        } else if (onTest != null) {
            MonarchButton(
                text = words.test,
                onClick = onTest,
                variant = MonarchButtonVariant.Ghost,
                size = MonarchButtonSize.Sm,
            )
        }
        if (onToggle != null) {
            MonarchButton(
                text = if (enabled) words.turnOff else words.turnOn,
                onClick = onToggle,
                variant = if (enabled) MonarchButtonVariant.Secondary else MonarchButtonVariant.Primary,
                size = MonarchButtonSize.Sm,
                loading = state.saving,
            )
        }
    }
}
