/// Where a question the assistant asked is.
public enum MonarchAiQuestionState: String, Sendable, Hashable, Codable, CaseIterable {
    /// Waiting for the person's answer.
    case pending
    /// The person answered.
    case answered
    /// The person skipped it.
    case skipped
    /// The reply ended before the person answered.
    case cancelled
}
