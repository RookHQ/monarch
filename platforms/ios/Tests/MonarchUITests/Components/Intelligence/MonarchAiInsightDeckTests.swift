import Foundation
import SwiftUI
import Testing

@_spi(Experimental) @testable import MonarchUI

enum MonarchAiInsightDeckFixtures: ComponentFixtures {
    static let id = "ai-insight-deck"

    static let weeks = ["3 Mar", "10 Mar", "17 Mar", "24 Mar", "31 Mar", "7 Apr", "14 Apr", "21 Apr"]
    static let percent: @Sendable (Double) -> String = { "\(Int(($0 * 100).rounded()))%" }

    static let insights = [
        MonarchAiInsight(
            id: "returning",
            text: [
                .words("Returning customers now place "), .figure("61%"), .words(" of orders, up from "),
                .figure("48%"), .words(" seven weeks ago."),
            ],
            figures: [
                MonarchAiInsightFigure(
                    label: "Returning",
                    value: "61%",
                    change: MonarchAiInsightChange(13, unit: "pt"),
                    series: "a"
                ),
                MonarchAiInsightFigure(
                    label: "New",
                    value: "39%",
                    change: MonarchAiInsightChange(-13, unit: "pt", goodDirection: .neither),
                    series: "b"
                ),
            ],
            chart: MonarchAiInsightChart(
                title: "Share of orders by week",
                categories: weeks,
                series: [
                    MonarchLineChartSeries(
                        "a",
                        label: "Returning",
                        values: [0.48, 0.49, 0.52, 0.51, 0.55, 0.57, 0.6, 0.61]
                    ),
                    MonarchLineChartSeries(
                        "b",
                        label: "New",
                        values: [0.52, 0.51, 0.48, 0.49, 0.45, 0.43, 0.4, 0.39],
                        isDashed: true
                    ),
                ],
                xTitle: "Week of",
                valueDomain: 0...1,
                formatValue: percent
            ),
            question: "What brought them back?",
            reason: "Compared who placed each order since 3 March with everyone who had ordered before.",
            sources: [
                MonarchAiSourceListItem(
                    MonarchAiSourcePart(id: "s1", title: "Orders, 3 March to 27 April", kind: .record)
                )
            ]
        ),
        MonarchAiInsight(
            id: "returns",
            text: [.words("Returns are steady at "), .figure("3%"), .words(" of orders.")]
        ),
    ]

    static let fixtures: [Fixture] = [
        Fixture("an insight with its chart") {
            MonarchAiInsightDeck(insights, onAsk: { _, _ in }, onDismiss: { _ in })
        },
        Fixture("loading") { MonarchAiInsightDeck([], status: .loading) },
        Fixture("nothing to show") { MonarchAiInsightDeck([]) },
        Fixture("did not load") { MonarchAiInsightDeck([], status: .error, onRetry: {}) },
    ]
}

@Suite("AiInsightDeck")
struct MonarchAiInsightDeckTests {
    private typealias Tokens = MonarchAiInsightDeckTokens
    private let first = MonarchAiInsightDeckFixtures.insights[0]

    @Test("Pages wrap round and stay inside the list")
    func paging() {
        #expect(Tokens.turned(2, by: 1, count: 3) == 0)
        #expect(Tokens.turned(0, by: -1, count: 3) == 2)
        #expect(Tokens.page(5, count: 3) == 2)
        #expect(Tokens.page(0, count: 0) == 0)
    }

    @Test("The sentence and each point read in words")
    func words() {
        #expect(
            Tokens.plain(first.text) == "Returning customers now place 61% of orders, up from 48% seven weeks ago."
        )
        #expect(Tokens.point(0, chart: first.chart!, noValue: "no value") == "3 Mar: Returning 48%, New 52%")
        #expect(Tokens.point(20, chart: first.chart!, noValue: "no value") == nil)
    }

    @Test("Figures that name every line stand in for the legend")
    func legend() {
        #expect(Tokens.figuresAreLegend(first))
        #expect(!Tokens.figuresAreLegend(MonarchAiInsightDeckFixtures.insights[1]))
    }

    @Test("A change is signed and carries its unit")
    func change() {
        let english = Locale(identifier: "en_US")
        #expect(Tokens.change(13, unit: "pt", locale: english) == "13 pt")
        #expect(Tokens.change(0, unit: nil, locale: english) == "0")
    }
}
