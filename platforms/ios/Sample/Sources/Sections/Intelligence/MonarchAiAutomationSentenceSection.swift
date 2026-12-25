@_spi(Experimental) import MonarchUI
import SwiftUI

struct MonarchAiAutomationSentenceSection: CataloguePage {
    static let title = "AI automation sentence"

    @State private var automation = MonarchAiAutomation()

    var body: some View {
        CatalogueCaption("Write it, test it, turn it on")
        MonarchAiAutomationSentence(
            $automation,
            catalog: AiFlowSampleData.catalog,
            onEnabledChange: { _, _ in },
            onTest: { _ in
                try? await Task.sleep(for: .seconds(1))
                return MonarchAiAutomationTestResult(isSuccess: true)
            }
        )
    }
}
