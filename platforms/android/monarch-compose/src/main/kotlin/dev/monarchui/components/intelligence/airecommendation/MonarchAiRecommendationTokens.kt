package dev.monarchui.components.intelligence.airecommendation

import androidx.compose.ui.graphics.Color
import androidx.compose.ui.unit.Dp
import androidx.compose.ui.unit.dp
import dev.monarchui.components.intelligence.aiconfidencemeter.MonarchAiConfidenceLevel
import dev.monarchui.theme.MonarchColors
import dev.monarchui.tokens.MonarchTokens

/** Component tokens and the pure logic of MonarchAiRecommendation. */
internal object MonarchAiRecommendationTokens {
    val SectionGap: Dp = MonarchTokens.Space.space3.dp
    val TextGap: Dp = MonarchTokens.Space.space1.dp
    val ActionGap: Dp = MonarchTokens.Space.space2.dp
    val BarGap: Dp = MonarchTokens.Space.space0_5.dp
    val BarWidth: Dp = MonarchTokens.Space.space1.dp
    val BarStep: Dp = MonarchTokens.Space.space1.dp

    const val BARS: Int = 3

    /** How many of the three bars are filled for [level]. */
    fun filled(level: MonarchAiConfidenceLevel): Int = when (level) {
        MonarchAiConfidenceLevel.Low -> 1
        MonarchAiConfidenceLevel.Medium -> 2
        MonarchAiConfidenceLevel.High -> BARS
    }

    /** A filled bar is ink, an empty one the emphasis fill: never a confidence colour. */
    fun barColor(on: Boolean, colors: MonarchColors): Color = if (on) colors.textDefault else colors.bgEmphasis
}
