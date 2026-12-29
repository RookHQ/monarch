@_spi(Experimental) import MonarchUI
import SwiftUI

struct MonarchAiTableChangesSection: CataloguePage {
    static let title = "AI table changes"

    @State private var state = MonarchAiTableChangesState.review

    var body: some View {
        CatalogueCaption("Review, apply, undo")
        MonarchAiTableChanges(
            columns: [
                MonarchAiTableChangesColumn(id: "name", header: "Supplier"),
                MonarchAiTableChangesColumn(id: "delivery", header: "Delivery"),
            ],
            rows: [
                MonarchAiTableChangeRow(
                    id: "alder",
                    kind: .edit,
                    values: ["name": "Alder & Finch", "delivery": "9 days"],
                    changes: ["delivery": "6 days"],
                    reason: "The last five orders arrived within six days."
                ),
                MonarchAiTableChangeRow(
                    id: "kestrel",
                    kind: .add,
                    values: ["name": "Kestrel Print", "delivery": "4 days"]
                ),
            ],
            state: state,
            onUndo: { state = .undone },
            onDiscard: { state = .review },
            onApply: { _ in state = .applied }
        )
    }
}
