@_spi(Experimental) import MonarchUI
import SwiftUI

struct MonarchAiRecommendationSection: CataloguePage {
    static let title = "AI recommendation"

    var body: some View {
        CatalogueCaption("A suggestion with alternatives")
        MonarchAiRecommendation(
            "Book Harbour Hall for 12 May?",
            confidence: .high,
            confidenceReason: "fits all 64 replies",
            option: MonarchAiRecommendationOption(id: "hall", label: "Harbour Hall", detail: "Seats 80"),
            alternatives: [MonarchAiRecommendationOption(id: "loft", label: "The Loft", detail: "Seats 45")],
            onDismiss: {},
            onAccept: { _ in },
            message: {
                Text("Harbour Hall seats 80, is step-free and is free all day.")
            }
        )
    }
}
