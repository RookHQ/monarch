package dev.monarchui.components.charts.linechart

/**
 * Where the x labels of an axis sit, for `MonarchLineChartGeometry.fitLabelIndices`: the first label starts at its
 * point, the last ends at its point and the rest are centred.
 */
internal class AxisLabelBoxes(
    private val positions: List<Float>,
    private val widths: List<Float>,
    private val gap: Float,
    private val last: Int,
) {
    private fun start(i: Int): Float = when (i) {
        0 -> positions[i]
        last -> positions[i] - widths[i]
        else -> positions[i] - widths[i] / 2
    }

    private fun clear(a: Int, b: Int): Boolean = start(a) + widths[a] + gap <= start(b)

    /**
     * The labels every [step] points from the first, with the last point labelled when it fits (in place of the
     * label before it when the two would touch), or `null` when two of them touch.
     */
    fun atStride(step: Int): List<Int>? {
        val out = mutableListOf(0)
        for (i in step..last step step) {
            if (!clear(out.last(), i)) return null
            out += i
        }
        val previous = out.last()
        when {
            previous == last -> Unit
            clear(previous, last) -> out += last
            out.size > 1 && clear(out[out.size - 2], last) -> out[out.size - 1] = last
        }
        return out
    }
}
