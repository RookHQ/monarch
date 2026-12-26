package dev.monarchui.components.intelligence.aiconversation

/** Where a question part is. */
public enum class MonarchAiQuestionState {
    /** Waits for the person's answer. */
    Pending,

    /** The person answered. */
    Answered,

    /** The person skipped every question. */
    Skipped,

    /** The reply ended before the person answered. */
    Cancelled,
}
