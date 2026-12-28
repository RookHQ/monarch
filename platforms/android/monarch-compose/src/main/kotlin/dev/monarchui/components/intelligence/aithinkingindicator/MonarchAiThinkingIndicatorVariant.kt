package dev.monarchui.components.intelligence.aithinkingindicator

/** How a `MonarchAiThinkingIndicator` shows that the assistant is working. The same names exist on every platform. */
public enum class MonarchAiThinkingIndicatorVariant {
    /** Light passes through the words of the label. The default. */
    Shimmer,

    /** A pulsing assistant mark before a still label. */
    Mark,

    /**
     * The light of [Shimmer], with a small square that makes a quarter turn and
     * rests, for a calm loader on its own.
     */
    Turn,
}
