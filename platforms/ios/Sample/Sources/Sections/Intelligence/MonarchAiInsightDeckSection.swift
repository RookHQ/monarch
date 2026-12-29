@_spi(Experimental) import MonarchUI
import SwiftUI

struct MonarchAiInsightDeckSection: CataloguePage {
    static let title = "AI insight deck"

    @State private var insights = [
        MonarchAiInsight(
            id: "returning",
            text: [.words("Returning customers now place "), .figure("61%"), .words(" of orders.")],
            figures: [
                MonarchAiInsightFigure(
                    label: "Returning",
                    value: "61%",
                    change: MonarchAiInsightChange(13, unit: "pt"),
                    series: "a"
                )
            ],
            chart: MonarchAiInsightChart(
                title: "Share of orders by week",
                categories: ["3 Mar", "10 Mar", "17 Mar"],
                series: [MonarchLineChartSeries("a", label: "Returning", values: [48, 55, 61])]
            ),
            question: "What brought them back?",
            reason: "Compared who placed each order with everyone who had ordered before."
        ),
        MonarchAiInsight(
            id: "returns",
            text: [.words("Returns are steady at "), .figure("3%"), .words(" of orders.")]
        ),
    ]

    var body: some View {
        CatalogueCaption("Insights")
        MonarchAiInsightDeck(
            insights,
            onAsk: { _, _ in },
            onDismiss: { gone in insights.removeAll { $0.id == gone.id } }
        )
    }
}
