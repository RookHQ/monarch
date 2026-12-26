package dev.monarchui.components.intelligence.aiquestion

import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.ExperimentalLayoutApi
import androidx.compose.foundation.layout.FlowRow
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.text.KeyboardOptions
import androidx.compose.material3.LocalContentColor
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.CompositionLocalProvider
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.MutableIntState
import androidx.compose.runtime.MutableState
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableIntStateOf
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.saveable.rememberSaveable
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.res.stringResource
import androidx.compose.ui.semantics.LiveRegionMode
import androidx.compose.ui.semantics.contentDescription
import androidx.compose.ui.semantics.error
import androidx.compose.ui.semantics.heading
import androidx.compose.ui.semantics.isTraversalGroup
import androidx.compose.ui.semantics.liveRegion
import androidx.compose.ui.semantics.semantics
import androidx.compose.ui.text.input.KeyboardCapitalization
import dev.monarchui.ExperimentalMonarchApi
import dev.monarchui.R
import dev.monarchui.components.actions.button.MonarchButton
import dev.monarchui.components.actions.button.MonarchButtonSize
import dev.monarchui.components.actions.button.MonarchButtonVariant
import dev.monarchui.components.datadisplay.card.MonarchCard
import dev.monarchui.components.forms.checkboxrow.MonarchCheckboxRow
import dev.monarchui.components.forms.radio.MonarchRadio
import dev.monarchui.components.forms.radiogroup.MonarchRadioGroup
import dev.monarchui.components.forms.textfield.MonarchTextField
import dev.monarchui.components.intelligence.aiconversation.MonarchAiQuestionAnswer
import dev.monarchui.components.intelligence.aiconversation.MonarchAiQuestionItem
import dev.monarchui.components.intelligence.aiconversation.MonarchAiQuestionKind
import dev.monarchui.components.intelligence.aiconversation.MonarchAiQuestionPart
import dev.monarchui.components.intelligence.aiconversation.MonarchAiQuestionState
import dev.monarchui.internal.MonarchDefaultIcons
import dev.monarchui.internal.MonarchLiveStatus
import dev.monarchui.internal.monarchString
import dev.monarchui.theme.MonarchTheme

/**
 * A question the assistant asks before it goes on: pick one option, pick several, or type an answer. Several
 * questions show one at a time with their position ("1 of 3"), Back and Next. A question that is not required
 * can be skipped. Once answered the card is a read-only record of what the person said.
 *
 * Built by Monarch in a `MonarchCard` from `MonarchRadioGroup` with `MonarchRadio` rows for one choice,
 * `MonarchCheckboxRow`s for several, `MonarchTextField` for typed answers and `MonarchButton`s. Nothing is
 * chosen at first: the person decides. The card is announced once through a polite live region when it appears
 * ("The assistant has a question: …"), and the question that comes into view after Back, Next or Skip is
 * announced with its position; focus is never moved. A missing required answer is an error read at once.
 *
 * The draft is kept per [MonarchAiQuestionPart.id]: a new question part starts over.
 *
 * @param part the question part from the message model.
 * @param onAnswer called with one answer per question when the person sends them; a question they skipped has
 * `skipped = true`. For example `{ conversation.answerQuestion(part.id, it) }`.
 * @param modifier the modifier of the card.
 * @param onSkip called when the person skipped every question, for example
 * `{ conversation.skipQuestion(part.id) }`. Without it [onAnswer] gets the skipped answers.
 * @param readOnly shows the questions without any way to answer, for example in a shared or archived
 * conversation.
 * @param title replaces the title: the part's, else "A question for you".
 * @param icon the mark before the heading: the question mark, as on the web. Decorative; `null` draws none.
 * @param labels replacements for the built-in strings.
 */
