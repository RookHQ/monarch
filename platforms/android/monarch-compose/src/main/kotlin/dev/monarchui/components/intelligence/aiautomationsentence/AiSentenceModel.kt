@file:OptIn(ExperimentalMonarchApi::class)
@file:Suppress("LongParameterList", "LongMethod", "CyclomaticComplexMethod") // One walk of the sentence.

package dev.monarchui.components.intelligence.aiautomationsentence

import dev.monarchui.ExperimentalMonarchApi
import dev.monarchui.components.intelligence.aiflow.AiAutomationTree
import dev.monarchui.components.intelligence.aiflow.MonarchAiAutomation
import dev.monarchui.components.intelligence.aiflow.MonarchAiAutomationCatalog
import dev.monarchui.components.intelligence.aiflow.MonarchAiAutomationParam
import dev.monarchui.components.intelligence.aiflow.MonarchAiAutomationProblem
import dev.monarchui.components.intelligence.aiflow.MonarchAiAutomationStep
import dev.monarchui.components.intelligence.aiflow.MonarchAiAutomationWords
import dev.monarchui.components.workflow.conditioneditor.MonarchConditionMatch

/** An editable part of the sentence. */
internal data class AiSentenceTag(
    /** The step's id, with the part's id after a colon when it is one part of it. */
    val key: String,
    val text: String,
    val missing: Boolean,
    /** Optional and not set: its words say what happens without it. */
    val quiet: Boolean = false,
    /** `null` for the trigger that is not chosen yet. */
    val stepId: String? = null,
    val param: MonarchAiAutomationParam? = null,
)

/** A word of the sentence, or a part that opens. */
internal sealed interface AiSentencePiece {
    data class Word(val text: String) : AiSentencePiece

    data class Tag(val tag: AiSentenceTag) : AiSentencePiece
}

/** Where the next step goes, when the person said so. */
internal enum class AiSentenceTail { Otherwise, Either }

/** Where a step is added. */
internal data class AiSentencePlace(val parent: String?, val then: Boolean, val index: Int)

/** The words of the sentence itself. */
internal data class AiSentenceVocabulary(
    val whenever: String,
    val condition: String,
    val next: String,
    val otherwise: String,
    val either: String,
    val something: String,
    val nothing: String,
    val anyCase: String,
    val unknown: String,
    val conditions: MonarchAiAutomationWords,
)

/** The sentence, piece by piece. */
internal object AiSentenceModel {
    /** The place typing adds to: the end of the last open branch, else the end of the sentence. */
    fun endOf(steps: List<MonarchAiAutomationStep>, tail: AiSentenceTail?): AiSentencePlace {
        val last = steps.lastOrNull()
        if (last is MonarchAiAutomationStep.Condition && tail != AiSentenceTail.Either) {
            val then = tail != AiSentenceTail.Otherwise && last.otherwise.isEmpty()
            val branch = if (then) last.then else last.otherwise
            val inner = endOf(branch, null)
            return if (inner.parent != null) inner else AiSentencePlace(last.id, then, branch.size)
        }
        return AiSentencePlace(null, true, steps.size)
    }

    fun pieces(
        value: MonarchAiAutomation,
        catalog: MonarchAiAutomationCatalog,
        problems: List<MonarchAiAutomationProblem>,
        words: AiSentenceVocabulary,
        tail: AiSentenceTail?,
        readOnly: Boolean,
    ): List<AiSentencePiece> = buildList {
        if (value.trigger == null && value.steps.isEmpty()) return@buildList
        fun word(text: String) = add(AiSentencePiece.Word(text))
        fun tag(tag: AiSentenceTag) = add(AiSentencePiece.Tag(tag))

        fun plain(id: String, type: String, params: Map<String, String>, trigger: Boolean) {
            val block = if (trigger) {
                AiAutomationTree.trigger(catalog, type)
            } else {
                AiAutomationTree.action(catalog, type)
            }
            val text = block?.phrase ?: block?.label ?: words.unknown
            tag(AiSentenceTag(id, text, missing = block == null, stepId = id))
            block?.params.orEmpty().forEach { param ->
                val set = AiAutomationTree.valueText(param, params[param.id])
                param.before?.let(::word)
                tag(
                    AiSentenceTag(
                        key = "$id:${param.id}",
                        text = set.ifEmpty { param.placeholder },
                        missing = set.isEmpty() && param.required,
                        quiet = set.isEmpty() && !param.required,
                        stepId = id,
                        param = param,
                    ),
                )
            }
        }

        fun steps(list: List<MonarchAiAutomationStep>, atEnd: Boolean) {
            list.forEachIndexed { index, step ->
                list.getOrNull(index - 1)?.let { after ->
                    val fork = after is MonarchAiAutomationStep.Condition
                    word(if (fork) "; ${words.either}" else ", ${words.next}")
                }
                when (step) {
                    is MonarchAiAutomationStep.Action -> plain(step.id, step.type, step.params, false)
                    is MonarchAiAutomationStep.Condition -> {
                        word(words.condition)
                        val missing = problems.any {
                            it.kind == MonarchAiAutomationProblem.Kind.Condition && it.stepId == step.id
                        }
                        tag(AiSentenceTag(step.id, test(step, catalog, words), missing, stepId = step.id))
                        val last = atEnd && index == list.lastIndex
                        // The end of the sentence is where typing goes on, so an empty branch there is not filled.
                        val open = last && step.otherwise.isEmpty() && tail == null && !readOnly
                        word(",")
                        if (step.then.isNotEmpty()) steps(step.then, open) else if (!open) word(words.nothing)
                        if (step.otherwise.isNotEmpty() || (last && tail == AiSentenceTail.Otherwise)) {
                            word("; ${words.otherwise}")
                            steps(step.otherwise, last)
                        }
                    }
                }
            }
        }

        word(words.whenever)
        val trigger = value.trigger
        if (trigger != null) {
            plain(trigger.id, trigger.type, trigger.params, true)
        } else {
            tag(AiSentenceTag("trigger", words.something, missing = true))
        }
        if (value.steps.isNotEmpty() || !readOnly) word(",")
        steps(value.steps, true)
        if (tail == AiSentenceTail.Either) word("; ${words.either}")
    }

    /** The conditions of a fork in words. */
    fun test(
        step: MonarchAiAutomationStep.Condition,
        catalog: MonarchAiAutomationCatalog,
        words: AiSentenceVocabulary,
    ): String {
        val joiner = if (step.match == MonarchConditionMatch.All) words.conditions.and else words.conditions.or
        return step.conditions.joinToString(" $joiner ") {
            val (field, operator, value) = AiAutomationTree.condition(it, catalog.fields, words.conditions)
            listOf(field, operator, value).filter { part -> part.isNotEmpty() }.joinToString(" ")
        }.ifEmpty { words.anyCase }
    }

    /** What was typed, without the joining words people put between parts. */
    fun typed(query: String, skip: List<String>): String {
        var text = query.trimStart(' ', ',', ';')
        while (true) {
            val word = skip.firstOrNull { text.startsWith("$it ", ignoreCase = true) } ?: return text.trim()
            text = text.drop(word.length).trimStart(' ', ',', ';')
        }
    }

    /** Whether [text] is found in one of [haystacks]. */
    fun matches(text: String, vararg haystacks: String?): Boolean =
        text.isEmpty() || haystacks.any { it?.contains(text, ignoreCase = true) == true }
}
