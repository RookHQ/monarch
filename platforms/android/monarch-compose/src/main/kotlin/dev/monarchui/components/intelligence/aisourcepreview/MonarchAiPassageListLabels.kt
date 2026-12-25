package dev.monarchui.components.intelligence.aisourcepreview

import androidx.compose.runtime.Immutable

/** Replacements for every built-in string of `MonarchAiPassageList`; `null` keeps the built-in one. */
@Immutable
public class MonarchAiPassageListLabels(
    public val heading: String? = null,
    public val count: ((count: Int) -> String)? = null,
    public val open: ((title: String) -> String)? = null,
    public val loading: String? = null,
    public val empty: String? = null,
)
