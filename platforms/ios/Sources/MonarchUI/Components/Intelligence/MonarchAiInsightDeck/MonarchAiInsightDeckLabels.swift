import Foundation

/// The words of ``MonarchAiInsightDeck``. `nil` uses the built-in string.
@_spi(Experimental) public struct MonarchAiInsightDeckLabels: Sendable {
    /// The title of the card.
    public var title: String?
    /// The visible position, such as `2 of 3`.
    public var position: (@Sendable (Int, Int) -> String)?
    /// The previous button.
    public var previous: String?
    /// The next button.
    public var next: String?
    /// The dismiss button.
    public var dismiss: String?
    /// Announced after an insight is dismissed.
    public var dismissed: String?
    /// Opens the reason and sources.
    public var why: String?
    /// Spoken while loading.
    public var loading: String?
    /// Shown when there are no insights.
    public var empty: String?
    /// Shown when they could not be loaded.
    public var error: String?
    /// The retry button.
    public var retry: String?

    /// Labels.
    public init(
        title: String? = nil,
        position: (@Sendable (Int, Int) -> String)? = nil,
        previous: String? = nil,
        next: String? = nil,
        dismiss: String? = nil,
        dismissed: String? = nil,
        why: String? = nil,
        loading: String? = nil,
        empty: String? = nil,
        error: String? = nil,
        retry: String? = nil
    ) {
        self.title = title
        self.position = position
        self.previous = previous
        self.next = next
        self.dismiss = dismiss
        self.dismissed = dismissed
        self.why = why
        self.loading = loading
        self.empty = empty
        self.error = error
        self.retry = retry
    }
}

/// Built-in strings, from the `MonarchAiInsightDeck` strings table.
enum MonarchAiInsightDeckStrings {
    private static let table = "MonarchAiInsightDeck"

    static func string(_ key: String) -> String {
        MonarchStrings.string("monarch.aiInsightDeck.\(key)", table: table)
    }

    static func position(_ index: Int, _ count: Int) -> String {
        MonarchStrings.string("monarch.aiInsightDeck.position", table: table, "\(index)", "\(count)")
    }

    static func announce(_ index: Int, _ count: Int) -> String {
        MonarchStrings.string("monarch.aiInsightDeck.announce", table: table, "\(index)", "\(count)")
    }

    static func period(_ from: String, _ to: String) -> String {
        MonarchStrings.string("monarch.aiInsightDeck.period", table: table, from, to)
    }
}
