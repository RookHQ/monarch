package dev.monarchui.components.intelligence.aiassistantpanel

import androidx.compose.runtime.Immutable

/**
 * One open conversation, shown as a tab in the panel header.
 *
 * @property id a stable id.
 * @property title a few words, such as "Venue options".
 * @property state marks a conversation that works, waits for the person or has a new reply.
 */
@Immutable
public data class MonarchAiAssistantTab(
    public val id: String,
    public val title: String,
    public val state: State? = null,
) {
    /** What a conversation in the background is doing. */
    public enum class State { Working, Waiting, Unread }
}
