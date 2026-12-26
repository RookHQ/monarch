/// Where ``MonarchAiMessage`` shows a reply's reasoning and tool calls.
@_spi(Experimental) public enum MonarchAiMessageActivityVariant: String, Sendable, Hashable, CaseIterable {
    /// Where they happened, each as its own part.
    case parts
    /// Gathered into one ``MonarchAiActivityTrace`` line ("Worked for 42s") that opens, where the first
    /// of them stood. A call that waits for approval keeps its own card.
    case trace
}
