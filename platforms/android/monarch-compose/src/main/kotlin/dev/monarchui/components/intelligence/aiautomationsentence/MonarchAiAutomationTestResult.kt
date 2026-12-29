package dev.monarchui.components.intelligence.aiautomationsentence

import androidx.compose.runtime.Immutable
import dev.monarchui.ExperimentalMonarchApi
import dev.monarchui.components.intelligence.aiflow.MonarchAiAutomationStepRun

/**
 * How a test run went.
 *
 * @param ok it worked.
 * @param message what to say about it; `null` uses the built-in words.
 * @param steps how each step went, by step id.
 */
@ExperimentalMonarchApi
@Immutable
public data class MonarchAiAutomationTestResult(
    val ok: Boolean,
    val message: String? = null,
    val steps: Map<String, MonarchAiAutomationStepRun> = emptyMap(),
)
