package dev.monarchui.components.intelligence.aisourcepreview

import androidx.compose.runtime.Immutable
import dev.monarchui.components.intelligence.aiconversation.MonarchAiSourcePart

/**
 * One piece of text the assistant found and may answer from.
 *
 * @param id unique within the list.
 * @param title where in the source it is, such as "Late replies" or "Section 4".
 * @param text the text as found.
 * @param source the document, page or record it comes from.
 * @param size how much was read, ready to show, such as "264 words".
 */
@Immutable
public data class MonarchAiPassage(
    val id: String,
    val title: String,
    val text: String,
    val source: MonarchAiSourcePart,
    val size: String? = null,
)
