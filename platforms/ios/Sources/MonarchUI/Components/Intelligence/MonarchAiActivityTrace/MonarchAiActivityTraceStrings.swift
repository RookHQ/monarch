/// Built-in strings of the activity trace, from the `MonarchAiActivityTrace` strings table.
enum MonarchAiActivityTraceStrings {
    private static let table = "MonarchAiActivityTrace"

    private static func string(_ key: String) -> String {
        MonarchStrings.string("monarch.aiActivityTrace.\(key)", table: table)
    }

    static var prefix: String { string("prefix") }
    static var working: String { string("working") }
    static var worked: String { string("worked") }
    static var list: String { string("list") }
    static var thinking: String { string("thinking") }
    static var thought: String { string("thought") }
    static var reasoningHidden: String { string("reasoningHidden") }

    /// The summary once done. The argument is the formatted duration.
    static func workedFor(_ duration: String) -> String {
        MonarchStrings.string("monarch.aiActivityTrace.workedFor", table: table, duration)
    }

    /// Added to the summary when lines failed.
    static func failedCount(_ count: Int) -> String {
        MonarchStrings.string("monarch.aiActivityTrace.failedCount", table: table, count)
    }

    /// The current line as the summary while work goes on: the line and an ellipsis.
    static func current(_ line: String) -> String {
        MonarchStrings.string("monarch.aiActivityTrace.current", table: table, line)
    }

    /// A search line while it runs.
    static func searching(_ query: String) -> String {
        MonarchStrings.string("monarch.aiActivityTrace.searching", table: table, query)
    }

    /// A search line once done.
    static func searched(_ query: String) -> String {
        MonarchStrings.string("monarch.aiActivityTrace.searched", table: table, query)
    }

    /// How many sources a search found. The second argument is the formatted number.
    static func sources(_ count: Int, _ formatted: String) -> String {
        if count == 1 { return string("sources.one") }
        return MonarchStrings.string("monarch.aiActivityTrace.sources.other", table: table, formatted)
    }

    /// The state word of a line.
    static func state(_ state: MonarchAiActivityState) -> String { string("state.\(state.rawValue)") }

    /// A line of a file edit: the verb and the file name.
    static func edit(_ verb: String, _ name: String) -> String {
        MonarchStrings.string("monarch.aiActivityTrace.edit", table: table, verb, name)
    }
}
