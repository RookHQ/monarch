package dev.monarchui.components.forms.segmentedcontrol

import androidx.compose.ui.graphics.Color
import androidx.compose.ui.text.TextStyle
import androidx.compose.ui.unit.Dp
import androidx.compose.ui.unit.dp
import dev.monarchui.foundation.MonarchTypography
import dev.monarchui.theme.MonarchColors
import dev.monarchui.tokens.MonarchTokens

/** Component tokens of MonarchSegmentedControl, from `segmented-control.css`. */
internal object MonarchSegmentedControlTokens {
    /** The gap between segments: 2dp. */
    val Pad: Dp = MonarchTokens.Space.space0_5.dp

    /** The space around the thumb inside the pill track: 3dp, so the thumb sits inside the track's curve. */
    val Inset: Dp = (MonarchTokens.Space.space0_5 + MonarchTokens.Space.px).dp

    /** The gap between a segment's icon, text, count and suffix: 6dp. */
    val ContentGap: Dp = MonarchTokens.Space.space1_5.dp

    /** The icon size: 16dp. */
    val IconSize: Dp = MonarchTokens.Space.space4.dp

    /** The visible height of the track. */
    fun trackHeight(size: MonarchSegmentedControlSize): Dp = when (size) {
        MonarchSegmentedControlSize.Sm -> MonarchTokens.Control.sm.dp
        MonarchSegmentedControlSize.Md -> MonarchTokens.Control.md.dp
        MonarchSegmentedControlSize.Lg -> MonarchTokens.Control.lg.dp
    }

    /** The visible height of a segment's pill (and of the thumb): the track less the inset on both sides. */
    fun pillHeight(size: MonarchSegmentedControlSize): Dp = trackHeight(size) - Inset * 2

    /** The horizontal padding inside a segment: 10, 12 and 16dp. */
    fun horizontalPadding(size: MonarchSegmentedControlSize): Dp = when (size) {
        MonarchSegmentedControlSize.Sm -> MonarchTokens.Space.space2_5.dp
        MonarchSegmentedControlSize.Md -> MonarchTokens.Space.space3.dp
        MonarchSegmentedControlSize.Lg -> MonarchTokens.Space.space4.dp
    }

    /** Segment text: 14sp medium, 12sp on the small track. */
    fun textStyle(size: MonarchSegmentedControlSize, typography: MonarchTypography): TextStyle =
        if (size == MonarchSegmentedControlSize.Sm) {
            typography.label.copy(fontSize = typography.caption.fontSize)
        } else {
            typography.label
        }

    /** The track: the muted fill, as a pill. */
    fun track(colors: MonarchColors): Color = colors.bgMuted

    /**
     * The thumb under the chosen segment, a pill with the theme's xs shadow. Light: the surface with a subtle
     * hairline, as the web's chosen item. Dark: one surface step up from the track, no border (the step carries it).
     */
    fun indicator(colors: MonarchColors, dark: Boolean): Color = if (dark) colors.bgEmphasis else colors.bgSurface

    /** The thumb's hairline: the subtle border in light themes, none in dark ones. */
    fun indicatorBorder(colors: MonarchColors, dark: Boolean): Color =
        if (dark) Color.Transparent else colors.borderSubtle

    /** The text and icon: default when chosen, muted otherwise, disabled when the segment cannot be used. */
    fun content(selected: Boolean, enabled: Boolean, pressed: Boolean, colors: MonarchColors): Color = when {
        !enabled -> colors.textDisabled
        selected || pressed -> colors.textDefault
        else -> colors.textMuted
    }
}
