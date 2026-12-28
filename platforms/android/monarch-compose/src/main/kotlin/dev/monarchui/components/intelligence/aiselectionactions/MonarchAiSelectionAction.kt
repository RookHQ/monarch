package dev.monarchui.components.intelligence.aiselectionactions

import androidx.compose.runtime.Composable
import androidx.compose.runtime.Immutable
import androidx.compose.ui.res.stringResource
import dev.monarchui.ExperimentalMonarchApi
import dev.monarchui.R
import dev.monarchui.components.intelligence.aitonepicker.MonarchAiTone

/**
 * A quick action on the selected passage.
 *
 * @param id a stable id.
 * @param label the name on the button.
 * @param answer the action explains rather than edits, so its result changes nothing.
 * @param instruction what is asked for; `null` uses [label].
 * @param group a heading in the menu of more actions.
 */
@ExperimentalMonarchApi
@Immutable
public data class MonarchAiSelectionAction(
    val id: String,
    val label: String,
    val answer: Boolean = false,
    val instruction: String? = null,
    val group: String? = null,
) {
    /** The built-in actions. */
    public companion object {
        /** Explain, Improve, Shorten, Expand, Fix spelling and the built-in tones. */
        @Composable
        public fun defaults(): List<MonarchAiSelectionAction> {
            val tone = stringResource(R.string.monarch_aiselectionactions_tone)
            val rewrite = stringResource(R.string.monarch_aiselectionactions_tone_instruction)
            return listOf(
                MonarchAiSelectionAction("explain", stringResource(R.string.monarch_aiselectionactions_explain), true),
                MonarchAiSelectionAction("improve", stringResource(R.string.monarch_aiselectionactions_improve)),
                MonarchAiSelectionAction("shorten", stringResource(R.string.monarch_aiselectionactions_shorten)),
                MonarchAiSelectionAction("expand", stringResource(R.string.monarch_aiselectionactions_expand)),
                MonarchAiSelectionAction("spelling", stringResource(R.string.monarch_aiselectionactions_spelling)),
            ) + MonarchAiTone.defaults().map {
                MonarchAiSelectionAction(
                    id = "tone-${it.id}",
                    label = it.label,
                    instruction = rewrite.format(it.label, it.detail),
                    group = tone,
                )
            }
        }
    }
}
