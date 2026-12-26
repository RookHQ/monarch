import Foundation

/// Replacements for the built-in strings of ``MonarchAiToolCall``.
///
/// Every property is `nil` by default, which keeps the built-in string.
public struct MonarchAiToolCallLabels: Sendable {
    /// The name of a state. Built in: "Waiting for approval", "Waiting for result",
    /// "Running", "Done", "Failed", "Denied", "Cancelled".
    public var state: (@Sendable (MonarchAiToolCallState) -> String)?
    /// The state text of a call whose approval ended without a decision. Built in: "Approval expired",
    /// "Approval timed out", "Approval failed".
    public var approvalOutcome: (@Sendable (MonarchAiToolApprovalOutcome) -> String)?
    /// The verb before a file name on a file edit. Built in: "Created", "Edited", "Deleted", "Renamed".
    public var fileAction: (@Sendable (MonarchAiToolFileAction) -> String)?
    /// Read by VoiceOver for "+12". Built in: "12 lines added".
    public var linesAdded: (@Sendable (Int) -> String)?
    /// Read by VoiceOver for "−3". Built in: "3 lines removed".
    public var linesRemoved: (@Sendable (Int) -> String)?
    /// Formats how long the call took, in seconds. Built in: "0.4s", "12s", "2m 05s".
    public var formatDuration: (@Sendable (TimeInterval) -> String)?
    /// The heading above the arguments. Built in: "Input".
    public var input: String?
    /// The heading above the result. Built in: "Output".
    public var output: String?
    /// Read before the error text. Built in: "Error".
    public var error: String?
    /// Names the tool in the details. Built in: "Tool".
    public var tool: String?
    /// Shown when the call has no input and no output yet. Built in: "No details yet."
    public var empty: String?
    /// Announced when the state changes, from the tool's label and the state's
    /// name. Built in: "Search documents: Done".
    public var stateChanged: (@Sendable (String, String) -> String)?
    /// The button that shows the rest of a long value. Built in: "Show all".
    public var showMore: String?
    /// Says how much is hidden, from the shown and total characters.
    /// Built in: "Showing 4,000 of 52,113 characters".
    public var truncated: (@Sendable (Int, Int) -> String)?

    /// Replacements for built-in strings. Pass only the ones to replace.
    ///
    /// - Parameters:
    ///   - state: The name of a state.
    ///   - formatDuration: Formats how long the call took, in seconds.
    ///   - input: The heading above the arguments.
    ///   - output: The heading above the result.
    ///   - error: Read before the error text.
    ///   - tool: Names the tool in the details.
    ///   - empty: Shown when the call has no input and no output yet.
    ///   - stateChanged: Announced when the state changes.
    ///   - showMore: The button that shows the rest of a long value.
    ///   - truncated: Says how much of a long value is hidden.
    ///   - approvalOutcome: The state text of a call whose approval ended without a decision.
    ///   - fileAction: The verb before a file name on a file edit.
    ///   - linesAdded: Read by VoiceOver for the lines added.
    ///   - linesRemoved: Read by VoiceOver for the lines removed.
    public init(
        state: (@Sendable (MonarchAiToolCallState) -> String)? = nil,
        formatDuration: (@Sendable (TimeInterval) -> String)? = nil,
        input: String? = nil,
        output: String? = nil,
        error: String? = nil,
        tool: String? = nil,
        empty: String? = nil,
        stateChanged: (@Sendable (String, String) -> String)? = nil,
        showMore: String? = nil,
        truncated: (@Sendable (Int, Int) -> String)? = nil,
        approvalOutcome: (@Sendable (MonarchAiToolApprovalOutcome) -> String)? = nil,
        fileAction: (@Sendable (MonarchAiToolFileAction) -> String)? = nil,
        linesAdded: (@Sendable (Int) -> String)? = nil,
        linesRemoved: (@Sendable (Int) -> String)? = nil
    ) {
        self.state = state
        self.formatDuration = formatDuration
        self.input = input
        self.output = output
        self.error = error
        self.tool = tool
        self.empty = empty
        self.stateChanged = stateChanged
        self.showMore = showMore
        self.truncated = truncated
        self.approvalOutcome = approvalOutcome
        self.fileAction = fileAction
        self.linesAdded = linesAdded
        self.linesRemoved = linesRemoved
    }
}
