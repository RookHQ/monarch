@file:OptIn(ExperimentalMonarchApi::class)

package dev.monarchui.components.intelligence.aiautomationsentence

import android.content.res.Resources
import dev.monarchui.ExperimentalMonarchApi
import dev.monarchui.R
import dev.monarchui.components.intelligence.aiflow.MonarchAiAutomationWords

/** The strings of the sentence: each override from [labels], or the built-in resource. */
internal class AiSentenceWords(
    private val labels: MonarchAiAutomationSentenceLabels,
    private val resources: Resources,
    conditions: MonarchAiAutomationWords,
) {
    private fun string(id: Int, override: String? = null): String = override ?: resources.getString(id)

    val vocabulary = AiSentenceVocabulary(
        whenever = string(R.string.monarch_aiautomationsentence_when),
        condition = string(R.string.monarch_aiautomationsentence_if),
        next = string(R.string.monarch_aiautomationsentence_next),
        otherwise = string(R.string.monarch_aiautomationsentence_otherwise),
        either = string(R.string.monarch_aiautomationsentence_either),
        something = string(R.string.monarch_aiautomationsentence_something),
        nothing = string(R.string.monarch_aiautomationsentence_nothing),
        anyCase = string(R.string.monarch_aiautomationsentence_any_case),
        unknown = string(R.string.monarch_aiautomationsentence_unknown),
        conditions = conditions,
    )

    val title get() = string(R.string.monarch_aiautomationsentence_title, labels.title)
    val write get() = string(R.string.monarch_aiautomationsentence_write, labels.write)
    val start get() = string(R.string.monarch_aiautomationsentence_start, labels.start)
    val act get() = string(R.string.monarch_aiautomationsentence_act, labels.act)
    val more get() = string(R.string.monarch_aiautomationsentence_more, labels.more)
    val actions get() = string(R.string.monarch_aiautomationsentence_actions)
    val condition get() = string(R.string.monarch_aiautomationsentence_condition)
    val noMatch get() = string(R.string.monarch_aiautomationsentence_no_match, labels.noMatch)
    val missingTag get() = string(R.string.monarch_aiautomationsentence_missing_tag)
    val missingTrigger get() = string(R.string.monarch_aiautomationsentence_missing_trigger)
    val missingAction get() = string(R.string.monarch_aiautomationsentence_missing_action)
    val missingCondition get() = string(R.string.monarch_aiautomationsentence_missing_condition)
    val remove get() = string(R.string.monarch_aiautomationsentence_remove, labels.remove)
    val clear get() = string(R.string.monarch_aiautomationsentence_clear, labels.clear)
    val done get() = string(R.string.monarch_aiautomationsentence_done, labels.done)
    val undo get() = string(R.string.monarch_aiautomationsentence_undo, labels.undo)
    val yes get() = string(R.string.monarch_aiautomationsentence_yes)
    val summary get() = string(R.string.monarch_aiautomationsentence_summary)
    val test get() = string(R.string.monarch_aiautomationsentence_test, labels.test)
    val testing get() = string(R.string.monarch_aiautomationsentence_testing, labels.testing)
    val stop get() = string(R.string.monarch_aiautomationsentence_stop, labels.stop)
    val passed get() = string(R.string.monarch_aiautomationsentence_passed, labels.passed)
    val failed get() = string(R.string.monarch_aiautomationsentence_failed, labels.failed)
    val turnOn get() = string(R.string.monarch_aiautomationsentence_turn_on, labels.turnOn)
    val turnOff get() = string(R.string.monarch_aiautomationsentence_turn_off, labels.turnOff)
    val on get() = string(R.string.monarch_aiautomationsentence_on, labels.on)
    val notSaved get() = string(R.string.monarch_aiautomationsentence_not_saved, labels.notSaved)
    val undone get() = string(R.string.monarch_aiautomationsentence_undone, labels.undone)

    fun use(text: String) =
        labels.use?.invoke(text) ?: resources.getString(R.string.monarch_aiautomationsentence_use, text)

    fun missing(names: String) =
        labels.missing?.invoke(names) ?: resources.getString(R.string.monarch_aiautomationsentence_missing, names)

    fun added(name: String) =
        labels.added?.invoke(name) ?: resources.getString(R.string.monarch_aiautomationsentence_added, name)

    fun removed(name: String) =
        labels.removed?.invoke(name) ?: resources.getString(R.string.monarch_aiautomationsentence_removed, name)
}
