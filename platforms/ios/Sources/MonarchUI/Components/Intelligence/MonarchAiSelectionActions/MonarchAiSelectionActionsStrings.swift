/// Built-in strings, from the `MonarchAiSelectionActions` strings table.
enum MonarchAiSelectionActionsStrings {
    private static let table = "MonarchAiSelectionActions"

    static let string: @Sendable (String) -> String = { key in
        MonarchStrings.string("monarch.aiSelectionActions.\(key)", table: table)
    }

    static func working(_ action: String) -> String {
        MonarchStrings.string("monarch.aiSelectionActions.working", table: table, action)
    }
}
