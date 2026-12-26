/// Where ``MonarchAiErrorMessage`` shows its `details`.
public enum MonarchAiErrorDetailsPlacement: String, Sendable, Hashable, CaseIterable {
    /// Collapsed under "Technical details".
    case disclosure
    /// As the description, in place of the kind's built-in text, for a service that already writes
    /// messages people can read.
    case description
}
