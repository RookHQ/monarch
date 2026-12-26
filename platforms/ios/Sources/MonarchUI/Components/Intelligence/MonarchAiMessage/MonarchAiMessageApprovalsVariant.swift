/// How ``MonarchAiMessage`` shows several tool calls of one reply that wait for approval.
@_spi(Experimental) public enum MonarchAiMessageApprovalsVariant: String, Sendable, Hashable, CaseIterable {
    /// One approval card for each call, where the call stands.
    case stacked
    /// One at a time with the position ("1 of 3"), in a ``MonarchAiToolApprovalQueue`` where the first
    /// waiting call stands.
    case queue
}
