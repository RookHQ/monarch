package dev.monarchui.components.intelligence.aiconversation

/** How a question is answered. */
public enum class MonarchAiQuestionKind {
    /** Pick one option. */
    Single,

    /** Pick several options. */
    Multiple,

    /** Type an answer. */
    Text,
}
