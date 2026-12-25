/// Built-in strings of the tool approval, from the `MonarchAiToolApproval` strings table.
enum MonarchAiToolApprovalStrings {
    private static let table = "MonarchAiToolApproval"

    private static func string(_ key: String) -> String {
        MonarchStrings.string("monarch.aiToolApproval.\(key)", table: table)
    }

    static var eyebrow: String { string("eyebrow") }
    static func queueShow(_ position: Int, _ count: Int, _ title: String) -> String {
        MonarchStrings.string("monarch.aiToolApproval.queue.show", table: table, position, count, title)
    }

    static var askAgain: String {
        MonarchStrings.string("monarch.aiToolApproval.askAgain", table: table)
    }

    static var arguments: String { string("arguments") }
    static var noArguments: String { string("noArguments") }
    static var emptyValue: String { string("emptyValue") }
    static var approve: String { string("approve") }
    static var deny: String { string("deny") }
    static var editArguments: String { string("editArguments") }
    static var discardEdits: String { string("discardEdits") }
    static var argumentsJSON: String { string("argumentsJSON") }
    static var invalidJSON: String { string("invalidJSON") }
    static var addReason: String { string("addReason") }
    static var reason: String { string("reason") }
    static var alwaysAllow: String { string("alwaysAllow") }
    static var approved: String { string("approved") }
    static var denied: String { string("denied") }
    static var cancelled: String { string("cancelled") }

    static var expired: String { string("expired") }
    static var timedOut: String { string("timedOut") }
    static var failed: String { string("failed") }
    static var scope: String { string("scope") }
    static var queueLabel: String { string("queue.label") }
    static var queuePrevious: String { string("queue.previous") }
    static var queueNext: String { string("queue.next") }

    /// The line under an approval that ended without a decision.
    static func outcomeDetail(_ outcome: MonarchAiToolApprovalOutcome) -> String {
        string("outcomeDetail.\(outcome.rawValue)")
    }

    /// The name of a scope choice.
    static func scopeName(_ scope: MonarchAiToolApprovalScope) -> String { string("scope.\(scope.rawValue)") }

    /// The visible countdown. The argument is the formatted time left.
    static func expiresIn(_ time: String) -> String {
        MonarchStrings.string("monarch.aiToolApproval.expiresIn", table: table, time)
    }

    /// Announced at a few moments of the countdown: one minute, else the seconds left.
    static func expiresSoon(_ seconds: Int) -> String {
        if seconds >= 60 { return string("expiresSoon.minute") }
        return MonarchStrings.string("monarch.aiToolApproval.expiresSoon.seconds", table: table, seconds)
    }

    /// The visible count of a queue: "3 approvals waiting".
    static func queueWaiting(_ count: Int) -> String {
        if count == 1 { return string("queue.waiting.one") }
        return MonarchStrings.string("monarch.aiToolApproval.queue.waiting.other", table: table, count)
    }

    /// The visible position in a queue: "1 of 3".
    static func queuePosition(_ index: Int, of count: Int) -> String {
        MonarchStrings.string("monarch.aiToolApproval.queue.position", table: table, index, count)
    }

    /// Announced when another request comes into view: "Approval 2 of 3: Send email".
    static func queueAnnouncement(_ index: Int, of count: Int, title: String) -> String {
        MonarchStrings.string("monarch.aiToolApproval.queue.announcement", table: table, index, count, title)
    }

    /// The risk badge text.
    static func risk(_ risk: MonarchAiToolCallRisk) -> String { string("risk.\(risk.rawValue)") }

    /// The built-in consequence line: only a destructive call has one.
    static func consequence(_ risk: MonarchAiToolCallRisk) -> String? {
        risk == .destructive ? string("consequence.destructive") : nil
    }

    /// Announced when the card appears.
    static func announce(_ title: String) -> String {
        MonarchStrings.string("monarch.aiToolApproval.announce", table: table, title)
    }
}
