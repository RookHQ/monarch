/// Where an approved plan stands as a whole.
@_spi(Experimental) public enum MonarchAiPlanRun: String, Sendable, Hashable, CaseIterable {
    /// The assistant works through the steps.
    case running
    /// A step needs the person's go-ahead.
    case waiting
    /// The person paused it.
    case paused
    /// The person stopped it.
    case stopped
    /// Every step ended and none failed.
    case done
    /// Every step ended and one failed.
    case failed

    /// The run of a plan, from its steps and its run state.
    ///
    /// - Parameters:
    ///   - part: The plan.
    ///   - runState: Replaces the part's own run state, when the app controls it.
    public init(_ part: MonarchAiPlanPart, runState: MonarchAiPlanRunState? = nil) {
        let control = runState ?? part.runState
        let hasEnded = { (step: MonarchAiPlanStep) in MonarchAiPlanTokens.hasEnded(step.state) }
        if control == .stopped {
            self = .stopped
        } else if !part.steps.isEmpty, part.steps.allSatisfy(hasEnded) {
            self = part.steps.contains { $0.state == .failed } ? .failed : .done
        } else if part.steps.contains(where: { $0.isAwaitingApproval && !hasEnded($0) }) {
            self = .waiting
        } else {
            self = control == .paused ? .paused : .running
        }
    }

    /// Whether nothing more will run: stopped, done or failed.
    public var hasEnded: Bool { self == .stopped || self == .done || self == .failed }
}
