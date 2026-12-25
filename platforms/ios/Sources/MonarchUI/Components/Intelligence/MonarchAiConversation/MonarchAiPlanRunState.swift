/// Whether an approved plan is running, paused or stopped, as the service or the person set it.
public enum MonarchAiPlanRunState: String, Sendable, Hashable, Codable, CaseIterable {
    /// The assistant works through the steps.
    case running
    /// The person paused it.
    case paused
    /// The person stopped it.
    case stopped
}
