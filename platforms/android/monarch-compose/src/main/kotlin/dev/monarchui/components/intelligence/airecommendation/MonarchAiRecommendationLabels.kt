package dev.monarchui.components.intelligence.airecommendation

import androidx.compose.runtime.Immutable
import dev.monarchui.ExperimentalMonarchApi
import dev.monarchui.components.intelligence.aiconfidencemeter.MonarchAiConfidenceLevel

/** Replacements for every built-in string of `MonarchAiRecommendation`; `null` keeps the built-in one. */
@ExperimentalMonarchApi
@Immutable
public class MonarchAiRecommendationLabels(
    public val confidence: ((MonarchAiConfidenceLevel) -> String?)? = null,
    public val alternatives: String? = null,
    public val options: String? = null,
    public val suggested: String? = null,
    public val accept: String? = null,
    public val dismiss: String? = null,
    public val accepted: String? = null,
    public val dismissed: String? = null,
    public val acceptedOption: ((label: String) -> String)? = null,
)