@ExperimentalMonarchApi
@Composable
public fun MonarchAiQuestion(
    part: MonarchAiQuestionPart,
    onAnswer: (answers: List<MonarchAiQuestionAnswer>) -> Unit,
    modifier: Modifier = Modifier,
    onSkip: (() -> Unit)? = null,
    readOnly: Boolean = false,
    title: String? = null,
    icon: (@Composable () -> Unit)? = MonarchDefaultIcons.Help,
    labels: MonarchAiQuestionLabels = MonarchAiQuestionLabels(),
) {
    val tokens = MonarchAiQuestionTokens
    val state = rememberAiQuestionState(part.id)
    val sent = state.sent.value
    val count = part.questions.size
    val index = tokens.index(state.page.intValue, count)
    val question = part.questions.getOrNull(index)
    // Open: nobody answered yet. Pending: open, and this card can take the answer.
    val open = part.state == MonarchAiQuestionState.Pending && sent == null
    val pending = open && !readOnly
    val finish: (Map<String, AiQuestionDraft>) -> Unit = { drafts ->
        val record = state.send(part, drafts)
        if (record.state == MonarchAiQuestionState.Skipped && onSkip != null) onSkip() else onAnswer(record.answers)
    }
    MonarchCard(modifier = modifier.semantics { isTraversalGroup = true }) {
        Column(verticalArrangement = Arrangement.spacedBy(tokens.Gap)) {
            AiQuestionHeader(
                title = title ?: part.title ?: monarchString(labels.title, R.string.monarch_aiquestion_title),
                position = if (pending && count > 1) aiQuestionPosition(index + 1, count, labels) else null,
                icon = icon,
                labels = labels,
            )
            if (pending && question != null) {
                AiQuestionPage(question, index, count, state, labels, finish)
            } else {
                AiQuestionSummary(part, part.answers ?: sent?.answers, sent?.state ?: part.state, open, labels)
            }
            AiQuestionAnnouncements(part, open, question.takeIf { pending && state.moved.value }, index, labels)
        }
    }
}

/**
 * The live regions of the card, always present: the card is announced once it is on screen, and each question
 * that comes into view ([moved]) with its position.
 */
@Composable
private fun AiQuestionAnnouncements(
    part: MonarchAiQuestionPart,
    open: Boolean,
    moved: MonarchAiQuestionItem?,
    index: Int,
    labels: MonarchAiQuestionLabels,
) {
    MonarchLiveStatus(text = aiQuestionAnnouncement(part, open, labels), visible = false)
    MonarchLiveStatus(
        text = moved?.let { aiQuestionSpokenPrompt(it, index, part.questions.size, labels) },
        visible = false,
    )
}

/** What the person sent, shown until the part itself says so. */
internal class AiQuestionSent(val state: MonarchAiQuestionState, val answers: List<MonarchAiQuestionAnswer>)

/** The local state of one card, reset for each question part. */
internal class AiQuestionState(
    val page: MutableIntState,
    val drafts: MutableState<Map<String, AiQuestionDraft>>,
    val error: MutableState<Boolean>,
    val sent: MutableState<AiQuestionSent?>,
    val moved: MutableState<Boolean>,
) {
    /** Records what the person sends: skipped when every question is, answered otherwise. */
    fun send(part: MonarchAiQuestionPart, drafts: Map<String, AiQuestionDraft>): AiQuestionSent {
        val given = part.questions.map { MonarchAiQuestionTokens.toAnswer(it, drafts[it.id] ?: AiQuestionDraft()) }
        val all = if (given.all { it.skipped }) MonarchAiQuestionState.Skipped else MonarchAiQuestionState.Answered
        return AiQuestionSent(all, given).also { sent.value = it }
    }

    /** The draft of a question; empty until the person enters something. */
    fun draft(question: MonarchAiQuestionItem): AiQuestionDraft = drafts.value[question.id] ?: AiQuestionDraft()

    /** Replaces the draft of a question and clears the error. */
    fun update(question: MonarchAiQuestionItem, draft: AiQuestionDraft) {
        error.value = false
        drafts.value = drafts.value + (question.id to draft)
    }
}

