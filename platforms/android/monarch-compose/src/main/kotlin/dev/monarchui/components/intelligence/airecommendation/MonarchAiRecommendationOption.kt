package dev.monarchui.components.intelligence.airecommendation

import androidx.compose.runtime.Immutable
import dev.monarchui.ExperimentalMonarchApi

/**
 * Something the person could choose: the suggestion itself, or another way.
 *
 * @param id returned by `onAccept` when this option is chosen.
 * @param label what it is, such as "Harbour Hall".
 * @param description how it differs, in a few words.
 */
@ExperimentalMonarchApi
@Immutable
public data class MonarchAiRecommendationOption(
    val id: String,
    val label: String,
    val description: String? = null,
)
