@file:OptIn(ExperimentalMonarchApi::class)

package dev.monarchui.components.intelligence.aiselectionactions

import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.relocation.BringIntoViewRequester
import androidx.compose.foundation.relocation.bringIntoViewRequester
import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.rememberCoroutineScope
import androidx.compose.runtime.setValue
import androidx.compose.ui.Modifier
import androidx.compose.ui.semantics.isTraversalGroup
import androidx.compose.ui.semantics.paneTitle
import androidx.compose.ui.semantics.semantics
import androidx.compose.ui.text.input.TextFieldValue
import androidx.compose.ui.text.input.VisualTransformation
import dev.monarchui.ExperimentalMonarchApi
import dev.monarchui.R
import dev.monarchui.components.datadisplay.card.MonarchCard
import dev.monarchui.components.forms.textfield.MonarchTextField
import dev.monarchui.internal.MonarchAnnouncerNode
import dev.monarchui.internal.monarchString
import dev.monarchui.internal.rememberMonarchAnnouncer
import dev.monarchui.theme.MonarchTheme
import kotlinx.coroutines.CancellationException
import kotlinx.coroutines.Job
import kotlinx.coroutines.launch

/**
 * A text the person can select a passage of, with a bar under it to describe a
 * change or pick a quick action. The bar sits below the text, so it never
 * covers the selection, and is brought into view above the keyboard. The
 * passage stays marked while the assistant works, and the result is a
 * suggestion to accept or reject, with undo. Nothing changes before Accept.
 *
 * @param value the text and the selection.
 * @param onValueChange called when the person types or selects, and on accept and undo.
 * @param onRequest asks the assistant; it is cancelled by Stop. A thrown error shows Try again.
 * @param modifier the modifier of the component.
 * @param label the label of the text field.
 * @param readOnly the person can select but not type; accept still changes the text.
 * @param actions the quick actions.
 * @param visibleActions how many are buttons; the rest are in a menu.
 * @param onAccept called when a suggestion is accepted.
 * @param onUndo called when an accepted change is undone.
 * @param onReject called when a suggestion is rejected.
 * @param onError called with what `onRequest` threw.
 * @param labels replacements for the built-in strings.
 */
