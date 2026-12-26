package dev.monarchui.components.intelligence.aimessage

/** Where a `MonarchAiMessage` shows what the assistant did for a reply. */
public enum class MonarchAiMessageActivityVariant {
    /** Reasoning and tool calls are shown where they happened. */
    Parts,

    /**
     * All of a reply's reasoning and tool calls are gathered into one `MonarchAiActivityTrace` line ("Worked for
     * 42s") that opens, where the first of them stood. Only in the rich variant; a call waiting for approval keeps
     * its own card.
     */
    Trace,
}
