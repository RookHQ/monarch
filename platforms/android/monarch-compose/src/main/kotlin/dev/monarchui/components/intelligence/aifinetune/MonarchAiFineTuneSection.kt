package dev.monarchui.components.intelligence.aifinetune

import androidx.compose.runtime.Immutable
import dev.monarchui.ExperimentalMonarchApi

/** A group of properties, with an optional heading. */
@ExperimentalMonarchApi
@Immutable
public data class MonarchAiFineTuneSection(
    val id: String,
    val fields: List<MonarchAiFineTuneField>,
    val title: String? = null,
)
