package dev.monarchui.components.intelligence.aifinetune

import androidx.compose.runtime.Immutable
import dev.monarchui.ExperimentalMonarchApi

/** Replacements for every built-in string of `MonarchAiFineTune`; `null` keeps the built-in one. */
@ExperimentalMonarchApi
@Immutable
public class MonarchAiFineTuneLabels(
    public val title: String? = null,
    public val undo: String? = null,
    public val reset: String? = null,
    public val on: String? = null,
    public val off: String? = null,
    public val empty: String? = null,
    public val was: ((value: String) -> String)? = null,
    public val accept: ((label: String, value: String) -> String)? = null,
    public val revert: ((label: String, value: String) -> String)? = null,
    public val count: ((count: Int) -> String)? = null,
    public val acceptAll: String? = null,
    public val revertAll: String? = null,
    public val change: ((label: String, now: String, before: String) -> String)? = null,
    public val accepted: ((count: Int) -> String)? = null,
    public val reverted: ((count: Int) -> String)? = null,
    public val undone: String? = null,
    public val resetDone: String? = null,
    public val ask: String? = null,
    public val send: String? = null,
    public val working: String? = null,
)
