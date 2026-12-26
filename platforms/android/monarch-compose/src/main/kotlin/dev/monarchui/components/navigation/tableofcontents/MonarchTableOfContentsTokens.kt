package dev.monarchui.components.navigation.tableofcontents

import androidx.compose.ui.graphics.Color
import androidx.compose.ui.unit.Dp
import androidx.compose.ui.unit.dp
import dev.monarchui.theme.MonarchColors
import dev.monarchui.tokens.MonarchTokens

/** A heading's place in the scrolling list, for the spy: its item index and, when visible, its top. */
internal data class MonarchTableOfContentsHeading(val id: String, val index: Int, val top: Int?)

/** Component tokens and the pure logic of MonarchTableOfContents. */
internal object MonarchTableOfContentsTokens {
    /** The share of the viewport, from the top, in which a heading becomes the current section. */
    const val ACTIVE_ZONE: Float = 0.4f

    /** The indent of one level of nesting. */
    val IndentStep: Dp = MonarchTokens.Space.space4.dp

    /** The space between the ends of a row and its text. */
    val RowInset: Dp = MonarchTokens.Space.space2.dp

    /** The space above and below the text of an entry. */
    val VerticalPadding: Dp = MonarchTokens.Space.space2.dp

    /** The gap between the title and the entries. */
    val TitleGap: Dp = MonarchTokens.Space.space2.dp

    /** How many steps an entry is indented: its level below the shallowest level in the list. */
    fun depth(level: Int, items: List<MonarchTableOfContentsItem>): Int {
        val top = items.minOfOrNull { it.level } ?: level
        return (level - top).coerceAtLeast(0)
    }

    /** The text colour of an entry: the default when current, muted when not. */
    fun textColor(current: Boolean, enabled: Boolean, colors: MonarchColors): Color = when {
        !enabled -> colors.textDisabled
        current -> colors.textDefault
        else -> colors.textMuted
    }

    /**
     * The current section: the first heading whose top is between [inset] and 40% of the viewport, else
     * the last heading scrolled above [inset], else none. Headings above the first visible item count as
     * scrolled past; those below the last visible item have not been reached.
     */
    fun current(
        headings: List<MonarchTableOfContentsHeading>,
        firstVisibleIndex: Int,
        viewport: Int,
        inset: Int,
    ): String? {
        val line = inset + ((viewport - inset) * ACTIVE_ZONE).toInt()
        val sorted = headings.sortedBy { it.index }
        sorted.firstOrNull { it.top != null && it.top in inset..line }?.let { return it.id }
        return sorted.lastOrNull { heading ->
            val top = heading.top
            if (top != null) top < inset else heading.index < firstVisibleIndex
        }?.id
    }
}
