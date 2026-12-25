package dev.monarchui.components.intelligence.aiflow

import androidx.compose.runtime.Immutable
import dev.monarchui.ExperimentalMonarchApi

/**
 * What starts an automation.
 *
 * @param id a stable id.
 * @param type the `type` of a trigger in the catalog.
 * @param params the values filled in, by parameter id; numbers as text.
 */
@ExperimentalMonarchApi
@Immutable
public data class MonarchAiAutomationTrigger(
    val id: String,
    val type: String,
    val params: Map<String, String> = emptyMap(),
)