@ExperimentalMonarchApi
@Composable
@Suppress("CyclomaticComplexMethod") // One state machine; its parts are separate composables.
public fun MonarchAiSelectionActions(
    value: TextFieldValue,
    onValueChange: (TextFieldValue) -> Unit,
    onRequest: suspend (MonarchAiSelectionRequest) -> MonarchAiSelectionResult,
    modifier: Modifier = Modifier,
    label: String? = null,
    readOnly: Boolean = false,
    actions: List<MonarchAiSelectionAction> = MonarchAiSelectionAction.defaults(),
    visibleActions: Int = 2,
    onAccept: ((MonarchAiSelectionChange) -> Unit)? = null,
    onUndo: ((MonarchAiSelectionChange) -> Unit)? = null,
    onReject: ((MonarchAiSelectionChange) -> Unit)? = null,
    onError: ((Throwable) -> Unit)? = null,
    labels: MonarchAiSelectionActionsLabels = MonarchAiSelectionActionsLabels(),
) {
    var phase by remember { mutableStateOf<AiSelectionPhase>(AiSelectionPhase.Idle) }
    var job by remember { mutableStateOf<Job?>(null) }
    val scope = rememberCoroutineScope()
    val announcer = rememberMonarchAnnouncer()
    val words = AiSelectionWords.of(labels)
    val selected = value.selection.takeUnless { it.collapsed }?.let {
        AiSelectionPassage(it.min, value.text.substring(it.min, it.max))
    }

    fun run(passage: AiSelectionPassage, request: MonarchAiSelectionRequest, name: String) {
        val working = AiSelectionPhase.Working(passage, request, name)
        phase = working
        job?.cancel()
        job = scope.launch {
            phase = try {
                when (val result = onRequest(request)) {
                    is MonarchAiSelectionResult.Answer -> AiSelectionPhase.Answer(passage, working, result.text)
                    is MonarchAiSelectionResult.Replacement -> proposal(value.text, working, result.text)
                        ?: AiSelectionPhase.Answer(passage, working, words.same)
                }
            } catch (cancelled: CancellationException) {
                throw cancelled
            } catch (@Suppress("TooGenericExceptionCaught") error: Exception) {
                onError?.invoke(error)
                AiSelectionPhase.Failed(passage, working, words.failed)
            }
            announcer.announce(words.ready)
        }
    }

    fun ask(instruction: String, name: String, action: MonarchAiSelectionAction?) {
        val passage = selected ?: return
        val request = MonarchAiSelectionRequest(
            value.text,
            passage.text,
            passage.start,
            passage.end,
            instruction,
            action,
        )
        run(passage, request, name)
    }

    val close = {
        job?.cancel()
        phase = AiSelectionPhase.Idle
    }
    val passage = passageOf(phase)
    val open = phase != AiSelectionPhase.Idle || selected != null
    LaunchedEffect(open) { if (open) announcer.announce(words.open) }
    val view = remember { BringIntoViewRequester() }
    LaunchedEffect(open, phase) { if (open) view.bringIntoView() }

    Column(
        modifier = modifier,
        verticalArrangement = Arrangement.spacedBy(MonarchAiSelectionActionsTokens.SectionGap),
    ) {
        MonarchTextField(
            value = value,
            onValueChange = onValueChange,
            modifier = Modifier.fillMaxWidth(),
            label = label,
            readOnly = readOnly,
            singleLine = false,
            visualTransformation = if (passage == null) {
                VisualTransformation.None
            } else {
                MonarchAiSelectionActionsTokens.marking(
                    passage.start,
                    passage.end,
                    MonarchAiSelectionActionsTokens.mark(MonarchTheme.colors),
                )
            },
        )
        if (open) {
            val name = monarchString(labels.label, R.string.monarch_aiselectionactions_label)
            MonarchCard(
                modifier = Modifier.bringIntoViewRequester(view).semantics {
                    paneTitle = name
                    isTraversalGroup = true
                },
            ) {
                Column(
                    modifier = Modifier.fillMaxWidth().padding(MonarchAiSelectionActionsTokens.ActionGap / 2),
                    verticalArrangement = Arrangement.spacedBy(MonarchAiSelectionActionsTokens.SectionGap),
                ) {
                    if (phase == AiSelectionPhase.Idle) {
                        AiSelectionAsk(
                            actions,
                            visibleActions,
                            labels,
                            onTyped = { ask(it, words.typed, null) },
                            onAction = { ask(it.instruction ?: it.label, it.label, it) },
                        )
                    } else {
                        AiSelectionOutcome(
                            phase = phase,
                            labels = labels,
                            canUndo = true,
                            onStop = close,
                            onRetry = { run(it.passage, it.ask, it.label) },
                            onAccept = { proposal ->
                                val change = proposal.change
                                val next = MonarchAiSelectionActionsTokens.replaced(
                                    value.text,
                                    change.start,
                                    change.before,
                                    change.after,
                                )
                                if (next == null) {
                                    phase = AiSelectionPhase.Failed(null, null, words.changed)
                                } else {
                                    onValueChange(TextFieldValue(next))
                                    onAccept?.invoke(change)
                                    phase = AiSelectionPhase.Accepted(
                                        AiSelectionPassage(change.start, change.after),
                                        change,
                                    )
                                    announcer.announce(words.accepted)
                                }
                            },
                            onReject = {
                                onReject?.invoke(it.change)
                                close()
                            },
                            onUndo = {
                                val change = it.change
                                val back = MonarchAiSelectionActionsTokens.replaced(
                                    value.text,
                                    change.start,
                                    change.after,
                                    change.before,
                                )
                                if (back == null) {
                                    phase = AiSelectionPhase.Failed(null, null, words.changed)
                                } else {
                                    onValueChange(TextFieldValue(back))
                                    onUndo?.invoke(change)
                                    announcer.announce(words.undone)
                                    close()
                                }
                            },
                            onClose = close,
                        )
                    }
                }
            }
        }
        MonarchAnnouncerNode(announcer)
    }
}

private fun passageOf(phase: AiSelectionPhase): AiSelectionPassage? = when (phase) {
    AiSelectionPhase.Idle -> null
    is AiSelectionPhase.Working -> phase.passage
    is AiSelectionPhase.Failed -> phase.passage
    is AiSelectionPhase.Answer -> phase.passage
    is AiSelectionPhase.Proposal -> phase.passage
    is AiSelectionPhase.Accepted -> phase.passage
}

/** The suggestion for [replacement], or `null` when it changes nothing. */
private fun proposal(text: String, working: AiSelectionPhase.Working, replacement: String): AiSelectionPhase? {
    val passage = working.passage
    if (replacement == passage.text) return null
    val result = MonarchAiSelectionActionsTokens.replaced(text, passage.start, passage.text, replacement) ?: text
    return AiSelectionPhase.Proposal(
        passage,
        working,
        MonarchAiSelectionChange(passage.start, passage.text, replacement, result, working.ask.instruction),
    )
}
