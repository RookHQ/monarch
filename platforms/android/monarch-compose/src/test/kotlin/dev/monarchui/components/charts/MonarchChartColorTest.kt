package dev.monarchui.components.charts

import dev.monarchui.components.charts.burndownchart.MonarchBurndownChartTokens
import dev.monarchui.components.charts.chartlegend.MonarchChartAccent
import dev.monarchui.components.charts.chartlegend.MonarchChartColor
import dev.monarchui.components.charts.chartlegend.MonarchChartLegendTokens
import dev.monarchui.components.charts.chartlegend.MonarchChartPalette
import dev.monarchui.components.charts.linechart.MonarchLineChartGeometry
import dev.monarchui.components.charts.linechart.MonarchLineChartTokens
import dev.monarchui.testing.AllThemes
import dev.monarchui.theme.MonarchColors
import dev.monarchui.tokens.MonarchTokens
import kotlin.test.Test
import kotlin.test.assertEquals
import kotlin.test.assertFalse
import kotlin.test.assertNull
import kotlin.test.assertTrue

/** The product accent as a series colour, the accent-first palette and the axis label fitting, as on the web. */
internal class MonarchChartColorTest {
    @Test
    fun theDataPaletteStaysTheDefaultOrder() {
        val slots = (0..5).map { MonarchChartLegendTokens.slot(null, it) }
        assertEquals(
            listOf(
                MonarchChartColor.Data1, MonarchChartColor.Data2, MonarchChartColor.Data3,
                MonarchChartColor.Data4, MonarchChartColor.Data5, MonarchChartColor.Neutral,
            ),
            slots,
        )
    }

    @Test
    fun accentFirstPutsTheAccentFirstThenTheDataPalette() {
        val slots = (0..6).map { MonarchChartLegendTokens.slot(null, it, MonarchChartPalette.AccentFirst) }
        assertEquals(
            listOf(
                MonarchChartColor.Accent, MonarchChartColor.Data1, MonarchChartColor.Data2, MonarchChartColor.Data3,
                MonarchChartColor.Data4, MonarchChartColor.Data5, MonarchChartColor.Neutral,
            ),
            slots,
        )
        // A pinned colour always wins.
        assertEquals(
            MonarchChartColor.Data3,
            MonarchChartLegendTokens.slot(MonarchChartColor.Data3, 0, MonarchChartPalette.AccentFirst),
        )
    }

    @Test
    fun theAccentSeriesColourMeetsTheThemeTargetForEveryBundledAccent() {
        MonarchTokens.Accents.all.forEach { accent ->
            AllThemes.forEach { base ->
                val theme = base.withAccent(accent)
                val colors = MonarchColors(theme.colors)
                val target = if (theme.isHighContrast) HIGH_CONTRAST_TARGET else STANDARD_TARGET
                val backgrounds = listOf(colors.bgCanvas, colors.bgSurface, colors.bgRaised, colors.bgSubtle)
                val chosen = MonarchChartLegendTokens.color(MonarchChartColor.Accent, colors)
                val label = "${accent.id} ${theme.id}"
                backgrounds.forEach {
                    assertTrue(MonarchChartAccent.contrast(chosen, it) >= target, label)
                }
                val solidMeets = backgrounds.all {
                    MonarchChartAccent.contrast(colors.accentSolid, it) >= target
                }
                if (solidMeets) assertEquals(colors.accentSolid, chosen, label)
                assertTrue(chosen == colors.accentSolid || chosen == colors.accentStrong, label)
            }
        }
    }

    @Test
    fun linksKeepsItsBrandGreenAndBaseYellowFallsBackToStrong() {
        val links = MonarchColors(MonarchTokens.light.withAccent(MonarchTokens.Accents.links).colors)
        assertEquals(links.accentSolid, MonarchChartAccent.color(links))
        val base = MonarchColors(MonarchTokens.light.withAccent(MonarchTokens.Accents.base).colors)
        assertEquals(base.accentStrong, MonarchChartAccent.color(base))
    }

