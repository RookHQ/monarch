/// One choice of a question that is answered by picking.
public struct MonarchAiQuestionOption: Identifiable, Sendable, Hashable, Codable {
    /// The id of the option.
    public var id: String
    /// The choice, in plain words.
    public var label: String
    /// One more line under the label.
    public var description: String?

    /// An option.
    ///
    /// - Parameters:
    ///   - id: The id of the option.
    ///   - label: The choice, in plain words.
    ///   - description: One more line under the label.
    public init(id: String, label: String, description: String? = nil) {
        self.id = id
        self.label = label
        self.description = description
    }
}
