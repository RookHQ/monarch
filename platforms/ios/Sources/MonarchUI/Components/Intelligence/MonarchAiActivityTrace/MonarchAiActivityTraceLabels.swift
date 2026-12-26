import Foundation

/// Replacements for the built-in strings of ``MonarchAiActivityTrace``.
///
/// Every property is `nil` by default, which keeps the built-in string.
@_spi(Experimental) public struct MonarchAiActivityTraceLabels: Sendable {
    /// Read by VoiceOver before the summary, to say what the disclosure is. Built in: "Assistant activity:".
    public var prefix: String?
    /// The summary while work goes on and nothing names the current line. Built in: "Working…".
    public var working: String?
    /// The summary once done, from the formatted duration. Built in: "Worked for 42s".
    public var workedFor: (@Sendable (String) -> String)?
    /// The summary once done when no duration is known. Built in: "Worked".
    public var worked: String?
    /// Added to the summary when lines failed, from their number. Built in: "1 failed".
    public var failedCount: (@Sendable (Int) -> String)?
    /// Formats a duration, in whole seconds. Built in: "42s", "1m 5s".
    public var duration: (@Sendable (Int) -> String)?
    /// The spoken name of the list. Built in: "Activity".
    public var list: String?
    /// A reasoning line while it runs. Built in: "Thinking".
    public var thinking: String?
    /// A reasoning line once done. Built in: "Thought".
    public var thought: String?
    /// A reasoning line whose text is withheld. Built in: "Reasoning hidden".
    public var reasoningHidden: String?
    /// A search line while it runs, from the query. Built in: "Searching for “Q3 report”".
    public var searching: (@Sendable (String) -> String)?
    /// A search line once done, from the query. Built in: "Searched for “Q3 report”".
    public var searched: (@Sendable (String) -> String)?
    /// How many sources a search found. Built in: "8 sources".
    public var sources: (@Sendable (Int) -> String)?
    /// The verb before a file name. Built in: "Created", "Edited", "Deleted", "Renamed".
    public var fileAction: (@Sendable (MonarchAiToolFileAction) -> String)?
    /// Read by VoiceOver for "+12". Built in: "12 lines added".
    public var linesAdded: (@Sendable (Int) -> String)?
    /// Read by VoiceOver for "−3". Built in: "3 lines removed".
    public var linesRemoved: (@Sendable (Int) -> String)?
    /// The state words: shown for running and failed lines, read for all. Built in: "In progress",
    /// "Done", "Failed".
    public var state: (@Sendable (MonarchAiActivityState) -> String)?

    /// Replacements for built-in strings. Pass only the ones to replace.
    ///
    /// - Parameters:
    ///   - prefix: Read by VoiceOver before the summary.
    ///   - working: The summary while work goes on and nothing names the current line.
    ///   - workedFor: The summary once done, from the formatted duration.
    ///   - worked: The summary once done when no duration is known.
    ///   - failedCount: Added to the summary when lines failed.
    ///   - duration: Formats a duration, in whole seconds.
    ///   - list: The spoken name of the list.
    ///   - thinking: A reasoning line while it runs.
    ///   - thought: A reasoning line once done.
    ///   - reasoningHidden: A reasoning line whose text is withheld.
    ///   - searching: A search line while it runs.
    ///   - searched: A search line once done.
    ///   - sources: How many sources a search found.
    ///   - fileAction: The verb before a file name.
    ///   - linesAdded: Read by VoiceOver for the lines added.
    ///   - linesRemoved: Read by VoiceOver for the lines removed.
    ///   - state: The state words.
    public init(
        prefix: String? = nil,
        working: String? = nil,
        workedFor: (@Sendable (String) -> String)? = nil,
        worked: String? = nil,
        failedCount: (@Sendable (Int) -> String)? = nil,
        duration: (@Sendable (Int) -> String)? = nil,
        list: String? = nil,
        thinking: String? = nil,
        thought: String? = nil,
        reasoningHidden: String? = nil,
        searching: (@Sendable (String) -> String)? = nil,
        searched: (@Sendable (String) -> String)? = nil,
        sources: (@Sendable (Int) -> String)? = nil,
        fileAction: (@Sendable (MonarchAiToolFileAction) -> String)? = nil,
        linesAdded: (@Sendable (Int) -> String)? = nil,
        linesRemoved: (@Sendable (Int) -> String)? = nil,
        state: (@Sendable (MonarchAiActivityState) -> String)? = nil
    ) {
        self.prefix = prefix
        self.working = working
        self.workedFor = workedFor
        self.worked = worked
        self.failedCount = failedCount
        self.duration = duration
        self.list = list
        self.thinking = thinking
        self.thought = thought
        self.reasoningHidden = reasoningHidden
        self.searching = searching
        self.searched = searched
        self.sources = sources
        self.fileAction = fileAction
        self.linesAdded = linesAdded
        self.linesRemoved = linesRemoved
        self.state = state
    }
}
