/// How ``MonarchAiThinkingIndicator`` shows that the assistant is working.
public enum MonarchAiThinkingIndicatorVariant: Sendable, Hashable, CaseIterable {
    /// Light passes through the words of the label. The default.
    case shimmer
    /// A pulsing assistant mark before a still label.
    case mark
    /// A small square that makes a quarter turn and rests, before the label.
    case turn
}