@Composable
private fun rememberAiQuestionState(id: String): AiQuestionState = AiQuestionState(
    page = rememberSaveable(id) { mutableIntStateOf(0) },
    drafts = rememberSaveable(id) { mutableStateOf(emptyMap()) },
    error = rememberSaveable(id) { mutableStateOf(false) },
    sent = remember(id) { mutableStateOf(null) },
    moved = remember(id) { mutableStateOf(false) },
)

/** The text of the live region: set once the card is on screen, while the question is open. */
@Composable
private fun aiQuestionAnnouncement(
    part: MonarchAiQuestionPart,
    open: Boolean,
    labels: MonarchAiQuestionLabels,
): String? {
    val first = part.questions.firstOrNull()?.prompt ?: return null
    val text = labels.announce?.invoke(first) ?: stringResource(R.string.monarch_aiquestion_announce, first)
    var shown by rememberSaveable(part.id) { mutableStateOf(false) }
    LaunchedEffect(part.id) { shown = true }
    return text.takeIf { shown && open }
}

@Composable
private fun aiQuestionPosition(position: Int, count: Int, labels: MonarchAiQuestionLabels): String =
    labels.position?.invoke(position, count) ?: stringResource(R.string.monarch_aiquestion_position, position, count)

/** The question as TalkBack reads it: with its position when there are several. */
@Composable
private fun aiQuestionSpokenPrompt(
    question: MonarchAiQuestionItem,
    index: Int,
    count: Int,
    labels: MonarchAiQuestionLabels,
): String {
    if (count < 2) return question.prompt
    val of = labels.questionOf?.invoke(index + 1, count)
        ?: stringResource(R.string.monarch_aiquestion_question_of, index + 1, count)
    return stringResource(R.string.monarch_aiquestion_question_named, of, question.prompt)
}

@Composable
private fun AiQuestionHeader(
    title: String,
    position: String?,
    icon: (@Composable () -> Unit)?,
    labels: MonarchAiQuestionLabels,
) {
    val tokens = MonarchAiQuestionTokens
    val colors = MonarchTheme.colors
    val eyebrow = monarchString(labels.eyebrow, R.string.monarch_aiquestion_eyebrow)
    Row(horizontalArrangement = Arrangement.spacedBy(tokens.RowGap), verticalAlignment = Alignment.Top) {
        if (icon != null) CompositionLocalProvider(LocalContentColor provides tokens.icon(colors), content = icon)
        Column(modifier = Modifier.weight(1f), verticalArrangement = Arrangement.spacedBy(tokens.InnerGap)) {
            // An empty eyebrow shows nothing, as on the web.
            if (eyebrow.isNotEmpty()) {
                Text(text = eyebrow, style = MonarchTheme.typography.caption, color = tokens.muted(colors))
            }
            Text(
                text = title,
                modifier = Modifier.semantics { heading() },
                style = MonarchTheme.typography.bodyStrong,
                color = colors.textDefault,
            )
        }
        if (position != null) {
            Text(text = position, style = MonarchTheme.typography.caption, color = tokens.muted(colors))
        }
    }
}

