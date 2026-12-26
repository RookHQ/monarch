/// How ``MonarchAiToolCall`` is drawn.
public enum MonarchAiToolCallVariant: String, Sendable, Hashable, CaseIterable {
    /// The card that opens, with the input and the output.
    case card
    /// One line for dense places: the icon, the summary, the state and the duration, with no details to open.
    case chip
}
