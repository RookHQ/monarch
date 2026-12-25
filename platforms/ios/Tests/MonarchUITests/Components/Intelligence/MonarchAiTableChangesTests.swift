import Foundation
import SwiftUI
import Testing

@_spi(Experimental) @testable import MonarchUI

enum MonarchAiTableChangesFixtures: ComponentFixtures {
    static let id = "ai-table-changes"

    static let columns = [
        MonarchAiTableChangesColumn(id: "name", header: "Supplier"),
        MonarchAiTableChangesColumn(id: "category", header: "Category"),
        MonarchAiTableChangesColumn(id: "delivery", header: "Delivery"),
    ]

    static func rows(applied: Bool = false, failed: Bool = false) -> [MonarchAiTableChangeRow] {
        [
            MonarchAiTableChangeRow(
                id: "norvale",
                kind: .remove,
                values: ["name": "Norvale Paper", "category": "Packaging", "delivery": "14 days"],
                reason: "No orders since March, and its contract ended in June."
            ),
            MonarchAiTableChangeRow(
                id: "alder",
                kind: .edit,
                values: ["name": "Alder & Finch", "category": "Packaging", "delivery": "9 days"],
                changes: ["delivery": "6 days"],
                reason: "The last five orders arrived within six days.",
                result: failed ? .failed("Someone else is editing this supplier.") : nil
            ),
            MonarchAiTableChangeRow(
                id: "tamar",
                kind: .unchanged,
                values: ["name": "Tamar Mills", "category": "Textiles", "delivery": "7 days"]
            ),
            MonarchAiTableChangeRow(
                id: "kestrel",
                kind: .add,
                values: ["name": "Kestrel Print", "category": "Labels", "delivery": "4 days"]
            ),
        ]
    }

    @MainActor static func card(
        _ state: MonarchAiTableChangesState,
        failed: Bool = false,
        open: Set<String> = [],
        selection: Set<String>? = nil
    ) -> MonarchAiTableChanges {
        MonarchAiTableChanges(
            columns: columns,
            rows: rows(failed: failed),
            title: "Tidy up the supplier list",
            state: state,
            selection: selection.map { .constant($0) },
            openReasons: open,
            onUndo: {},
            onDiscard: {},
            onApply: { _ in }
        )
    }

    static let fixtures: [Fixture] = [
        Fixture("review, one left out, a reason open") {
            card(.review, open: ["norvale"], selection: ["norvale", "kestrel"])
        },
        Fixture("applying") { card(.applying) },
        Fixture("partly failed") { card(.partial, failed: true) },
        Fixture("applied, one left out") { card(.applied, selection: ["alder", "kestrel"]) },
        Fixture("undone") { card(.undone) },
        Fixture("nothing to change") {
            MonarchAiTableChanges(columns: columns, rows: [], onApply: { _ in })
        },
    ]
}

@Suite("AiTableChanges")
struct MonarchAiTableChangesTests {
    private typealias Tokens = MonarchAiTableChangesTokens
    private let rows = MonarchAiTableChangesFixtures.rows(failed: true)

    @Test("Only changed rows are included, in row order")
    func ordered() {
        #expect(Tokens.ordered(["kestrel", "tamar", "norvale"], in: rows) == ["norvale", "kestrel"])
        #expect(Tokens.changed(rows).map(\.id) == ["norvale", "alder", "kestrel"])
    }

    @Test("Trying again sends only the included rows that failed")
    func failed() {
        #expect(Tokens.failedIds(rows, included: ["norvale", "alder"]) == ["alder"])
        #expect(Tokens.failedIds(rows, included: ["norvale"]).isEmpty)
    }

    @Test("The summary counts each kind that is included")
    func counts() {
        let counts = Tokens.counts(rows, included: ["norvale", "kestrel"])
        #expect(counts == (add: 1, remove: 1, edit: 0))
    }
}
