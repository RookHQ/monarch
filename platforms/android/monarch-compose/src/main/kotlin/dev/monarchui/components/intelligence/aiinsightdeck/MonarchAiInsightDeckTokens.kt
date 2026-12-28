package dev.monarchui.components.intelligence.aiinsightdeck

import androidx.compose.ui.text.AnnotatedString
import androidx.compose.ui.text.SpanStyle
import androidx.compose.ui.text.buildAnnotatedString
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.withStyle
import androidx.compose.ui.unit.Dp
import androidx.compose.ui.unit.dp
import dev.monarchui.tokens.MonarchTokens

/** Component tokens and the pure logic of MonarchAiInsightDeck. */
internal object MonarchAiInsightDeckTokens {
    val SectionGap: Dp = MonarchTokens.Space.space3.dp
    val TextGap: Dp = MonarchTokens.Space.space1.dp
    val FigureGap: Dp = MonarchTokens.Space.space6.dp
    val ActionGap: Dp = MonarchTokens.Space.space2.dp
    val ChartHeight: Dp = (MonarchTokens.Space.space20 * 2).dp
    val Swipe: Dp = MonarchTokens.Space.space12.dp

    /** The page after [index] going [by] pages; after the last comes the first. */
    fun turned(index: Int, by: Int, count: Int): Int = if (count <= 0) 0 else ((index + by) % count + count) % count

    /** The page in view for a requested [index]. */
    fun clamped(index: Int, count: Int): Int = index.coerceIn(0, maxOf(0, count - 1))

    /** [text] with every occurrence of the [highlights] in a heavier weight. */
    fun emphasised(text: String, highlights: List<String>): AnnotatedString {
        val ranges = mutableListOf<IntRange>()
        var from = 0
        highlights.filter { it.isNotEmpty() }.forEach { piece ->
            val at = text.indexOf(piece, from)
            if (at >= 0) {
                ranges += at until at + piece.length
                from = at + piece.length
            }
        }
        return buildAnnotatedString {
            var done = 0
            ranges.forEach { range ->
                append(text.substring(done, range.first))
                withStyle(SpanStyle(fontWeight = FontWeight.SemiBold)) {
                    append(text.substring(range.first, range.last + 1))
                }
                done = range.last + 1
            }
            append(text.substring(done))
        }
    }

    /** The point at [index] in words, such as "12 May: Returning 61%, New 22%". */
    fun point(chart: PointSource, index: Int, noValue: String): String {
        val values = chart.series.joinToString(", ") { (label, points) ->
            "$label ${points.getOrNull(index)?.let(chart.format) ?: noValue}"
        }
        return "${chart.categories.getOrElse(index) { "" }}: $values"
    }

    /** What [point] reads: the labels, the values and how to write one. */
    class PointSource(
        val categories: List<String>,
        val series: List<Pair<String, List<Double?>>>,
        val format: (Double) -> String,
    )
}
