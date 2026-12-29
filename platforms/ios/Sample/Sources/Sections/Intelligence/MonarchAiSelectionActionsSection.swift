@_spi(Experimental) import MonarchUI
import SwiftUI

struct MonarchAiSelectionActionsSection: CataloguePage {
    static let title = "AI selection actions"

    @State private var text =
        "The spring market moves to the old town hall this year. Volunteers should arrive at eight in the morning."

    var body: some View {
        CatalogueCaption("Select a passage")
        MonarchAiSelectionActions($text, isEditable: true) { request in
            try await Task.sleep(for: .seconds(1))
            return request.action?.kind == .answer
                ? .answer("It asks volunteers to come early.") : .replacement("Volunteers arrive at eight.")
        }
    }
}
