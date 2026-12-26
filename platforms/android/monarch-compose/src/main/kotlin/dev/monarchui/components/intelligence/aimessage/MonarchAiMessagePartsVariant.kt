package dev.monarchui.components.intelligence.aimessage

/** How a `MonarchAiMessage` draws tool calls and plans. */
public enum class MonarchAiMessagePartsVariant {
    /**
     * The full components: a tool call is a `MonarchAiToolCall` card with its name in plain words, its state, its
     * duration and, on expand, its input and output; a plan with a plan handler is a `MonarchAiPlan` with Approve
     * and Reject.
     */
    Rich,

    /** One-line rows: a tool call is its name as the model called it, its state and its duration. */
    Compact,
}
