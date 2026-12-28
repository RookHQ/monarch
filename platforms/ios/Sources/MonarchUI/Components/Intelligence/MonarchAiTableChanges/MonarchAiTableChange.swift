import Foundation

/// A column of the table the changes are proposed to.
@_spi(Experimental) public struct MonarchAiTableChangesColumn: Identifiable, Hashable, Sendable {
    /// The key of the column in `values` and `changes`.
    public let id: String
    /// The column's name.
    public let header: String

    /// A column.
    public init(id: String, header: String) {
        self.id = id
        self.header = header
    }
}

/// What happens to a row.
@_spi(Experimental) public enum MonarchAiTableChangeKind: String, Hashable, Sendable, CaseIterable {
    case add, remove, edit
    /// Shown for context only.
    case unchanged
}

/// What happened to a row once applied.
@_spi(Experimental) public enum MonarchAiTableChangeResult: Hashable, Sendable {
    case applied
    /// It did not work, with what went wrong in plain words.
    case failed(String? = nil)
}

/// One row of a proposal.
@_spi(Experimental) public struct MonarchAiTableChangeRow: Identifiable, Hashable, Sendable {
    /// A stable id.
    public let id: String
    /// What happens to it.
    public let kind: MonarchAiTableChangeKind
    /// The row as it is now, already formatted, by column id; for an added row, the row to add.
    public let values: [String: String]
    /// For an edit: the new values of the cells that change.
    public let changes: [String: String]
    /// Names the row. The text of its first cell by default.
    public let name: String?
    /// Why the assistant proposes this.
    public let reason: String?
    /// After applying: what happened. An included row without one counts as applied.
    public let result: MonarchAiTableChangeResult?

    /// A row.
    public init(
        id: String,
        kind: MonarchAiTableChangeKind,
        values: [String: String],
        changes: [String: String] = [:],
        name: String? = nil,
        reason: String? = nil,
        result: MonarchAiTableChangeResult? = nil
    ) {
        self.id = id
        self.kind = kind
        self.values = values
        self.changes = changes
        self.name = name
        self.reason = reason
        self.result = result
    }
}

/// Where a proposal stands.
@_spi(Experimental) public enum MonarchAiTableChangesState: String, Hashable, Sendable, CaseIterable {
    case review, applying, applied, partial, undone
}
