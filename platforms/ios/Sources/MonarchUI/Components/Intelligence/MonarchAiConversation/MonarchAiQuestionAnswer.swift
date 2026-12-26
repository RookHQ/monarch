/// The person's answer to one question. A skipped question has `isSkipped` and nothing else.
public struct MonarchAiQuestionAnswer: Sendable, Hashable, Codable {
    /// The id of the question it answers.
    public var questionId: String
    /// The chosen options: one id for a question with one choice, any number for several.
    public var optionIds: [String]
    /// What the person typed: the answer of a text question, or their own answer besides the choices.
    public var text: String?
    /// Whether the person skipped the question.
    public var isSkipped: Bool

    /// An answer.
    ///
    /// - Parameters:
    ///   - questionId: The id of the question it answers.
    ///   - optionIds: The chosen options.
    ///   - text: What the person typed.
    ///   - isSkipped: Whether the person skipped the question.
    public init(questionId: String, optionIds: [String] = [], text: String? = nil, isSkipped: Bool = false) {
        self.questionId = questionId
        self.optionIds = optionIds
        self.text = text
        self.isSkipped = isSkipped
    }

    private enum CodingKeys: String, CodingKey {
        case questionId
        case optionIds
        case text
        case isSkipped = "skipped"
    }

    /// Decodes the web's shape, where `optionIds` and `skipped` are left out unless set.
    public init(from decoder: any Decoder) throws {
        let container = try decoder.container(keyedBy: CodingKeys.self)
        questionId = try container.decode(String.self, forKey: .questionId)
        optionIds = try container.decodeIfPresent([String].self, forKey: .optionIds) ?? []
        text = try container.decodeIfPresent(String.self, forKey: .text)
        isSkipped = try container.decodeIfPresent(Bool.self, forKey: .isSkipped) ?? false
    }

    /// Encodes the web's shape.
    public func encode(to encoder: any Encoder) throws {
        var container = encoder.container(keyedBy: CodingKeys.self)
        try container.encode(questionId, forKey: .questionId)
        if !optionIds.isEmpty { try container.encode(optionIds, forKey: .optionIds) }
        try container.encodeIfPresent(text, forKey: .text)
        if isSkipped { try container.encode(true, forKey: .isSkipped) }
    }
}
