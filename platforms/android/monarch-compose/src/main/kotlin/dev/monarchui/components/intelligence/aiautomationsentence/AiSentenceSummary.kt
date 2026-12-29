@file:OptIn(ExperimentalMonarchApi::class)

package dev.monarchui.components.intelligence.aiautomationsentence

import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.material3.CircularProgressIndicator
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.vector.ImageVector
import androidx.compose.ui.semantics.contentDescription
import androidx.compose.ui.semantics.semantics
import androidx.compose.ui.text.SpanStyle
import androidx.compose.ui.text.buildAnnotatedString
import androidx.compose.ui.text.withStyle
import dev.monarchui.ExperimentalMonarchApi
import dev.monarchui.components.intelligence.aiflow.AiAutomationTree
import dev.monarchui.components.intelligence.aiflow.MonarchAiAutomationBlock
import dev.monarchui.components.intelligence.aiflow.MonarchAiAutomationStep
import dev.monarchui.components.intelligence.aiflow.MonarchAiAutomationStepRun
import dev.monarchui.foundation.icon.MonarchIcon
import dev.monarchui.foundation.icon.MonarchIconSize
import dev.monarchui.internal.MonarchGlyphs
import dev.monarchui.theme.MonarchTheme

private data class Line(val id: String, val name: String, val value: String, val depth: Int)

/** The steps of a complete automation, with how a test went beside each. */
@Composable
internal fun AiSentenceSummary(
    edits: AiSentenceEdits,
    words: AiSentenceWords,
    runs: Map<String, MonarchAiAutomationStepRun>,
    state: @Composable (MonarchAiAutomationStepRun.State) -> String,
) {
    val trigger = edits.value.trigger ?: return
    fun name(block: MonarchAiAutomationBlock?) = block?.label ?: words.vocabulary.unknown
    fun values(block: MonarchAiAutomationBlock?, params: Map<String, String>) = block?.params.orEmpty()
        .map { AiAutomationTree.valueText(it, params[it.id]) }
        .filter { it.isNotEmpty() }
        .joinToString(" · ")
    val lines = buildList {
        val start = AiAutomationTree.trigger(edits.catalog, trigger.type)
        add(Line(trigger.id, name(start), values(start, trigger.params), 0))
        fun walk(steps: List<MonarchAiAutomationStep>, branch: String?, depth: Int) {
            steps.forEach { step ->
                val prefix = branch?.let { "$it: " }.orEmpty()
                when (step) {
                    is MonarchAiAutomationStep.Action -> {
                        val block = AiAutomationTree.action(edits.catalog, step.type)
                        add(Line(step.id, prefix + name(block), values(block, step.params), depth))
                    }
                    is MonarchAiAutomationStep.Condition -> {
                        val test = AiSentenceModel.test(step, edits.catalog, words.vocabulary)
                        add(Line(step.id, "$prefix${words.vocabulary.condition}", test, depth))
                        walk(step.then, words.yes, depth + 1)
                        walk(step.otherwise, words.vocabulary.otherwise, depth + 1)
                    }
                }
            }
        }
        walk(edits.value.steps, null, 0)
    }
    Column(
        modifier = Modifier.fillMaxWidth().semantics { contentDescription = words.summary },
        verticalArrangement = Arrangement.spacedBy(MonarchAiAutomationSentenceTokens.Gap),
    ) {
        lines.forEachIndexed { index, line ->
            SummaryLine(index + 1, line, runs[line.id], state)
        }
    }
}

/** A numbered step: its name, then what is set in muted ink. */
@Composable
private fun SummaryLine(
    number: Int,
    line: Line,
    run: MonarchAiAutomationStepRun?,
    state: @Composable (MonarchAiAutomationStepRun.State) -> String,
) {
    val colors = MonarchTheme.colors
    Row(
        modifier = Modifier
            .fillMaxWidth()
            .padding(start = MonarchAiAutomationSentenceTokens.Indent * line.depth)
            .semantics(mergeDescendants = true) {},
        horizontalArrangement = Arrangement.spacedBy(MonarchAiAutomationSentenceTokens.SectionGap),
    ) {
        Text(text = number.toString(), style = MonarchTheme.typography.body, color = colors.textMuted)
        Column {
            Text(
                text = buildAnnotatedString {
                    withStyle(MonarchTheme.typography.bodyStrong.toSpanStyle()) { append(line.name) }
                    if (line.value.isNotEmpty()) {
                        withStyle(SpanStyle(color = colors.textMuted)) { append(" " + line.value) }
                    }
                },
                style = MonarchTheme.typography.body,
                color = colors.textDefault,
            )
            run?.detail?.let {
                Text(text = it, style = MonarchTheme.typography.caption, color = colors.textMuted)
            }
            if (run != null) RunState(run.state, state(run.state))
        }
    }
}

@Composable
private fun RunState(state: MonarchAiAutomationStepRun.State, text: String) {
    val colors = MonarchTheme.colors
    when (state) {
        MonarchAiAutomationStepRun.State.Waiting -> AiSentenceNote(MonarchGlyphs.Schedule, text, colors.textMuted)
        MonarchAiAutomationStepRun.State.Done -> AiSentenceNote(MonarchGlyphs.CheckCircle, text, colors.successStrong)
        MonarchAiAutomationStepRun.State.Failed -> AiSentenceNote(MonarchGlyphs.Cancel, text, colors.dangerStrong)
        MonarchAiAutomationStepRun.State.Skipped -> AiSentenceNote(MonarchGlyphs.Remove, text, colors.textMuted)
        MonarchAiAutomationStepRun.State.Running -> AiSentenceNote(null, text, colors.textMuted)
    }
}

/** A coloured icon and words; no icon draws a spinner. */
@Composable
internal fun AiSentenceNote(glyph: ImageVector?, text: String, tint: Color) {
    Row(
        horizontalArrangement = Arrangement.spacedBy(MonarchAiAutomationSentenceTokens.TextGap),
        verticalAlignment = Alignment.CenterVertically,
    ) {
        if (glyph != null) {
            MonarchIcon(glyph, contentDescription = null, size = MonarchIconSize.Sm, tint = tint)
        } else {
            CircularProgressIndicator(
                modifier = Modifier.size(MonarchAiAutomationSentenceTokens.Spinner),
                color = tint,
                strokeWidth = MonarchAiAutomationSentenceTokens.Line * 2,
            )
        }
        Text(text = text, style = MonarchTheme.typography.caption, color = MonarchTheme.colors.textDefault)
    }
}
