package dev.monarchui.components.intelligence.aiflow

import androidx.compose.runtime.Immutable
import dev.monarchui.components.forms.select.MonarchSelectOption
import dev.monarchui.ExperimentalMonarchApi

/**
 * One part of a trigger or action the person fills in.
 *
 * @param id the key in the step's params.
 * @param label its name, such as "Channel".
 * @param placeholder words that stand in for it in a sentence until it is set, such as "a channel".
 * @param before words before it in a sentence, such as "to".
 * @param options what can be chosen; empty means the person types the value.
 * @param number the typed value is a number.
 * @param required false when the step works without it.
 */
@ExperimentalMonarchApi
@Immutable
public data class MonarchAiAutomationParam(
    val id: String,
    val label: String,
    val placeholder: String,
    val before: String? = null,
    val options: List<MonarchSelectOption<String>> = emptyList(),
    val number: Boolean = false,
    val required: Boolean = true,
)
