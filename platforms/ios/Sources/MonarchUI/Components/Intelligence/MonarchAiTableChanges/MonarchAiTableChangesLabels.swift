/// Replacements for the built-in strings of ``MonarchAiTableChanges``.
///
/// Every property is `nil` by default, which keeps the built-in string.
@_spi(Experimental) public struct MonarchAiTableChangesLabels: Sendable {
    /// Built in: "Suggested changes".
    public var title: String?
    /// The word for a kind of change. Built in: "Add", "Remove", "Edit".
    public var kind: (@Sendable (MonarchAiTableChangeKind) -> String)?
    /// Built in: "Left out".
    public var leftOut: String?
    /// Built in: "Applied".
    public var applied: String?
    /// Built in: "Not applied".
    public var failed: String?
    /// Built in: "All".
    public var all: String?
    /// Built in: "Why".
    public var why: String?
    /// Built in: "Discard".
    public var discard: String?
    /// Built in: "Undo".
    public var undo: String?
    /// Built in: "Try again".
    public var retry: String?
    /// The main button, from the number of changes. Built in: "Apply 3 changes".
    public var apply: (@Sendable (Int) -> String)?
    /// Built in: "Changes undone".
    public var undone: String?
    /// Built in: "Nothing selected".
    public var noneSelected: String?
    /// Built in: "Nothing to change".
    public var noChanges: String?

    /// Replacements for built-in strings. Pass only the ones to replace.
    public init(
        title: String? = nil,
        kind: (@Sendable (MonarchAiTableChangeKind) -> String)? = nil,
        leftOut: String? = nil,
        applied: String? = nil,
        failed: String? = nil,
        all: String? = nil,
        why: String? = nil,
        discard: String? = nil,
        undo: String? = nil,
        retry: String? = nil,
        apply: (@Sendable (Int) -> String)? = nil,
        undone: String? = nil,
        noneSelected: String? = nil,
        noChanges: String? = nil
    ) {
        self.title = title
        self.kind = kind
        self.leftOut = leftOut
        self.applied = applied
        self.failed = failed
        self.all = all
        self.why = why
        self.discard = discard
        self.undo = undo
        self.retry = retry
        self.apply = apply
        self.undone = undone
        self.noneSelected = noneSelected
        self.noChanges = noChanges
    }
}
