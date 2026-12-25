/// The steps the assistant intends to take.
public struct MonarchAiPlanPart: Sendable, Hashable, Codable {
    /// A stable id, so a decision or an update can name the plan.
    public var id: String?
    /// The steps, in order.
    public var steps: [MonarchAiPlanStep]
    /// Where the person is with the plan, when the service tracks it:
    /// `pending` waits for Approve or Reject. Without it ``MonarchAiMessage``
    /// treats a plan whose steps have started as approved.
    public var decision: MonarchAiPlanDecision?
    /// Whether the approved plan is running, paused or stopped, when the service tracks it.
    public var runState: MonarchAiPlanRunState?

    /// A plan.
    ///
    /// - Parameters:
    ///   - id: A stable id, so a decision or an update can name the plan.
    ///   - steps: The steps, in order.
    ///   - decision: Where the person is with the plan, when the service tracks it.
    ///   - runState: Whether the approved plan is running, paused or stopped.
    public init(
        id: String? = nil,
        steps: [MonarchAiPlanStep],
        decision: MonarchAiPlanDecision? = nil,
        runState: MonarchAiPlanRunState? = nil
    ) {
        self.id = id
        self.steps = steps
        self.decision = decision
        self.runState = runState
    }
}
