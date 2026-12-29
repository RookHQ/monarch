package dev.monarchui.components.intelligence.aiflow

import androidx.compose.runtime.Immutable
import dev.monarchui.ExperimentalMonarchApi

/** Replacements for every built-in string of `MonarchAiFlow`; `null` keeps the built-in one. */
@ExperimentalMonarchApi
@Immutable
public class MonarchAiFlowLabels(
    public val label: String? = null,
    public val trigger: String? = null,
    public val action: String? = null,
    public val chooseTrigger: String? = null,
    public val noTrigger: String? = null,
    public val condition: String? = null,
    public val then: String? = null,
    public val otherwise: String? = null,
    public val emptyBranch: String? = null,
    public val noConditions: String? = null,
    public val missing: ((names: String) -> String)? = null,
    public val unknown: String? = null,
    public val add: String? = null,
    public val addAfter: ((step: String) -> String)? = null,
    public val options: ((step: String) -> String)? = null,
    public val moveUp: String? = null,
    public val moveDown: String? = null,
    public val remove: String? = null,
    public val triggerField: String? = null,
    public val choose: String? = null,
    public val states: Map<MonarchAiAutomationStepRun.State, String> = emptyMap(),
    public val moved: ((step: String, position: Int, count: Int, branch: String?) -> String)? = null,
    public val removed: ((step: String) -> String)? = null,
    public val undo: String? = null,
    public val restored: String? = null,
    public val loading: String? = null,
    public val failed: String? = null,
    public val retry: String? = null,
)
