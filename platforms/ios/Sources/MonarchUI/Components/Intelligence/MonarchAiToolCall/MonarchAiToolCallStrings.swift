/// Built-in strings of the tool call, from the `MonarchAiToolCall` strings table.
enum MonarchAiToolCallStrings {
    private static let table = "MonarchAiToolCall"

    private static func string(_ key: String) -> String {
        MonarchStrings.string("monarch.aiToolCall.\(key)", table: table)
    }

    static var input: String { string("input") }
    static var output: String { string("output") }
    static var error: String { string("error") }
    static var tool: String { string("tool") }
    static var empty: String { string("empty") }
    static var showMore: String { string("showMore") }

    /// The name of a state.
    static func state(_ state: MonarchAiToolCallState) -> String { string("state.\(state.rawValue)") }

    /// The state text of a call whose approval ended without a decision.
    static func approvalOutcome(_ outcome: MonarchAiToolApprovalOutcome) -> String {
        string("approvalOutcome.\(outcome.rawValue)")
    }

    static var groupWaiting: String { string("group.waiting") }
    static var groupSteps: String { string("group.steps") }

    /// The verb before a file name on a file edit.
    static func fileAction(_ action: MonarchAiToolFileAction) -> String { string("fileAction.\(action.rawValue)") }

    /// The title of a file edit: the verb and the file name.
    static func fileEditTitle(_ verb: String, _ name: String) -> String {
        MonarchStrings.string("monarch.aiToolCall.fileEditTitle", table: table, verb, name)
    }

    /// Read for "+12". The second argument is the formatted number.
    static func linesAdded(_ count: Int, _ formatted: String) -> String {
        if count == 1 { return string("linesAdded.one") }
        return MonarchStrings.string("monarch.aiToolCall.linesAdded.other", table: table, formatted)
    }

    /// Read for "−3". The second argument is the formatted number.
    static func linesRemoved(_ count: Int, _ formatted: String) -> String {
        if count == 1 { return string("linesRemoved.one") }
        return MonarchStrings.string("monarch.aiToolCall.linesRemoved.other", table: table, formatted)
    }

    /// The summary of a group once every step ended.
    static func groupRan(_ count: Int) -> String {
        if count == 1 { return string("group.ran.one") }
        return MonarchStrings.string("monarch.aiToolCall.group.ran.other", table: table, count)
    }

    /// The summary of a group while steps run.
    static func groupRunning(_ position: Int, _ count: Int, _ current: String) -> String {
        MonarchStrings.string("monarch.aiToolCall.group.running", table: table, position, count, current)
    }

    /// Added to the summary of a group when steps failed.
    static func groupFailed(_ count: Int) -> String {
        MonarchStrings.string("monarch.aiToolCall.group.failed", table: table, count)
    }

    /// A duration under one minute. The argument is the formatted number of seconds.
    static func seconds(_ value: String) -> String {
        MonarchStrings.string("monarch.aiToolCall.seconds", table: table, value)
    }

    /// A duration of a minute or more.
    static func minutesSeconds(_ minutes: String, _ seconds: String) -> String {
        MonarchStrings.string("monarch.aiToolCall.minutesSeconds", table: table, minutes, seconds)
    }

    /// Announced when the state changes.
    static func stateChanged(_ label: String, _ state: String) -> String {
        MonarchStrings.string("monarch.aiToolCall.stateChanged", table: table, label, state)
    }

    /// Says how much of a long value is shown.
    static func truncated(_ shown: String, _ total: String) -> String {
        MonarchStrings.string("monarch.aiToolCall.truncated", table: table, shown, total)
    }

    /// The tool line in the details: "Tool: search_documents".
    static func toolLine(_ label: String, _ name: String) -> String {
        MonarchStrings.string("monarch.aiToolCall.toolLine", table: table, label, name)
    }

    /// The error line as VoiceOver reads it: "Error: message".
    static func errorLine(_ label: String, _ message: String) -> String {
        MonarchStrings.string("monarch.aiToolCall.errorLine", table: table, label, message)
    }
}
