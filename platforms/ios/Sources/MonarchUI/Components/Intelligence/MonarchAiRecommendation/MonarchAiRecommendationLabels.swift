import Foundation

/// The words of ``MonarchAiRecommendation``. `nil` uses the built-in string.
@_spi(Experimental) public struct MonarchAiRecommendationLabels: Sendable {
    /// How sure the assistant is, in words, per level.
    public var confidence: [MonarchAiConfidenceLevel: String]
    /// Opens the other options.
    public var alternatives: String?
    /// Marks the option the assistant suggests.
    public var suggested: String?
    /// The accept button.
    public var accept: String?
    /// The dismiss button.
    public var dismiss: String?
    /// Shown once accepted.
    public var accepted: String?
    /// Shown once dismissed.
    public var dismissed: String?

    /// Labels.
    public init(
        confidence: [MonarchAiConfidenceLevel: String] = [:],
        alternatives: String? = nil,
        suggested: String? = nil,
        accept: String? = nil,
        dismiss: String? = nil,
        accepted: String? = nil,
        dismissed: String? = nil
    ) {
        self.confidence = confidence
        self.alternatives = alternatives
        self.suggested = suggested
        self.accept = accept
        self.dismiss = dismiss
        self.accepted = accepted
        self.dismissed = dismissed
    }
}

/// Built-in strings, from the `MonarchAiRecommendation` strings table.
enum MonarchAiRecommendationStrings {
    private static let table = "MonarchAiRecommendation"

    static func string(_ key: String) -> String {
        MonarchStrings.string("monarch.aiRecommendation.\(key)", table: table)
    }

    static func confidence(_ level: MonarchAiConfidenceLevel) -> String {
        switch level {
        case .low: string("low")
        case .medium: string("medium")
        case .high: string("high")
        }
    }
}

/// The decisions behind the card, kept pure so they can be tested.
enum MonarchAiRecommendationTokens {
    /// The filled bars of a level.
    static func bars(_ level: MonarchAiConfidenceLevel) -> Int {
        switch level {
        case .low: 1
        case .medium: 2
        case .high: 3
        }
    }

    /// The suggestion first, then the other ways.
    static func all(
        _ option: MonarchAiRecommendationOption?,
        _ alternatives: [MonarchAiRecommendationOption]
    ) -> [MonarchAiRecommendationOption] {
        (option.map { [$0] } ?? []) + alternatives
    }

    /// Whether Accept can be pressed: with choices and no suggestion, one has to be picked.
    static func canAccept(option: MonarchAiRecommendationOption?, alternatives: Int, chosen: String?) -> Bool {
        option != nil || alternatives == 0 || chosen != nil
    }

    /// The line left after a decision.
    static func outcome(
        _ decision: MonarchAiRecommendationDecision,
        accepted: String,
        dismissed: String,
        taken: String?
    ) -> String {
        guard decision == .accepted else { return dismissed }
        return taken.map { "\(accepted): \($0)" } ?? accepted
    }
}
