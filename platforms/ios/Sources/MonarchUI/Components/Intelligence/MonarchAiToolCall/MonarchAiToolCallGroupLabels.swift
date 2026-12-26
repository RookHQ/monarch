import Foundation

/// Replacements for the built-in strings of ``MonarchAiToolCallGroup``.
///
/// Every property is `nil` by default, which keeps the built-in string.
public struct MonarchAiToolCallGroupLabels: Sendable {
    /// The summary once every step ended, from the number of steps. Built in: "Ran 4 steps".
    public var ran: (@Sendable (Int) -> String)?
    /// The summary while steps run, from the position counted from 1, the number of steps and the
    /// current tool. Built in: "Running step 2 of 4: Search documents".
    public var running: (@Sendable (Int, Int, String) -> String)?
    /// The summary while a step waits for the person. Built in: "Waiting for you".
    public var waiting: String?
    /// Added to the summary when steps failed, from their number. Built in: "1 failed".
    public var failed: (@Sendable (Int) -> String)?
    /// The spoken name of the list of steps. Built in: "Steps".
    public var steps: String?
    /// Formats the total time, in seconds. Built in: as ``MonarchAiToolCall``.
    public var formatDuration: (@Sendable (TimeInterval) -> String)?

    /// Replacements for built-in strings. Pass only the ones to replace.
    ///
    /// - Parameters:
    ///   - ran: The summary once every step ended.
    ///   - running: The summary while steps run.
    ///   - waiting: The summary while a step waits for the person.
    ///   - failed: Added to the summary when steps failed.
    ///   - steps: The spoken name of the list of steps.
    ///   - formatDuration: Formats the total time, in seconds.
    public init(
        ran: (@Sendable (Int) -> String)? = nil,
        running: (@Sendable (Int, Int, String) -> String)? = nil,
        waiting: String? = nil,
        failed: (@Sendable (Int) -> String)? = nil,
        steps: String? = nil,
        formatDuration: (@Sendable (TimeInterval) -> String)? = nil
    ) {
        self.ran = ran
        self.running = running
        self.waiting = waiting
        self.failed = failed
        self.steps = steps
        self.formatDuration = formatDuration
    }
}
