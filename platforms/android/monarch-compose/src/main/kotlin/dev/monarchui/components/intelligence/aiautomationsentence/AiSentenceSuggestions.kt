@file:OptIn(ExperimentalMonarchApi::class)
@file:Suppress("LongParameterList", "ReturnCount") // Early returns per kind of suggestion.

package dev.monarchui.components.intelligence.aiautomationsentence

import dev.monarchui.ExperimentalMonarchApi
import dev.monarchui.components.intelligence.aiflow.AiAutomationTree
import dev.monarchui.components.intelligence.aiflow.MonarchAiAutomationBlock
import dev.monarchui.components.intelligence.aiflow.MonarchAiAutomationProblem
import dev.monarchui.components.intelligence.aiflow.MonarchAiAutomationStep

/** What can be added next, narrowed by what was typed. */
internal fun aiSentenceSuggestions(
    edits: AiSentenceEdits,
    state: AiSentenceState,
    problems: List<MonarchAiAutomationProblem>,
    words: AiSentenceWords,
    text: String,
    announce: (String) -> Unit,
): List<AiSentenceOption> {
    fun blocks(list: List<MonarchAiAutomationBlock>, group: String, trigger: Boolean) = list
        .filter { AiSentenceModel.matches(text, it.phrase, it.label, it.keywords) }
        .map { block ->
            val name = block.phrase ?: block.label
            AiSentenceOption("${if (trigger) "t" else "a"}-${block.type}", name, block.group ?: group, pick = {
                if (trigger) edits.swap(null, block) else edits.add(block)
                announce(words.added(name))
            })
        }
    if (edits.value.trigger == null) {
        return blocks(edits.catalog.triggers, words.vocabulary.whenever, true)
    }
    return aiSentenceGap(edits, problems, words, text, announce) +
        blocks(edits.catalog.actions, words.actions, false) +
        aiSentenceForks(edits, state, words).filter { AiSentenceModel.matches(text, it.label) }
}

/** First what is missing, the most recent step first: "send a message" asks for the channel. */
private fun aiSentenceGap(
    edits: AiSentenceEdits,
    problems: List<MonarchAiAutomationProblem>,
    words: AiSentenceWords,
    text: String,
    announce: (String) -> Unit,
): List<AiSentenceOption> {
    val gap = problems.lastOrNull { it.kind == MonarchAiAutomationProblem.Kind.Param } ?: return emptyList()
    val stepId = gap.stepId ?: return emptyList()
    val action = edits.step(stepId) as? MonarchAiAutomationStep.Action
    val block = if (action != null) {
        AiAutomationTree.action(edits.catalog, action.type)
    } else {
        edits.value.trigger?.let { AiAutomationTree.trigger(edits.catalog, it.type) }
    }
    val param = block?.params?.firstOrNull { it.id == gap.paramId } ?: return emptyList()
    val typed = AiSentenceModel.typed(text, listOfNotNull(param.before))
    fun fill(id: String, label: String, value: String, said: String) =
        AiSentenceOption(id, label, param.label, pick = {
            edits.setParam(stepId, param.id, value)
            announce(words.added(said))
        })
    if (param.options.isNotEmpty()) {
        return param.options.filter { AiSentenceModel.matches(typed, it.label) }
            .map { fill("p-${it.value}", it.label, it.value, it.label) }
    }
    val usable = typed.isNotEmpty() && (!param.number || typed.toDoubleOrNull() != null)
    return if (usable) listOf(fill("p-text", words.use(typed), typed, typed)) else emptyList()
}

/** A condition, or where the sentence goes after one. */
private fun aiSentenceForks(
    edits: AiSentenceEdits,
    state: AiSentenceState,
    words: AiSentenceWords,
): List<AiSentenceOption> {
    val last = edits.value.steps.lastOrNull()
    if (last !is MonarchAiAutomationStep.Condition) {
        if (edits.catalog.fields.isEmpty()) return emptyList()
        return listOf(AiSentenceOption("condition", words.condition, null, pick = edits::addCondition))
    }
    if (last.then.isEmpty() || state.tail != null) return emptyList()
    return buildList {
        if (last.otherwise.isEmpty()) {
            add(
                AiSentenceOption("otherwise", "${words.vocabulary.otherwise}…", null, pick = {
                    state.tail = AiSentenceTail.Otherwise
                }),
            )
        }
        add(
            AiSentenceOption("either", "${words.vocabulary.either.trimEnd(',')}…", null, pick = {
                state.tail = AiSentenceTail.Either
            }),
        )
    }
}