/** The question in view: its prompt, its field, the required error and the buttons. */
@Composable
private fun AiQuestionPage(
    question: MonarchAiQuestionItem,
    index: Int,
    count: Int,
    state: AiQuestionState,
    labels: MonarchAiQuestionLabels,
    finish: (Map<String, AiQuestionDraft>) -> Unit,
) {
    val tokens = MonarchAiQuestionTokens
    val colors = MonarchTheme.colors
    val spoken = aiQuestionSpokenPrompt(question, index, count, labels)
    val go: (Int, Map<String, AiQuestionDraft>) -> Unit = { to, drafts ->
        state.error.value = false
        if (to >= count) {
            finish(drafts)
        } else {
            state.moved.value = true
            state.page.intValue = maxOf(0, to)
        }
    }
    Column(verticalArrangement = Arrangement.spacedBy(tokens.RowGap)) {
        Text(
            text = question.prompt,
            modifier = Modifier.semantics { contentDescription = spoken },
            style = MonarchTheme.typography.body,
            color = colors.textDefault,
        )
        AiQuestionField(question, state, labels)
        if (state.error.value) {
            val message = if (question.kind == MonarchAiQuestionKind.Text) {
                monarchString(labels.requiredText, R.string.monarch_aiquestion_required_text)
            } else {
                monarchString(labels.requiredChoice, R.string.monarch_aiquestion_required_choice)
            }
            Text(
                text = message,
                modifier = Modifier.semantics {
                    error(message)
                    liveRegion = LiveRegionMode.Assertive
                },
                style = MonarchTheme.typography.caption,
                color = tokens.errorColor(colors),
            )
        }
    }
    AiQuestionActions(
        question = question,
        index = index,
        count = count,
        labels = labels,
        onBack = { go(index - 1, state.drafts.value) },
        onSkip = {
            val drafts = state.drafts.value + (question.id to AiQuestionDraft(skipped = true))
            state.drafts.value = drafts
            go(index + 1, drafts)
        },
        onNext = {
            val answer = tokens.toAnswer(question, state.draft(question))
            if (question.required && answer.skipped) state.error.value = true else go(index + 1, state.drafts.value)
        },
    )
}

/** The field of a question: a typed answer, one choice, or several, with "Something else" when allowed. */
@Composable
private fun AiQuestionField(question: MonarchAiQuestionItem, state: AiQuestionState, labels: MonarchAiQuestionLabels) {
    val tokens = MonarchAiQuestionTokens
    val draft = state.draft(question)
    val other = monarchString(labels.other, R.string.monarch_aiquestion_other)
    when (question.kind) {
        MonarchAiQuestionKind.Text -> AiQuestionTextField(question, state, labels, singleLine = false)
        MonarchAiQuestionKind.Single -> MonarchRadioGroup {
            question.options.forEach { option ->
                MonarchRadio(
                    selected = !draft.other && draft.optionIds.firstOrNull() == option.id,
                    onClick = { state.update(question, tokens.picked(draft, option.id)) },
                    invalid = state.error.value,
                    label = option.label,
                    description = option.description,
                )
            }
            if (question.allowOther) {
                MonarchRadio(
                    selected = draft.other,
                    onClick = { state.update(question, tokens.picked(draft, null)) },
                    invalid = state.error.value,
                    label = other,
                )
            }
        }
        MonarchAiQuestionKind.Multiple -> Column {
            question.options.forEach { option ->
                MonarchCheckboxRow(
                    checked = option.id in draft.optionIds,
                    onCheckedChange = { state.update(question, tokens.toggled(draft, option.id, it)) },
                    label = option.label,
                    description = option.description,
                )
            }
            if (question.allowOther) {
                MonarchCheckboxRow(
                    checked = draft.other,
                    onCheckedChange = { state.update(question, draft.copy(other = it, skipped = false)) },
                    label = other,
                )
            }
        }
    }
    if (question.kind != MonarchAiQuestionKind.Text && draft.other) {
        AiQuestionTextField(question, state, labels, singleLine = true)
    }
}

/** The field of a typed answer, named "Your answer". The text takes its own direction. */
@Composable
private fun AiQuestionTextField(
    question: MonarchAiQuestionItem,
    state: AiQuestionState,
    labels: MonarchAiQuestionLabels,
    singleLine: Boolean,
) {
    val draft = state.draft(question)
    MonarchTextField(
        value = draft.text,
        onValueChange = { state.update(question, draft.copy(text = it, skipped = false)) },
        modifier = Modifier.fillMaxWidth(),
        label = monarchString(labels.answer, R.string.monarch_aiquestion_answer),
        placeholder = question.placeholder,
        singleLine = singleLine,
        keyboardOptions = KeyboardOptions(capitalization = KeyboardCapitalization.Sentences),
        required = question.required && question.kind == MonarchAiQuestionKind.Text,
        invalid = state.error.value && question.kind == MonarchAiQuestionKind.Text,
    )
}

