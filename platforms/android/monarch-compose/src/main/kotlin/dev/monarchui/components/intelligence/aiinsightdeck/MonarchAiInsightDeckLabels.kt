package dev.monarchui.components.intelligence.aiinsightdeck

import androidx.compose.runtime.Immutable
import dev.monarchui.ExperimentalMonarchApi

/** Replacements for every built-in string of `MonarchAiInsightDeck`; `null` keeps the built-in one. */
@ExperimentalMonarchApi
@Immutable
public class MonarchAiInsightDeckLabels(
    public val title: String? = null,
    public val position: ((index: Int, count: Int) -> String)? = null,
    public val announce: ((index: Int, count: Int) -> String)? = null,
    public val previous: String? = null,
    public val next: String? = null,
    public val dismiss: String? = null,
    public val why: String? = null,
    public val loading: String? = null,
    public val empty: String? = null,
    public val error: String? = null,
    public val retry: String? = null,
    public val period: ((from: String, to: String) -> String)? = null,
    public val noValue: String? = null,
)
