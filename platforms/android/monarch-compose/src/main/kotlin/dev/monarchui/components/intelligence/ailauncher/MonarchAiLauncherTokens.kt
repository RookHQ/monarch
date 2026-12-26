package dev.monarchui.components.intelligence.ailauncher

import androidx.compose.ui.graphics.Color
import androidx.compose.ui.unit.Dp
import androidx.compose.ui.unit.dp
import dev.monarchui.internal.MonarchSurfaceColors
import dev.monarchui.theme.MonarchColors
import dev.monarchui.tokens.MonarchTokens

/** The disc, the ring and the turning arc of the working spinner. */
internal data class MonarchAiLauncherSpinnerColors(val container: Color, val track: Color, val content: Color)

/** Component tokens of MonarchAiLauncher, built from primitives and roles only. */
internal object MonarchAiLauncherTokens {
    /** The width of the working spinner's ring and arc. */
    val RingWidth: Dp = MonarchTokens.Space.space0_5.dp

    /** The side of the working spinner. */
    val SpinnerSize: Dp = MonarchTokens.Space.space4.dp

    /** The gap between the icon and the label. */
    val ContentGap: Dp = MonarchTokens.Space.space2.dp

    /** The visible height of the subtle variant. */
    val SubtleHeight: Dp = MonarchTokens.Control.lg.dp

    /** The space at the start and end of the subtle variant, inside its border. */
    val SubtlePadding: Dp = MonarchTokens.Space.space4.dp

    /** The border of the subtle variant. */
    val BorderWidth: Dp = MonarchTokens.Space.px.dp

    /** The degrees the turning part of the working spinner covers. */
    const val SPINNER_ARC: Float = 90f

    /** The degrees of a full turn of the spinner. */
    const val FULL_TURN: Float = 360f

    /** Where the arc starts: the top of the ring. */
    const val ARC_START: Float = -90f

    /** The time the working spinner takes to turn once. */
    const val SPINNER_PERIOD_MILLIS: Int = MonarchTokens.Duration.shimmer

    /** The highest count shown as a number. */
    const val MAX_COUNT: Int = 99

    /** The text of a count badge: the number, "99+" above 99, or `null` for zero or less. */
    fun countText(count: Int): String? = when {
        count <= 0 -> null
        count > MAX_COUNT -> "$MAX_COUNT+"
        else -> count.toString()
    }

    /** Whether the label is shown: as asked, or for the subtle variant only. */
    fun showsLabel(variant: MonarchAiLauncherVariant, showLabel: Boolean?): Boolean =
        showLabel ?: (variant == MonarchAiLauncherVariant.Subtle)

    /** The state TalkBack reads: "Open" while open, then the badge. `null` when there is neither. */
    fun stateDescription(open: Boolean, openLabel: String, badgeLabel: String?): String? =
        listOfNotNull(openLabel.takeIf { open }, badgeLabel).joinToString(", ").ifEmpty { null }

    /** The fill, content and border colours of the button. */
    fun colors(
        variant: MonarchAiLauncherVariant,
        open: Boolean,
        enabled: Boolean,
        pressed: Boolean,
        colors: MonarchColors,
    ): MonarchSurfaceColors = when {
        !enabled -> MonarchSurfaceColors(colors.bgMuted, colors.textDisabled, colors.borderSubtle)
        variant == MonarchAiLauncherVariant.Solid ->
            MonarchSurfaceColors(if (pressed) colors.aiSolidActive else colors.aiSolid, colors.aiOnSolid, null)
        else -> MonarchSurfaceColors(
            if (pressed) colors.bgMuted else colors.bgSurface,
            colors.aiStrong,
            if (open) colors.aiSolid else colors.borderDefault,
        )
    }

    /** The working spinner: the ink arc on a neutral ring over the surface. */
    fun spinnerColors(colors: MonarchColors): MonarchAiLauncherSpinnerColors =
        MonarchAiLauncherSpinnerColors(colors.bgSurface, colors.borderDefault, colors.aiStrong)

    /** The fill and text of the dot and count badges. */
    fun badgeColors(colors: MonarchColors): MonarchSurfaceColors =
        MonarchSurfaceColors(colors.dangerSolid, colors.dangerOnSolid, colors.bgSurface)
}
