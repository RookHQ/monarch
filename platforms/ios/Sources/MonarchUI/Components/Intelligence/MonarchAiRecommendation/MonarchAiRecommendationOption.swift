import Foundation

/// Something the person could choose: the suggestion itself, or another way.
@_spi(Experimental) public struct MonarchAiRecommendationOption: Identifiable, Sendable, Hashable {
    /// The id of the option.
    public var id: String
    /// What it is, for example `Harbour Hall`.
    public var label: String
    /// How it differs, in a few words.
    public var detail: String?

    /// An option.
    public init(id: String, label: String, detail: String? = nil) {
        self.id = id
        self.label = label
        self.detail = detail
    }
}

/// Where the person is with the suggestion.
@_spi(Experimental) public enum MonarchAiRecommendationDecision: Sendable, Hashable {
    /// Not decided yet.
    case pending
    /// Accepted.
    case accepted
    /// Dismissed.
    case dismissed
}
