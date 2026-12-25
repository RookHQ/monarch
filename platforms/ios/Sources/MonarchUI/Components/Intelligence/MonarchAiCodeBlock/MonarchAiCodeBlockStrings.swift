/// Built-in strings of the AI code block, from the `MonarchAiCodeBlock` strings table.
enum MonarchAiCodeBlockStrings {
    private static let table = "MonarchAiCodeBlock"

    /// The title of the apply button.
    static var view: String { MonarchStrings.string("monarch.aiCodeBlock.view", table: table) }
    static var viewCode: String { MonarchStrings.string("monarch.aiCodeBlock.viewCode", table: table) }
    static var viewChanges: String { MonarchStrings.string("monarch.aiCodeBlock.viewChanges", table: table) }
    static func added(_ count: Int) -> String {
        MonarchStrings.string("monarch.aiCodeBlock.added", table: table, "\(count)")
    }
    static func removed(_ count: Int) -> String {
        MonarchStrings.string("monarch.aiCodeBlock.removed", table: table, "\(count)")
    }

    static var apply: String { MonarchStrings.string("monarch.aiCodeBlock.apply", table: table) }

    /// The title of the insert button.
    static var insert: String { MonarchStrings.string("monarch.aiCodeBlock.insert", table: table) }

    /// The hint of the actions while the code is still arriving.
    static var incompleteHint: String { MonarchStrings.string("monarch.aiCodeBlock.incompleteHint", table: table) }

    /// The spoken name of an action.
    static func actionLabel(_ title: String, target: String) -> String {
        MonarchStrings.string("monarch.aiCodeBlock.actionLabel", table: table, title, target)
    }
}
