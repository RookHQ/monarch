/// How a question the assistant asks is answered.
public enum MonarchAiQuestionKind: String, Sendable, Hashable, Codable, CaseIterable {
    /// Pick one option.
    case single
    /// Pick several options.
    case multiple
    /// Type an answer.
    case text
}