    @Test
    fun anOverlappingAccentAreaIsTheFlatAccentTint() {
        AllThemes.forEach { theme ->
            val colors = MonarchColors(theme.colors)
            assertEquals(colors.accentSubtle, MonarchLineChartTokens.areaColor(MonarchChartColor.Accent, colors))
            assertTrue(MonarchLineChartTokens.isTinted(MonarchChartColor.Accent))
            assertFalse(MonarchLineChartTokens.isTinted(MonarchChartColor.Data1))
            assertNull(MonarchChartAccent.areaTint(MonarchChartColor.Data1, colors))
        }
    }

    @Test
    fun theBurndownTakesTheAccentForTheWorkLeft() {
        assertEquals(MonarchChartColor.Data1, MonarchBurndownChartTokens.remainingSlot(MonarchChartPalette.Data))
        val accentFirst = MonarchChartPalette.AccentFirst
        assertEquals(MonarchChartColor.Accent, MonarchBurndownChartTokens.remainingSlot(accentFirst))
        assertEquals(MonarchChartColor.Data1, MonarchBurndownChartTokens.scopeSlot(MonarchChartPalette.AccentFirst))
    }

    @Test
    fun axisLabelsNeverOverlapAtTheStartOfAPhoneWidthAxis() {
        // 30 daily points across about 300px, labelled "Nov 2, 2026" (about 70px each).
        val positions = List(DAYS) { START + it * PLOT / (DAYS - 1) }
        val widths = List(DAYS) { LONG_LABEL }
        val shown = MonarchLineChartGeometry.fitLabelIndices(positions, widths, GAP)
        assertEquals(0, shown.first())
        assertNoOverlap(positions, widths, shown)
        // The even-spacing rule wrote the second label over the first one here.
        val old = MonarchLineChartGeometry.labelIndices(DAYS, PLOT, LONG_LABEL + GAP)
        assertTrue(overlaps(positions, widths, old))
    }

    @Test
    fun axisLabelsMeasureUnevenTimeSpacing() {
        // Nov 2 and Nov 3 one day apart, then a month: the first two would collide ("Nov 2Nov 3").
        val positions = listOf(START, START + DAY_STEP, START + PLOT)
        val widths = listOf(SHORT_LABEL, SHORT_LABEL, SHORT_LABEL)
        assertEquals(listOf(0, 2), MonarchLineChartGeometry.fitLabelIndices(positions, widths, GAP))
    }

    @Test
    fun axisLabelsKeepTheEndsWhenTheyFit() {
        assertEquals(listOf(0, 1), MonarchLineChartGeometry.fitLabelIndices(listOf(0f, PLOT), listOf(20f, 20f), GAP))
        assertEquals(listOf(0), MonarchLineChartGeometry.fitLabelIndices(listOf(0f, 10f), listOf(60f, 60f), GAP))
        assertEquals(emptyList(), MonarchLineChartGeometry.fitLabelIndices(emptyList(), emptyList(), GAP))
    }

    private fun box(positions: List<Float>, widths: List<Float>, i: Int): Pair<Float, Float> {
        val last = positions.size - 1
        val start = when (i) {
            0 -> positions[i]
            last -> positions[i] - widths[i]
            else -> positions[i] - widths[i] / 2
        }
        return start to start + widths[i]
    }

    private fun overlaps(positions: List<Float>, widths: List<Float>, shown: List<Int>): Boolean =
        shown.zipWithNext().any { (a, b) -> box(positions, widths, a).second > box(positions, widths, b).first }

    private fun assertNoOverlap(positions: List<Float>, widths: List<Float>, shown: List<Int>) =
        assertFalse(overlaps(positions, widths, shown), "labels $shown overlap")

    private companion object {
        const val STANDARD_TARGET = 3.0
        const val HIGH_CONTRAST_TARGET = 4.5
        const val DAYS = 30
        const val START = 40f
        const val PLOT = 300f
        const val DAY_STEP = 10f
        const val GAP = 8f
        const val LONG_LABEL = 70f
        const val SHORT_LABEL = 33f
    }
}
