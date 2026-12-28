@file:OptIn(ExperimentalMonarchApi::class)

package dev.monarchui.components.intelligence.aiselectionactions

import androidx.compose.ui.graphics.Color
import androidx.compose.ui.text.AnnotatedString
import androidx.compose.ui.text.SpanStyle
import androidx.compose.ui.text.input.OffsetMapping
import androidx.compose.ui.text.input.TransformedText
import androidx.compose.ui.text.input.VisualTransformation
import androidx.compose.ui.unit.Dp
import androidx.compose.ui.unit.dp
import dev.monarchui.ExperimentalMonarchApi
import dev.monarchui.theme.MonarchColors
import dev.monarchui.tokens.MonarchTokens

/** Component tokens and the pure logic of MonarchAiSelectionActions. */
internal object MonarchAiSelectionActionsTokens {
    val SectionGap: Dp = MonarchTokens.Space.space2.dp
    val ActionGap: Dp = MonarchTokens.Space.space2.dp
    val Padding: Dp = MonarchTokens.Space.space3.dp
    val Spinner: Dp = MonarchTokens.Space.space4.dp

    /** The fill of the passage being worked on. */
    fun mark(colors: MonarchColors): Color = colors.aiSubtle

    /** Draws the passage at [start] until [end] on [color]. */
    fun marking(start: Int, end: Int, color: Color): VisualTransformation = VisualTransformation { text ->
        val from = start.coerceIn(0, text.length)
        val to = end.coerceIn(from, text.length)
        val marked = AnnotatedString.Builder(text).apply { addStyle(SpanStyle(background = color), from, to) }
        TransformedText(marked.toAnnotatedString(), OffsetMapping.Identity)
    }

    /** The whole text after putting [after] where [before] was at [start]; `null` when the text has changed. */
    fun replaced(text: String, start: Int, before: String, after: String): String? {
        val there = start >= 0 && text.startsWith(before, start)
        return if (there) text.replaceRange(start, start + before.length, after) else null
    }
}
