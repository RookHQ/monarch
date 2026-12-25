/// How ``MonarchAiMessage`` draws tool calls and plans.
@_spi(Experimental) public enum MonarchAiMessagePartsVariant: String, Sendable, Hashable, CaseIterable {
    /// The full components: a tool call is a ``MonarchAiToolCall`` card with
    /// the tool in plain words, its state, its duration and the input and
    /// output on expand; a plan can be approved or rejected when the message
    /// has plan handlers.
    case rich
    /// One quiet line per tool call and a read-only step list for a plan,
    /// for dense places such as a side panel or a log.
    case compact
}
