package dev.monarchui.components.intelligence.aiinsightcallout

import androidx.compose.ui.graphics.Color
import androidx.compose.ui.unit.Dp
import androidx.compose.ui.unit.dp
import dev.monarchui.R
import dev.monarchui.foundation.MonarchTone
import dev.monarchui.internal.MonarchSurfaceColors
import dev.monarchui.internal.MonarchTonePalette
import dev.monarchui.theme.MonarchColors
import dev.monarchui.tokens.MonarchTokens

/** Component tokens and pure logic of MonarchAiInsightCallout, built from primitives and roles only. */
internal object MonarchAiInsightCalloutTokens {
    /** The gap between the icon, the body and the dismiss button. */
    val Gap: Dp = MonarchTokens.Space.space3.dp

    /** The gap between the parts of the body. */
    val BodyGap: Dp = MonarchTokens.Space.space2.dp

    /** The gap between the title and the origin label, both ways when they wrap. */
    val HeaderGap: Dp = MonarchTokens.Space.space2.dp

    /** The padding inside the callout. */
    val Padding: Dp = MonarchTokens.Space.space3.dp

    /** The gap between the origin icon and its text. */
    val OriginGap: Dp = MonarchTokens.Space.space1.dp

    /** The padding at the start and end of the origin label. */
    val OriginHorizontalPadding: Dp = MonarchTokens.Space.space1_5.dp

    /** The padding above and below the origin label's text. */
    val OriginVerticalPadding: Dp = MonarchTokens.Space.px.dp

    /** The colours of the callout for a tone. */
    data class Surface(val fill: Color, val border: Color, val accent: Color)

    /** The neutral surface with its default border; only the icon takes the tone's strong colour. */
    fun surface(tone: MonarchTone, colors: MonarchColors): Surface =
        Surface(colors.bgSurface, colors.borderDefault, MonarchTonePalette.of(tone, colors).strong)

    /** The origin label, without a border: the assistant's ink for a model-made insight, muted for a rule. */
    fun origin(origin: MonarchAiInsightOrigin, colors: MonarchColors): MonarchSurfaceColors = when (origin) {
        MonarchAiInsightOrigin.Ai -> MonarchSurfaceColors(colors.aiSubtle, colors.aiStrong, null)
        MonarchAiInsightOrigin.Rule -> MonarchSurfaceColors(colors.bgMuted, colors.textMuted, null)
    }

    /** The built-in name of a tone, read before the title, or `null` for the neutral tone, which has none. */
    fun toneResource(tone: MonarchTone): Int? = when (tone) {
        MonarchTone.Neutral, MonarchTone.Accent -> null
        MonarchTone.Ai -> R.string.monarch_internal_tone_ai
        MonarchTone.Info -> R.string.monarch_aiinsightcallout_tone_info
        MonarchTone.Success -> R.string.monarch_aiinsightcallout_tone_success
        MonarchTone.Warning -> R.string.monarch_aiinsightcallout_tone_warning
        MonarchTone.Danger -> R.string.monarch_aiinsightcallout_tone_danger
    }

    /** Whether the title is read with a tone name first, so the tone is never colour alone. */
    fun namesTone(toneName: String?): Boolean = !toneName.isNullOrEmpty()
}
