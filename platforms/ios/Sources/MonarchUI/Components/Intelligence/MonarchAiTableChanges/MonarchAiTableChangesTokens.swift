import MonarchTokens
import SwiftUI

/// Component tokens and pure logic of ``MonarchAiTableChanges``.
enum MonarchAiTableChangesTokens {
    /// The gap between the parts of the card.
    static let spacing: CGFloat = MonarchTokens.Space.space3
    /// The gap between the cells of a row.
    static let cellSpacing: CGFloat = MonarchTokens.Space.space1
    /// The column of the checkbox or result mark.
    static let lead: CGFloat = 32
    /// The least width of a column name.
    static let header: CGFloat = 96

    static func symbol(_ kind: MonarchAiTableChangeKind) -> String {
        switch kind {
        case .add: "plus"
        case .remove: "minus"
        case .edit: "pencil"
        case .unchanged: "circle"
        }
    }

    static func color(_ kind: MonarchAiTableChangeKind) -> MonarchColorRole {
        switch kind {
        case .add: \.successStrong
        case .remove: \.dangerStrong
        case .edit, .unchanged: \.textMuted
        }
    }

    static func changed(_ rows: [MonarchAiTableChangeRow]) -> [MonarchAiTableChangeRow] {
        rows.filter { $0.kind != .unchanged }
    }

    /// The included ids, in row order.
    static func ordered(_ ids: Set<String>, in rows: [MonarchAiTableChangeRow]) -> [String] {
        changed(rows).map(\.id).filter(ids.contains)
    }

    static func failedIds(_ rows: [MonarchAiTableChangeRow], included: Set<String>) -> [String] {
        changed(rows).filter {
            if case .failed = $0.result { return included.contains($0.id) }
            return false
        }
        .map(\.id)
    }

    /// How many rows of each kind are included.
    static func counts(
        _ rows: [MonarchAiTableChangeRow],
        included: Set<String>
    ) -> (add: Int, remove: Int, edit: Int) {
        let kinds = changed(rows).filter { included.contains($0.id) }.map(\.kind)
        return (
            kinds.filter { $0 == .add }.count, kinds.filter { $0 == .remove }.count,
            kinds.filter { $0 == .edit }.count
        )
    }
}
