/// Replacements for the built-in strings of ``MonarchAiFlow``.
///
/// Every property is `nil` by default, which keeps the built-in string.
@_spi(Experimental) public struct MonarchAiFlowLabels: Sendable {
    /// The accessible name of the flow. Built in: "Automation".
    public var label: String?
    /// The empty first step. Built in: "Choose a trigger".
    public var chooseTrigger: String?
    /// Shown instead of it when the flow cannot be edited. Built in: "No trigger yet".
    public var noTrigger: String?
    /// Starts a condition. Built in: "If".
    public var ifWord: String?
    /// The name of a condition in a menu. Built in: "If / otherwise".
    public var condition: String?
    /// The branch taken when the conditions hold. Built in: "Yes".
    public var then: String?
    /// The other branch. Built in: "Otherwise".
    public var otherwise: String?
    /// A branch with no steps. Built in: "Nothing happens".
    public var emptyBranch: String?
    /// A condition that tests nothing yet. Built in: "No conditions yet".
    public var noConditions: String?
    /// What is still to be filled in, from the names. Built in: "Channel missing".
    public var missing: (@Sendable (String) -> String)?
    /// A step whose type the catalog no longer has. Built in: "No longer available".
    public var unknown: String?
    /// The button that adds the first step. Built in: "Add the first step".
    public var add: String?
    /// The button that adds a step after another. Built in: "Add a step after Send a message".
    public var addAfter: (@Sendable (String) -> String)?
    /// The name of a step's menu. Built in: "Options for Send a message".
    public var options: (@Sendable (String) -> String)?
    /// Built in: "Move up".
    public var moveUp: String?
    /// Built in: "Move down".
    public var moveDown: String?
    /// Built in: "Remove".
    public var remove: String?
    /// The field that picks another trigger. Built in: "When".
    public var trigger: String?
    /// A choice not made yet. Built in: "Choose…".
    public var choose: String?
    /// The word of a run state. Built in: "Waiting", "Running", "Done", "Failed", "Skipped".
    public var state: (@Sendable (MonarchAiAutomationRunState) -> String)?
    /// Said after a step is removed. Built in: "Send a message removed".
    public var removed: (@Sendable (String) -> String)?
    /// Built in: "Undo".
    public var undo: String?
    /// Announced after Undo. Built in: "Step restored."
    public var restored: String?
    /// Built in: "Loading the automation".
    public var loading: String?
    /// Built in: "Try again".
    public var retry: String?

    /// Replacements for built-in strings. Pass only the ones to replace.
    public init(
        label: String? = nil,
        chooseTrigger: String? = nil,
        noTrigger: String? = nil,
        ifWord: String? = nil,
        condition: String? = nil,
        then: String? = nil,
        otherwise: String? = nil,
        emptyBranch: String? = nil,
        noConditions: String? = nil,
        missing: (@Sendable (String) -> String)? = nil,
        unknown: String? = nil,
        add: String? = nil,
        addAfter: (@Sendable (String) -> String)? = nil,
        options: (@Sendable (String) -> String)? = nil,
        moveUp: String? = nil,
        moveDown: String? = nil,
        remove: String? = nil,
        trigger: String? = nil,
        choose: String? = nil,
        state: (@Sendable (MonarchAiAutomationRunState) -> String)? = nil,
        removed: (@Sendable (String) -> String)? = nil,
        undo: String? = nil,
        restored: String? = nil,
        loading: String? = nil,
        retry: String? = nil
    ) {
        self.label = label
        self.chooseTrigger = chooseTrigger
        self.noTrigger = noTrigger
        self.ifWord = ifWord
        self.condition = condition
        self.then = then
        self.otherwise = otherwise
        self.emptyBranch = emptyBranch
        self.noConditions = noConditions
        self.missing = missing
        self.unknown = unknown
        self.add = add
        self.addAfter = addAfter
        self.options = options
        self.moveUp = moveUp
        self.moveDown = moveDown
        self.remove = remove
        self.trigger = trigger
        self.choose = choose
        self.state = state
        self.removed = removed
        self.undo = undo
        self.restored = restored
        self.loading = loading
        self.retry = retry
    }
}
