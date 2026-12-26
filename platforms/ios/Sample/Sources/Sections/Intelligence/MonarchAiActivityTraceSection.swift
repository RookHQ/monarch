@_spi(Experimental) import MonarchUI
import SwiftUI

struct MonarchAiActivityTraceSection: CataloguePage {
    static let title = "AI activity trace"

    @State private var isWorking = false

    private static let finished: [MonarchAiActivityItem] = [
        .reasoning(
            id: "r1",
            text: "The question is about last quarter, so start with the report and the forecast.",
            durationMs: 4_000
        ),
        .search(id: "s1", query: "Q3 revenue report", sourceCount: 8, durationMs: 6_000),
        .step(id: "p1", label: "Read the two newest reports", detail: "14 pages", durationMs: 18_000),
        .edit(id: "e1", path: "docs/launch/summary.md", additions: 12, deletions: 3, durationMs: 9_000),
        .tool(id: "t1", name: "send_summary", label: "Sent the summary to the team", durationMs: 5_000),
    ]

    private var live: [MonarchAiActivityItem] {
        isWorking
            ? [
                .reasoning(id: "r1", text: "Start with the report.", durationMs: 4_000),
                .search(id: "s1", query: "Q3 revenue report", state: .running),
            ]
            : Self.finished
    }

    var body: some View {
        CatalogueCaption("Finished")
        MonarchAiActivityTrace(Self.finished)

        CatalogueCaption("While it works, then done")
        MonarchAiActivityTrace(live)
        MonarchButton(isWorking ? "Finish" : "Start again", variant: .ghost, size: .sm) { isWorking.toggle() }

        CatalogueCaption("With a failure, open")
        MonarchAiActivityTrace(
            [
                .search(id: "s1", query: "Q3 revenue report", sourceCount: 8, durationMs: 6_000),
                .tool(id: "t1", name: "send_summary", state: .failed, durationMs: 1_000),
            ],
            isExpanded: .constant(true)
        )
    }
}
