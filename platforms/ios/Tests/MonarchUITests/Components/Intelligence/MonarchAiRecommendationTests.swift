import Foundation
import SwiftUI
import Testing

@_spi(Experimental) @testable import MonarchUI

enum MonarchAiRecommendationFixtures: ComponentFixtures {
    static let id = "ai-recommendation"

    static let hall = MonarchAiRecommendationOption(
        id: "hall",
        label: "Harbour Hall",
        detail: "Seats 80, step-free, 12 May"
    )
    static let others = [
        MonarchAiRecommendationOption(id: "loft", label: "The Loft", detail: "Seats 45, closer to the station, 12 May"),
        MonarchAiRecommendationOption(id: "garden", label: "Garden Room", detail: "Seats 100, outdoors, 14 May"),
    ]

    static let fixtures: [Fixture] = [
        Fixture("with alternatives") {
            MonarchAiRecommendation(
                "Book Harbour Hall for 12 May?",
                confidence: .high,
                confidenceReason: "fits all 64 replies",
                option: hall,
                alternatives: others,
                onAccept: { _ in }
            ) {
                Text(
                    "**Harbour Hall** seats 80, is step-free and is free all day. It costs **$420**, within your budget."
                )
            }
        },
        Fixture("alternatives open") {
            MonarchAiRecommendation(
                "Book Harbour Hall for 12 May?",
                confidence: .medium,
                option: hall,
                alternatives: others,
                defaultOpen: true,
                onDismiss: {},
                onAccept: { _ in }
            )
        },
        Fixture("accepted") {
            MonarchAiRecommendation(
                "Book Harbour Hall for 12 May?",
                option: hall,
                alternatives: others,
                decision: .constant(.accepted),
                acceptedOption: "loft",
                onAccept: { _ in }
            )
        },
    ]
}

@Suite("AiRecommendation")
struct MonarchAiRecommendationTests {
    private typealias Tokens = MonarchAiRecommendationTokens

    @Test("The suggestion comes first and confidence has one bar per level")
    func order() {
        let all = Tokens.all(MonarchAiRecommendationFixtures.hall, MonarchAiRecommendationFixtures.others)
        #expect(all.map(\.id) == ["hall", "loft", "garden"])
        #expect(MonarchAiConfidenceLevel.allCases.map(Tokens.bars) == [1, 2, 3])
    }

    @Test("Without a suggestion one of the options has to be picked")
    func accept() {
        #expect(!Tokens.canAccept(option: nil, alternatives: 2, chosen: nil))
        #expect(Tokens.canAccept(option: nil, alternatives: 2, chosen: "loft"))
        #expect(Tokens.canAccept(option: nil, alternatives: 0, chosen: nil))
    }

    @Test("The record names what was taken")
    func outcome() {
        #expect(
            Tokens.outcome(.accepted, accepted: "Accepted", dismissed: "Dismissed", taken: "The Loft")
                == "Accepted: The Loft"
        )
        #expect(Tokens.outcome(.dismissed, accepted: "Accepted", dismissed: "Dismissed", taken: "x") == "Dismissed")
    }
}
