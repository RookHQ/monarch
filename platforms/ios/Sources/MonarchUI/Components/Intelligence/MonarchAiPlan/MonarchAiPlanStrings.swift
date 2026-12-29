/// Built-in strings of the plan, from the `MonarchAiPlan` strings table.
enum MonarchAiPlanStrings {
    private static let table = "MonarchAiPlan"

    private static func string(_ key: String) -> String {
        MonarchStrings.string("monarch.aiPlan.\(key)", table: table)
    }

    /// The title above the steps.
    static var title: String { string("title") }
    static func title(_ decision: MonarchAiPlanDecision) -> String {
        switch decision {
        case .pending: title
        case .approved: string("approvedTitle")
        case .rejected: string("rejectedTitle")
        }
    }
    /// The explanation while the plan waits.
    static var description: String { string("description") }
    /// Added while the plan can be edited.
    static var editHint: String { string("editHint") }
    /// Shown once approved.
    static var approvedNotice: String { string("approvedNotice") }
    /// Shown once rejected.
    static var rejectedNotice: String { string("rejectedNotice") }
    /// The placeholder of an empty step.
    static var stepPlaceholder: String { string("stepPlaceholder") }
    /// The add button.
    static var addStep: String { string("addStep") }
    /// The approve button.
    static var approve: String { string("approve") }
    /// The reject button.
    static var reject: String { string("reject") }
    /// Shown while every step is empty.
    static var emptyPlan: String { string("emptyPlan") }
    /// The button that pauses the run.
    static var pause: String { string("pause") }
    /// The button that resumes a paused run.
    static var resume: String { string("resume") }
    /// The button that stops the run.
    static var stop: String { string("stop") }
    /// Shown on a step that waits for the person.
    static var stepWaiting: String { string("stepWaiting") }
    /// The button that lets a waiting step run.
    static var approveStep: String { string("approveStep") }
    /// The button that leaves a waiting step out.
    static var rejectStep: String { string("rejectStep") }

    /// The state of the run in words.
    static func runState(_ run: MonarchAiPlanRun) -> String { string("run.\(run.rawValue)") }

    /// Where the run is: "Step 2 of 4".
    static func progress(_ position: Int, _ count: Int) -> String {
        MonarchStrings.string("monarch.aiPlan.progress", table: table, position, count)
    }

    /// The line under a step: its time and its detail.
    static func stepProgress(_ time: String, _ detail: String) -> String {
        MonarchStrings.string("monarch.aiPlan.stepProgress", table: table, time, detail)
    }

    /// Announced when a step starts waiting for the person.
    static func waitingFor(_ label: String) -> String {
        MonarchStrings.string("monarch.aiPlan.waitingFor", table: table, label)
    }

    /// The spoken name of a step's text.
    static func stepLabel(_ position: Int) -> String {
        MonarchStrings.string("monarch.aiPlan.stepLabel", table: table, position)
    }

    /// The name of an empty step.
    static func untitledStep(_ position: Int) -> String {
        MonarchStrings.string("monarch.aiPlan.untitledStep", table: table, position)
    }

    /// The spoken name of a drag handle.
    static func reorder(_ label: String) -> String {
        MonarchStrings.string("monarch.aiPlan.reorder", table: table, label)
    }

    /// Announced after a move.
    static func moved(_ label: String, position: Int, total: Int) -> String {
        MonarchStrings.string("monarch.aiPlan.moved", table: table, label, position, total)
    }

    /// The spoken name of a remove button.
    static func remove(_ label: String) -> String {
        MonarchStrings.string("monarch.aiPlan.remove", table: table, label)
    }

    /// Announced after a removal.
    static func removed(_ label: String) -> String {
        MonarchStrings.string("monarch.aiPlan.removed", table: table, label)
    }
}
