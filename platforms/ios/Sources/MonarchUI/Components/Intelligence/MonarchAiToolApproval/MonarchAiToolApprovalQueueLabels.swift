import Foundation

/// Replacements for the built-in strings of ``MonarchAiToolApprovalQueue``.
///
/// Every property is `nil` by default, which keeps the built-in string.
@_spi(Experimental) public struct MonarchAiToolApprovalQueueLabels: Sendable {
    /// The spoken name of the queue. Built in: "Approvals".
    public var label: String?
    /// The visible count, from the number waiting. Built in: "3 approvals waiting".
    public var waiting: (@Sendable (Int) -> String)?
    /// The visible position, from the position counted from 1 and the count. Built in: "1 of 3".
    public var position: (@Sendable (Int, Int) -> String)?
    /// The button that shows the request before this one. Built in: "Previous approval".
    public var previous: String?
    /// The button that shows the request after this one. Built in: "Next approval".
    public var next: String?
    /// Announced when another request comes into view, from the position counted from 1, the count
    /// and the request's title. Built in: "Approval 2 of 3: Send email".
    public var announcement: (@Sendable (Int, Int, String) -> String)?
    /// Spoken name of a request waiting behind, from its place, the count and its title.
    public var show: (@Sendable (Int, Int, String) -> String)?

    /// Replacements for built-in strings. Pass only the ones to replace.
    ///
    /// - Parameters:
    ///   - label: The spoken name of the queue.
    ///   - waiting: The visible count.
    ///   - position: The visible position.
    ///   - previous: The button that shows the request before this one.
    ///   - next: The button that shows the request after this one.
    ///   - announcement: Announced when another request comes into view.
    ///   - show: The spoken name of a request waiting behind.
    public init(
        label: String? = nil,
        waiting: (@Sendable (Int) -> String)? = nil,
        position: (@Sendable (Int, Int) -> String)? = nil,
        previous: String? = nil,
        next: String? = nil,
        announcement: (@Sendable (Int, Int, String) -> String)? = nil,
        show: (@Sendable (Int, Int, String) -> String)? = nil
    ) {
        self.label = label
        self.waiting = waiting
        self.position = position
        self.previous = previous
        self.next = next
        self.announcement = announcement
        self.show = show
    }
}
