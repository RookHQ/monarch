/// One step of a plan.
public struct MonarchAiPlanStep: Identifiable, Sendable, Hashable, Codable {
    /// The id of the step.
    public var id: String
    /// What the step does.
    public var label: String
    /// Where the step is.
    public var state: MonarchAiPlanStepState
    /// The ISO 8601 time the step started.
    public var startedAt: String?
    /// The ISO 8601 time the step ended.
    public var endedAt: String?
    /// One more line about what the step is doing or did, such as "14 pages".
    public var detail: String?
    /// Whether the step waits for the person's go-ahead before it runs.
    public var isAwaitingApproval: Bool

    /// A step.
    ///
    /// - Parameters:
    ///   - id: The id of the step.
    ///   - label: What the step does.
    ///   - state: Where the step is.
    ///   - startedAt: The ISO 8601 time the step started.
    ///   - endedAt: The ISO 8601 time the step ended.
    ///   - detail: One more line about what the step is doing or did.
    ///   - isAwaitingApproval: Whether the step waits for the person's go-ahead.
    public init(
        id: String,
        label: String,
        state: MonarchAiPlanStepState = .todo,
        startedAt: String? = nil,
        endedAt: String? = nil,
        detail: String? = nil,
        isAwaitingApproval: Bool = false
    ) {
        self.id = id
        self.label = label
        self.state = state
        self.startedAt = startedAt
        self.endedAt = endedAt
        self.detail = detail
        self.isAwaitingApproval = isAwaitingApproval
    }

    private enum CodingKeys: String, CodingKey {
        case id
        case label
        case state
        case startedAt
        case endedAt
        case detail
        case isAwaitingApproval = "awaitingApproval"
    }

    /// Decodes the web's shape, where the times, the detail and `awaitingApproval` are left out unless set.
    public init(from decoder: any Decoder) throws {
        let container = try decoder.container(keyedBy: CodingKeys.self)
        id = try container.decode(String.self, forKey: .id)
        label = try container.decode(String.self, forKey: .label)
        state = try container.decode(MonarchAiPlanStepState.self, forKey: .state)
        startedAt = try container.decodeIfPresent(String.self, forKey: .startedAt)
        endedAt = try container.decodeIfPresent(String.self, forKey: .endedAt)
        detail = try container.decodeIfPresent(String.self, forKey: .detail)
        isAwaitingApproval = try container.decodeIfPresent(Bool.self, forKey: .isAwaitingApproval) ?? false
    }

    /// Encodes the web's shape.
    public func encode(to encoder: any Encoder) throws {
        var container = encoder.container(keyedBy: CodingKeys.self)
        try container.encode(id, forKey: .id)
        try container.encode(label, forKey: .label)
        try container.encode(state, forKey: .state)
        try container.encodeIfPresent(startedAt, forKey: .startedAt)
        try container.encodeIfPresent(endedAt, forKey: .endedAt)
        try container.encodeIfPresent(detail, forKey: .detail)
        if isAwaitingApproval { try container.encode(true, forKey: .isAwaitingApproval) }
    }
}
