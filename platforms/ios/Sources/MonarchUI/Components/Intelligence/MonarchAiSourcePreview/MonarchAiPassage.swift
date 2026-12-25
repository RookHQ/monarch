import Foundation

/// One piece of text the assistant found and may answer from.
@_spi(Experimental) public struct MonarchAiPassage: Identifiable, Sendable, Hashable {
    /// The id of the passage.
    public var id: String
    /// Where in the source it is, for example `Late replies`.
    public var title: String
    /// The text as found.
    public var text: String
    /// The document, page or record it comes from.
    public var source: MonarchAiSourcePart
    /// How much was read, ready to show, for example `264 words`.
    public var size: String?

    /// A passage.
    public init(id: String, title: String, text: String, source: MonarchAiSourcePart, size: String? = nil) {
        self.id = id
        self.title = title
        self.text = text
        self.source = source
        self.size = size
    }
}

/// The words of ``MonarchAiPassageList``. `nil` uses the built-in string.
@_spi(Experimental) public struct MonarchAiPassageListLabels: Sendable {
    /// The heading of the list.
    public var heading: String?
    /// Read for the count.
    public var count: (@Sendable (Int) -> String)?
    /// Read before the source's name on its button or link.
    public var open: (@Sendable (String) -> String)?
    /// Spoken while looking.
    public var loading: String?
    /// Shown when nothing was found.
    public var empty: String?

    /// Labels.
    public init(
        heading: String? = nil,
        count: (@Sendable (Int) -> String)? = nil,
        open: (@Sendable (String) -> String)? = nil,
        loading: String? = nil,
        empty: String? = nil
    ) {
        self.heading = heading
        self.count = count
        self.open = open
        self.loading = loading
        self.empty = empty
    }
}

/// Built-in strings, from the `MonarchAiPassageList` strings table.
enum MonarchAiPassageListStrings {
    private static let table = "MonarchAiPassageList"

    static var heading: String { MonarchStrings.string("monarch.aiPassageList.heading", table: table) }
    static var loading: String { MonarchStrings.string("monarch.aiPassageList.loading", table: table) }
    static var empty: String { MonarchStrings.string("monarch.aiPassageList.empty", table: table) }
    static func open(_ title: String) -> String {
        MonarchStrings.string("monarch.aiPassageList.open", table: table, title)
    }
    static func count(_ count: Int) -> String {
        MonarchStrings.string(
            count == 1 ? "monarch.aiPassageList.count.one" : "monarch.aiPassageList.count.other",
            table: table,
            "\(count)"
        )
    }
}
