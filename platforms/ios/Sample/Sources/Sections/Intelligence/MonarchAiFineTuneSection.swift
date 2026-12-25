@_spi(Experimental) import MonarchUI
import SwiftUI

struct MonarchAiFineTuneSection: CataloguePage {
    static let title = "AI fine tune"

    @State private var values: [String: MonarchAiFineTuneValue] = ["padding": .number(16), "outline": .flag(true)]
    @State private var proposal: MonarchAiFineTuneProposal?

    var body: some View {
        CatalogueCaption("Adjust, or ask")
        MonarchAiFineTune(
            $values,
            sections: [
                MonarchAiFineTuneSection(
                    id: "layout",
                    title: "Layout",
                    fields: [
                        MonarchAiFineTuneField(
                            id: "padding",
                            label: "Padding",
                            kind: .number(range: 0...48, step: 4, unit: "px")
                        ),
                        MonarchAiFineTuneField(id: "outline", label: "Outline", kind: .toggle),
                    ]
                )
            ],
            title: "Notice",
            proposal: proposal,
            onAsk: { _ in
                proposal = MonarchAiFineTuneProposal(
                    id: "more-room",
                    note: "More room around the text.",
                    values: ["padding": .number(24)]
                )
            }
        )
    }
}