/** Back and Skip, then Next or the button that sends the answers. */
@OptIn(ExperimentalLayoutApi::class)
@Composable
private fun AiQuestionActions(
    question: MonarchAiQuestionItem,
    index: Int,
    count: Int,
    labels: MonarchAiQuestionLabels,
    onBack: () -> Unit,
    onSkip: () -> Unit,
    onNext: () -> Unit,
) {
    val tokens = MonarchAiQuestionTokens
    val last = index == count - 1
    FlowRow(
        horizontalArrangement = Arrangement.spacedBy(tokens.RowGap),
        verticalArrangement = Arrangement.spacedBy(tokens.RowGap),
    ) {
        if (index > 0) {
            MonarchButton(
                text = monarchString(labels.back, R.string.monarch_aiquestion_back),
                onClick = onBack,
                variant = MonarchButtonVariant.Ghost,
                size = MonarchButtonSize.Sm,
            )
        }
        if (!question.required) {
            MonarchButton(
                text = monarchString(labels.skip, R.string.monarch_aiquestion_skip),
                onClick = onSkip,
                variant = MonarchButtonVariant.Ghost,
                size = MonarchButtonSize.Sm,
            )
        }
        val submit = labels.submit?.invoke(count) ?: stringResource(
            if (count == 1) R.string.monarch_aiquestion_submit_one else R.string.monarch_aiquestion_submit_many,
        )
        MonarchButton(
            text = if (last) submit else monarchString(labels.next, R.string.monarch_aiquestion_next),
            onClick = onNext,
            variant = MonarchButtonVariant.Primary,
            size = MonarchButtonSize.Sm,
        )
    }
}

/** The read-only record: each question with what the person said, then the outcome as a mark and a word. */
@Composable
private fun AiQuestionSummary(
    part: MonarchAiQuestionPart,
    answers: List<MonarchAiQuestionAnswer>?,
    state: MonarchAiQuestionState,
    open: Boolean,
    labels: MonarchAiQuestionLabels,
) {
    val tokens = MonarchAiQuestionTokens
    val colors = MonarchTheme.colors
    val waiting = monarchString(labels.waiting, R.string.monarch_aiquestion_waiting)
    val skipped = monarchString(labels.skipped, R.string.monarch_aiquestion_skipped)
    val cancelled = monarchString(labels.cancelled, R.string.monarch_aiquestion_cancelled)
    val none = if (state == MonarchAiQuestionState.Cancelled) cancelled else skipped
    part.questions.forEach { question ->
        Column(modifier = Modifier.semantics(mergeDescendants = true) {}) {
            Text(text = question.prompt, style = MonarchTheme.typography.caption, color = tokens.muted(colors))
            Text(
                text = if (open) {
                    waiting
                } else {
                    tokens.answerLine(question, answers?.firstOrNull { it.questionId == question.id }, none)
                },
                style = MonarchTheme.typography.body,
                color = colors.textDefault,
            )
        }
    }
    val outcome = when {
        open -> waiting
        state == MonarchAiQuestionState.Answered -> monarchString(labels.answered, R.string.monarch_aiquestion_answered)
        state == MonarchAiQuestionState.Skipped -> skipped
        else -> cancelled
    }
    val color = tokens.outcomeColor(state, colors)
    Row(
        modifier = Modifier.semantics(mergeDescendants = true) { liveRegion = LiveRegionMode.Polite },
        horizontalArrangement = Arrangement.spacedBy(tokens.InnerGap),
        verticalAlignment = Alignment.CenterVertically,
    ) {
        CompositionLocalProvider(LocalContentColor provides color) {
            if (state == MonarchAiQuestionState.Answered) MonarchDefaultIcons.Check() else MonarchDefaultIcons.Dash()
        }
        Text(text = outcome, style = MonarchTheme.typography.bodyStrong, color = color)
    }
}
