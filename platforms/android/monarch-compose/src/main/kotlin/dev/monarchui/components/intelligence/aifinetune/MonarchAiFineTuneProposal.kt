package dev.monarchui.components.intelligence.aifinetune

import androidx.compose.runtime.Immutable
import dev.monarchui.ExperimentalMonarchApi

/**
 * What the assistant suggests. It counts only once accepted.
 *
 * @param id a new id starts a new review.
 * @param values the suggested values by field id.
 * @param note what the assistant says about them.
 */
@ExperimentalMonarchApi
@Immutable
public data class MonarchAiFineTuneProposal(
    val id: String,
    val values: Map<String, MonarchAiFineTuneValue>,
    val note: String? = null,
)
