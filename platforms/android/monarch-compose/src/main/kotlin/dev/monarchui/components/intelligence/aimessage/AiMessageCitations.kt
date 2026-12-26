package dev.monarchui.components.intelligence.aimessage

import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.ExperimentalLayoutApi
import androidx.compose.foundation.layout.FlowRow
import androidx.compose.runtime.Composable
import dev.monarchui.components.intelligence.aiconversation.MonarchAiCitationPart
import dev.monarchui.components.intelligence.aiconversation.MonarchAiPart
import dev.monarchui.components.intelligence.aiconversation.MonarchAiTextPart

/** Which text part of a message each citation is drawn with. Every function is pure. */
internal object AiMessageCitations {
    /** The citations of [parts] by the index of their text. A part the app draws itself ([custom]) is left alone. */
    fun of(parts: List<MonarchAiPart>, sources: Set<String>, custom: (index: Int) -> Boolean): Map<Int, List<Int>> =
        byText(
            count = parts.size,
            text = { !custom(it) && parts[it] is MonarchAiTextPart },
            citation = { !custom(it) && (parts[it] as? MonarchAiCitationPart)?.sourceId in sources },
        )

    /**
     * The citations drawn with a text part: each citation follows the last text before it, even with a tool call or
     * a source between them, so a marker never stands alone under other work. [text] and [citation] say which parts
     * Monarch draws as text and as a citation. A citation with no text before it is not in the result and keeps its
     * own place.
     */
    fun byText(
        count: Int,
        text: (index: Int) -> Boolean,
        citation: (index: Int) -> Boolean,
    ): Map<Int, List<Int>> {
        val result = mutableMapOf<Int, MutableList<Int>>()
        var last = -1
        repeat(count) { index ->
            if (text(index)) {
                last = index
            } else if (last >= 0 && citation(index)) {
                result.getOrPut(last) { mutableListOf() } += index
            }
        }
        return result
    }
}

/** A text part with the markers of its citations right under its last line. */
@OptIn(ExperimentalLayoutApi::class)
@Composable
internal fun AiMessageCitedText(
    part: MonarchAiPart,
    index: Int,
    citations: List<MonarchAiPart>,
    context: AiMessagePartContext,
) {
    Column {
        AiMessagePart(part, index, context)
        FlowRow {
            citations.forEach { if (it is MonarchAiCitationPart) AiMessageCitation(it, context) }
        }
    }
}
