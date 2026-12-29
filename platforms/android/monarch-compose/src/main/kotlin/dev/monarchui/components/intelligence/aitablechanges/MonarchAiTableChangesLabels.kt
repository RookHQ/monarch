package dev.monarchui.components.intelligence.aitablechanges

import androidx.compose.runtime.Immutable
import dev.monarchui.ExperimentalMonarchApi

/** Replacements for every built-in string of `MonarchAiTableChanges`; `null` keeps the built-in one. */
@ExperimentalMonarchApi
@Immutable
public class MonarchAiTableChangesLabels(
    public val title: String? = null,
    public val kind: ((MonarchAiTableChangeKind) -> String?)? = null,
    public val leftOut: String? = null,
    public val applied: String? = null,
    public val failed: String? = null,
    public val include: ((kind: String, name: String) -> String)? = null,
    public val includeAll: String? = null,
    public val all: String? = null,
    public val why: String? = null,
    public val whyFor: ((name: String) -> String)? = null,
    public val change: ((before: String, after: String) -> String)? = null,
    public val empty: String? = null,
    public val summary: ((add: Int, remove: Int, edit: Int) -> String)? = null,
    public val noneSelected: String? = null,
    public val apply: ((count: Int) -> String)? = null,
    public val applying: ((count: Int) -> String)? = null,
    public val discard: String? = null,
    public val undo: String? = null,
    public val retry: String? = null,
    public val appliedCount: ((count: Int) -> String)? = null,
    public val partialCount: ((applied: Int, failed: Int) -> String)? = null,
    public val undone: String? = null,
    public val noChanges: String? = null,
)
