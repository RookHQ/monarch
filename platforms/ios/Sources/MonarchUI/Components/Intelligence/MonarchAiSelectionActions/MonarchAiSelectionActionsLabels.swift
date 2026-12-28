/// Replacements for the built-in strings of ``MonarchAiSelectionActions``.
///
/// Every property is `nil` by default, which keeps the built-in string.
@_spi(Experimental) public struct MonarchAiSelectionActionsLabels: Sendable {
    /// The accessible name of the bar. Built in: "Edit selection".
    public var label: String?
    /// The field for a change in the person's words. Built in: "Describe a change".
    public var describe: String?
    /// Built in: "Send".
    public var send: String?
    /// Built in: "More actions".
    public var more: String?
    /// Built in: "Stop".
    public var stop: String?
    /// Built in: "That didn’t work."
    public var failed: String?
    /// Built in: "The text has changed since. Select it again."
    public var changed: String?
    /// Built in: "No change needed."
    public var same: String?
    /// Built in: "Try again".
    public var retry: String?
    /// Built in: "Dismiss".
    public var dismiss: String?
    /// The name of the suggestion. Built in: "Suggested change".
    public var proposal: String?
    /// Built in: "Accept".
    public var accept: String?
    /// Built in: "Reject".
    public var reject: String?
    /// Built in: "Text updated".
    public var accepted: String?
    /// Built in: "Undo".
    public var undo: String?
    /// Built in: "Copy".
    public var copy: String?
    /// Built in: "Done".
    public var done: String?

    /// Replacements for built-in strings. Pass only the ones to replace.
    public init(
        label: String? = nil,
        describe: String? = nil,
        send: String? = nil,
        more: String? = nil,
        stop: String? = nil,
        failed: String? = nil,
        changed: String? = nil,
        same: String? = nil,
        retry: String? = nil,
        dismiss: String? = nil,
        proposal: String? = nil,
        accept: String? = nil,
        reject: String? = nil,
        accepted: String? = nil,
        undo: String? = nil,
        copy: String? = nil,
        done: String? = nil
    ) {
        self.label = label
        self.describe = describe
        self.send = send
        self.more = more
        self.stop = stop
        self.failed = failed
        self.changed = changed
        self.same = same
        self.retry = retry
        self.dismiss = dismiss
        self.proposal = proposal
        self.accept = accept
        self.reject = reject
        self.accepted = accepted
        self.undo = undo
        self.copy = copy
        self.done = done
    }
}
