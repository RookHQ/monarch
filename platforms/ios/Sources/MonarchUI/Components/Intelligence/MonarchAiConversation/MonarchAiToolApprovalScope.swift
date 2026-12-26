/// How long an approval holds.
public enum MonarchAiToolApprovalScope: String, Sendable, Hashable, Codable, CaseIterable {
    /// This call only.
    case once
    /// The rest of the session: later calls of the same tool in the conversation are not asked again.
    case session
    /// From now on. The app stores it.
    case always
}
