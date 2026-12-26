/// One question the assistant asks the person.
public struct MonarchAiQuestionItem: Identifiable, Sendable, Hashable, Codable {
    /// The id of the question.
    public var id: String
    /// The question, in plain words.
    public var prompt: String
    /// How it is answered: pick one, pick several, or type.
    public var kind: MonarchAiQuestionKind
    /// The choices of a question that is answered by picking.
    public var options: [MonarchAiQuestionOption]
    /// Whether the person can type their own answer besides the choices.
    public var allowsOther: Bool
    /// Whether the question cannot be skipped.
    public var isRequired: Bool
    /// The placeholder of the text field.
    public var placeholder: String?

    /// A question.
    ///
    /// - Parameters:
    ///   - id: The id of the question.
    ///   - prompt: The question, in plain words.
    ///   - kind: How it is answered.
    ///   - options: The choices of a question that is answered by picking.
    ///   - allowsOther: Whether the person can type their own answer besides the choices.
    ///   - isRequired: Whether the question cannot be skipped.
    ///   - placeholder: The placeholder of the text field.
    public init(
        id: String,
        prompt: String,
        kind: MonarchAiQuestionKind,
        options: [MonarchAiQuestionOption] = [],
        allowsOther: Bool = false,
        isRequired: Bool = false,
        placeholder: String? = nil
    ) {
        self.id = id
        self.prompt = prompt
        self.kind = kind
        self.options = options
        self.allowsOther = allowsOther
        self.isRequired = isRequired
        self.placeholder = placeholder
    }

    private enum CodingKeys: String, CodingKey {
        case id
        case prompt
        case kind
        case options
        case allowsOther = "allowOther"
        case isRequired = "required"
        case placeholder
    }

    /// Decodes the web's shape, where `options`, `allowOther` and `required` are left out unless set.
    public init(from decoder: any Decoder) throws {
        let container = try decoder.container(keyedBy: CodingKeys.self)
        id = try container.decode(String.self, forKey: .id)
        prompt = try container.decode(String.self, forKey: .prompt)
        kind = try container.decode(MonarchAiQuestionKind.self, forKey: .kind)
        options = try container.decodeIfPresent([MonarchAiQuestionOption].self, forKey: .options) ?? []
        allowsOther = try container.decodeIfPresent(Bool.self, forKey: .allowsOther) ?? false
        isRequired = try container.decodeIfPresent(Bool.self, forKey: .isRequired) ?? false
        placeholder = try container.decodeIfPresent(String.self, forKey: .placeholder)
    }

    /// Encodes the web's shape.
    public func encode(to encoder: any Encoder) throws {
        var container = encoder.container(keyedBy: CodingKeys.self)
        try container.encode(id, forKey: .id)
        try container.encode(prompt, forKey: .prompt)
        try container.encode(kind, forKey: .kind)
        if !options.isEmpty { try container.encode(options, forKey: .options) }
        if allowsOther { try container.encode(true, forKey: .allowsOther) }
        if isRequired { try container.encode(true, forKey: .isRequired) }
        try container.encodeIfPresent(placeholder, forKey: .placeholder)
    }
}
