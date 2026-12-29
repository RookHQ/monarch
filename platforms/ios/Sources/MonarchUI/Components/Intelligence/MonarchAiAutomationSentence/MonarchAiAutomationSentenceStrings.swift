/// Built-in strings of the sentence, from the `MonarchAiAutomationSentence` strings table.
enum MonarchAiAutomationSentenceStrings {
    private static let table = "MonarchAiAutomationSentence"

    static func string(_ key: String) -> String {
        MonarchStrings.string("monarch.aiAutomationSentence.\(key)", table: table)
    }

    static func string(_ key: String, _ argument: String) -> String {
        MonarchStrings.string("monarch.aiAutomationSentence.\(key)", table: table, argument)
    }

    /// Words typing may start with, as one string separated by "|".
    static var skip: [String] { string("skip").split(separator: "|").map(String.init) }
}
