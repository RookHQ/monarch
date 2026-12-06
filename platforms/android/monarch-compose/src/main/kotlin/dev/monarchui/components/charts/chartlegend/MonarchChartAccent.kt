package dev.monarchui.components.charts.chartlegend

import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.luminance
import dev.monarchui.theme.MonarchColors

/** The product accent as a chart series colour: the rule behind [MonarchChartColor.Accent]. */
internal object MonarchChartAccent {
    /** The non-text contrast a series colour keeps on every chart background (WCAG 1.4.11). */
    const val SERIES_CONTRAST: Double = 3.0

    /**
     * The accent series colour, the same rule as the web's `--mn-color-data-accent`: the accent fill when it
     * meets [SERIES_CONTRAST] on the canvas, surface, raised and subtle backgrounds, otherwise the strong role.
     * The web asks 4.5:1 in the high-contrast themes; there the derived fill of every bundled accent already
     * meets 4.5:1 (checked in `MonarchChartColorTest`), so both platforms pick the same colour.
     */
    fun color(colors: MonarchColors): Color {
        val solid = colors.accentSolid
        val backgrounds = listOf(colors.bgCanvas, colors.bgSurface, colors.bgRaised, colors.bgSubtle)
        return if (backgrounds.all { contrast(solid, it) >= SERIES_CONTRAST }) solid else colors.accentStrong
    }

    /** The flat tint an overlapping area in [slot] is filled with, or `null` for the translucent series colour. */
    fun areaTint(slot: MonarchChartColor, colors: MonarchColors): Color? =
        if (slot == MonarchChartColor.Accent) colors.accentSubtle else null

    /** The WCAG contrast ratio of two opaque colours. */
    fun contrast(a: Color, b: Color): Double {
        val la = a.luminance().toDouble()
        val lb = b.luminance().toDouble()
        return (maxOf(la, lb) + LUMINANCE_FLARE) / (minOf(la, lb) + LUMINANCE_FLARE)
    }

    private const val LUMINANCE_FLARE = 0.05
}
