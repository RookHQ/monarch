/// Built-in strings, from the `MonarchAiTableChanges` strings table.
enum MonarchAiTableChangesStrings {
    private static let table = "MonarchAiTableChanges"

    static func string(_ key: String) -> String {
        MonarchStrings.string("monarch.aiTableChanges.\(key)", table: table)
    }

    static func string(_ key: String, _ argument: String) -> String {
        MonarchStrings.string("monarch.aiTableChanges.\(key)", table: table, argument)
    }

    /// "1 change" or "3 changes" in a sentence with `key.one` and `key.other`.
    static func count(_ key: String, _ count: Int) -> String {
        MonarchStrings.string("monarch.aiTableChanges.\(key).\(count == 1 ? "one" : "other")", table: table, count)
    }

    static func partial(applied: Int, failed: Int) -> String {
        MonarchStrings.string("monarch.aiTableChanges.partial", table: table, applied, failed)
    }
}
