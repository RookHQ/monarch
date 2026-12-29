package dev.monarchui.components.intelligence.aifinetune

import androidx.compose.runtime.Immutable
import androidx.compose.ui.graphics.Color
import dev.monarchui.ExperimentalMonarchApi

/**
 * One choice of a choice or colour property.
 *
 * @param value what is stored.
 * @param label what is read.
 * @param swatch for a colour, the colour the app's token resolves to.
 */
@ExperimentalMonarchApi
@Immutable
public data class MonarchAiFineTuneOption(
    val value: String,
    val label: String,
    val swatch: Color? = null,
)
