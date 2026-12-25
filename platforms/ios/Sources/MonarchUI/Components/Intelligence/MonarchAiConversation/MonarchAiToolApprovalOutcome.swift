/// How an approval ended when nobody decided. None of them can be approved any more.
public enum MonarchAiToolApprovalOutcome: String, Sendable, Hashable, Codable, CaseIterable {
    /// The deadline passed on screen.
    case expired
    /// The service stopped waiting for a decision.
    case timedOut = "timed-out"
    /// The decision could not be carried out.
    case failed
}
