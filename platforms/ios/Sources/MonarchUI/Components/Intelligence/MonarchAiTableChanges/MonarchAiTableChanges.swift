import SwiftUI

/// Changes the assistant proposes to a table: rows to add, rows to remove and single cells to edit.
///
/// ```swift
/// MonarchAiTableChanges(columns: columns, rows: rows, selection: $included) { ids in apply(ids) }
/// ```
///
/// The person includes or leaves out each row, or all of them, and applies the rest with one button. Rows are
/// stacked, each with its cells, the old and new value of an edit, and a reason that opens on request. Nothing
/// changes until the person presses the button; the app says what happened through `state` and each row's
/// `result`.
///
/// Accessibility: each change is a toggle named by its kind and row ("Remove: Norvale Paper"). An edited cell
/// reads "Was 9 days, now 6 days". The outcome is announced, and is a symbol with words.
@_spi(Experimental) public struct MonarchAiTableChanges: View {
    private let columns: [MonarchAiTableChangesColumn]
    private let rows: [MonarchAiTableChangeRow]
    private let title: String?
    private let state: MonarchAiTableChangesState
    private let selectionBinding: Binding<Set<String>>?
    private let labels: MonarchAiTableChangesLabels
    private let onUndo: (@MainActor () -> Void)?
    private let onDiscard: (@MainActor () -> Void)?
    private let onApply: @MainActor ([String]) -> Void

    @Environment(\.monarchTheme) private var theme
    @Environment(\.dynamicTypeSize) private var typeSize
    @State private var localSelection: Set<String>
    @State private var open: Set<String>

    private typealias Tokens = MonarchAiTableChangesTokens
    private typealias Strings = MonarchAiTableChangesStrings

    /// A proposal.
    ///
    /// - Parameters:
    ///   - columns: The table's columns. The first one names each row.
    ///   - rows: The rows in table order: what changes, and unchanged rows for context.
    ///   - title: Replaces "Suggested changes".
    ///   - state: Where the proposal stands.
    ///   - selection: The ids of the rows to include. Every changed row by default.
    ///   - openReasons: The rows whose reason starts open.
    ///   - labels: Replacements for the built-in strings.
    ///   - onUndo: Takes applied changes back. Shows Undo once changes were applied.
    ///   - onDiscard: Drops the proposal. Shows Discard while reviewing.
    ///   - onApply: The ids to apply: the included rows, or after a partial failure the ones that failed.
    public init(
        columns: [MonarchAiTableChangesColumn],
        rows: [MonarchAiTableChangeRow],
        title: String? = nil,
        state: MonarchAiTableChangesState = .review,
        selection: Binding<Set<String>>? = nil,
        openReasons: Set<String> = [],
        labels: MonarchAiTableChangesLabels = MonarchAiTableChangesLabels(),
        onUndo: (@MainActor () -> Void)? = nil,
        onDiscard: (@MainActor () -> Void)? = nil,
        onApply: @escaping @MainActor ([String]) -> Void
    ) {
        self.columns = columns
        self.rows = rows
        self.title = title
        self.state = state
        self.selectionBinding = selection
        self.labels = labels
        self.onUndo = onUndo
        self.onDiscard = onDiscard
        self.onApply = onApply
        self._localSelection = State(initialValue: Set(Tokens.changed(rows).map(\.id)))
        self._open = State(initialValue: openReasons)
    }

    private var selection: Set<String> { selectionBinding?.wrappedValue ?? localSelection }

    private func select(_ next: Set<String>) {
        if let selectionBinding { selectionBinding.wrappedValue = next } else { localSelection = next }
    }

    private var changedIds: [String] { Tokens.changed(rows).map(\.id) }
    private var included: [String] { Tokens.ordered(selection, in: rows) }

    /// The content of the view.
    public var body: some View {
        let heading = title ?? labels.title ?? Strings.string("title")
        return MonarchCard {
            VStack(alignment: .leading, spacing: Tokens.spacing) {
                Text(heading)
                    .monarchTextStyle(.subheading)
                    .foregroundStyle(theme.colors.textDefault)
                    .accessibilityAddTraits(.isHeader)
                if changedIds.isEmpty {
                    Text(labels.noChanges ?? Strings.string("noChanges"))
                        .monarchTextStyle(.body)
                        .foregroundStyle(theme.colors.textMuted)
                } else {
                    if state == .review {
                        includeAll
                    }
                    VStack(alignment: .leading, spacing: Tokens.spacing) {
                        ForEach(rows) { row in
                            MonarchDivider()
                            rowView(row)
                        }
                    }
                    MonarchDivider()
                    footer
                }
            }
            .frame(maxWidth: .infinity, alignment: .leading)
        }
        .monarchCardOverride(.aiBorder)
        .accessibilityElement(children: .contain)
        .accessibilityLabel(heading)
        .onChange(of: state) { _, now in
            if let text = outcome(now)?.text { AccessibilityNotification.Announcement(text).post() }
        }
    }

    private var includeAll: some View {
        let ids = changedIds
        let count = included.count
        return Button {
            select(count == ids.count ? [] : Set(ids))
        } label: {
            HStack(spacing: 0) {
                checkbox(count == 0 ? "square" : count == ids.count ? "checkmark.square.fill" : "minus.square.fill")
                Text(labels.all ?? Strings.string("all"))
                    .monarchTextStyle(.label)
                    .foregroundStyle(theme.colors.textDefault)
            }
            .frame(minHeight: 44)
            .contentShape(Rectangle())
        }
        .buttonStyle(.plain)
        .accessibilityLabel(Strings.string("includeAll"))
        .accessibilityValue(Text(verbatim: "\(count)/\(ids.count)"))
    }

    private func checkbox(_ symbol: String) -> some View {
        MonarchIcon(systemName: symbol)
            .foregroundStyle(symbol == "square" ? theme.colors.borderStrong : theme.colors.accentSolid)
            .frame(width: Tokens.lead, alignment: .leading)
    }

    private func name(_ row: MonarchAiTableChangeRow) -> String {
        row.name ?? columns.first.flatMap { row.values[$0.id] ?? row.changes[$0.id] } ?? row.id
    }

    private func kindWord(_ kind: MonarchAiTableChangeKind) -> String {
        labels.kind?(kind) ?? Strings.string("kind.\(kind.rawValue)")
    }

    private func rowView(_ row: MonarchAiTableChangeRow) -> some View {
        let isChange = row.kind != .unchanged
        let isIncluded = selection.contains(row.id)
        let leftOut = isChange && !isIncluded
        // Struck through: a removal that is (still) going to happen.
        let struck = row.kind == .remove && isIncluded && state != .undone && !isFailed(row)
        let isOpen = open.contains(row.id)
        return HStack(alignment: .top, spacing: 0) {
            leading(row, isIncluded: isIncluded)
            VStack(alignment: .leading, spacing: Tokens.cellSpacing) {
                MonarchFlowLayout(spacing: Tokens.spacing, justification: .spaceBetween) {
                    Text(name(row))
                        .monarchTextStyle(isChange && !leftOut ? .bodyStrong : .body)
                        .strikethrough(struck)
                        .foregroundStyle(
                            isChange && !leftOut && !struck ? theme.colors.textDefault : theme.colors.textMuted
                        )
                    if isChange { status(row, isIncluded: isIncluded) }
                }
                .frame(maxWidth: .infinity)
                ForEach(columns.dropFirst()) { column in
                    cell(column, row: row, leftOut: leftOut, struck: struck)
                }
                if let reason = row.reason {
                    Button {
                        if isOpen { open.remove(row.id) } else { open.insert(row.id) }
                    } label: {
                        HStack(spacing: Tokens.cellSpacing) {
                            Text(labels.why ?? Strings.string("why")).monarchTextStyle(.label)
                            MonarchIcon(systemName: isOpen ? "chevron.up" : "chevron.down", size: .sm)
                        }
                        .foregroundStyle(theme.colors.textMuted)
                        .frame(minHeight: 44)
                        .contentShape(Rectangle())
                    }
                    .buttonStyle(.plain)
                    .accessibilityLabel(Strings.string("whyFor", name(row)))
                    if isOpen {
                        Text(reason)
                            .monarchTextStyle(.body)
                            .foregroundStyle(theme.colors.textMuted)
                    }
                }
                if state == .partial, isIncluded, case .failed(let error?) = row.result {
                    Text(error)
                        .monarchTextStyle(.body)
                        .foregroundStyle(theme.colors.textDefault)
                }
            }
            .frame(maxWidth: .infinity, alignment: .leading)
        }
    }

    private func isFailed(_ row: MonarchAiTableChangeRow) -> Bool {
        if state == .partial, case .failed = row.result { return true }
        return false
    }

    @ViewBuilder private func leading(_ row: MonarchAiTableChangeRow, isIncluded: Bool) -> some View {
        if row.kind == .unchanged {
            Color.clear.frame(width: Tokens.lead, height: 1)
        } else if state == .review || state == .applying {
            Button {
                var next = selection
                if isIncluded { next.remove(row.id) } else { next.insert(row.id) }
                select(next)
            } label: {
                checkbox(isIncluded ? "checkmark.square.fill" : "square")
                    .frame(minHeight: 24, alignment: .top)
                    .contentShape(Rectangle().inset(by: -10))
            }
            .buttonStyle(.plain)
            .disabled(state == .applying)
            .accessibilityLabel(includeName(row))
            .accessibilityAddTraits(isIncluded ? .isSelected : [])
        } else {
            let done = state != .undone && isIncluded && !isFailed(row)
            MonarchIcon(
                systemName: isFailed(row) && isIncluded ? "exclamationmark.triangle" : done ? "checkmark" : "minus",
                size: .sm
            )
            .foregroundStyle(
                isFailed(row) && isIncluded
                    ? theme.colors.dangerStrong : done ? theme.colors.successStrong : theme.colors.textMuted
            )
            .frame(width: Tokens.lead, alignment: .leading)
            .accessibilityHidden(true)
        }
    }

    private func includeName(_ row: MonarchAiTableChangeRow) -> String {
        MonarchStrings.string(
            "monarch.aiTableChanges.include",
            table: "MonarchAiTableChanges",
            kindWord(row.kind),
            name(row)
        )
    }

    @ViewBuilder private func status(_ row: MonarchAiTableChangeRow, isIncluded: Bool) -> some View {
        let word: String? =
            switch state {
            case .review, .applying: isIncluded ? nil : labels.leftOut ?? Strings.string("leftOut")
            case .applied, .partial:
                !isIncluded
                    ? labels.leftOut ?? Strings.string("leftOut")
                    : isFailed(row)
                        ? labels.failed ?? Strings.string("failed") : labels.applied ?? Strings.string("applied")
            case .undone: nil
            }
        if let word {
            Text(word).monarchTextStyle(.body).foregroundStyle(theme.colors.textMuted)
        } else if state != .undone {
            HStack(spacing: Tokens.cellSpacing) {
                MonarchIcon(systemName: Tokens.symbol(row.kind), size: .sm)
                    .foregroundStyle(theme.colors[role: Tokens.color(row.kind)])
                Text(kindWord(row.kind))
                    .monarchTextStyle(.body)
                    .foregroundStyle(theme.colors.textDefault)
            }
        }
    }

    private func cell(
        _ column: MonarchAiTableChangesColumn,
        row: MonarchAiTableChangeRow,
        leftOut: Bool,
        struck: Bool
    ) -> some View {
        let old = row.values[column.id] ?? ""
        let new = row.kind == .edit ? row.changes[column.id] : nil
        let muted = theme.colors.textMuted
        let strong = !leftOut && !struck && row.kind != .unchanged && state != .undone
        let shown = old.isEmpty ? Strings.string("empty") : old
        let header = Text(column.header).monarchTextStyle(.body).foregroundStyle(muted)
        let values = MonarchFlowLayout(spacing: Tokens.spacing / 2) {
            if let new {
                // A left-out or undone edit keeps the old value and strikes the suggestion.
                let keepsOld = leftOut || state == .undone
                Text(shown).monarchTextStyle(.body).strikethrough(!keepsOld)
                    .foregroundStyle(keepsOld ? theme.colors.textDefault : muted)
                Text(new.isEmpty ? Strings.string("empty") : new)
                    .monarchTextStyle(keepsOld ? .body : .bodyStrong)
                    .strikethrough(keepsOld)
                    .foregroundStyle(keepsOld ? muted : theme.colors.textDefault)
            } else {
                Text(shown).monarchTextStyle(.body).strikethrough(struck)
                    .foregroundStyle(strong && row.kind == .add ? theme.colors.textDefault : muted)
            }
        }
        let spoken =
            new.map {
                "\(column.header): \(Strings.string("before", shown)), \(Strings.string("after", $0))"
            } ?? "\(column.header): \(shown)"
        return Group {
            if typeSize.isAccessibilitySize {
                VStack(alignment: .leading, spacing: 0) {
                    header
                    values
                }
            } else {
                HStack(alignment: .firstTextBaseline, spacing: Tokens.spacing) {
                    header.frame(width: Tokens.header, alignment: .leading)
                    values.frame(maxWidth: .infinity, alignment: .leading)
                }
            }
        }
        .accessibilityElement(children: .ignore)
        .accessibilityLabel(spoken)
    }

    // MARK: Footer

    private func outcome(_ state: MonarchAiTableChangesState) -> (
        text: String, symbol: String, color: MonarchColorRole
    )? {
        switch state {
        case .review: nil
        case .applying: (Strings.count("applying", included.count), "clock", \.textMuted)
        case .applied: (Strings.count("appliedCount", included.count), "checkmark", \.successStrong)
        case .partial:
            (
                Strings.partial(
                    applied: included.count - Tokens.failedIds(rows, included: selection).count,
                    failed: Tokens.failedIds(rows, included: selection).count
                ), "exclamationmark.triangle", \.dangerStrong
            )
        case .undone: (labels.undone ?? Strings.string("undone"), "arrow.uturn.backward", \.textMuted)
        }
    }

    private var summary: String {
        let counts = Tokens.counts(rows, included: selection)
        let parts = [
            counts.remove > 0 ? Strings.count("removal", counts.remove) : nil,
            counts.edit > 0 ? Strings.count("edit", counts.edit) : nil,
            counts.add > 0 ? Strings.count("addition", counts.add) : nil,
        ]
        .compactMap { $0 }
        return parts.isEmpty ? labels.noneSelected ?? Strings.string("noneSelected") : parts.joined(separator: " · ")
    }

    private var applyTitle: String {
        let count = included.count
        if let apply = labels.apply { return apply(count) }
        return count == 0 ? Strings.string("apply.none") : Strings.count("apply", count)
    }

    @ViewBuilder private var footer: some View {
        if state == .review {
            Text(summary).monarchTextStyle(.body).foregroundStyle(theme.colors.textMuted)
        } else if state != .applying, let outcome = outcome(state) {
            HStack(alignment: .firstTextBaseline, spacing: Tokens.cellSpacing) {
                MonarchIcon(systemName: outcome.symbol, size: .sm)
                    .foregroundStyle(theme.colors[role: outcome.color])
                Text(outcome.text).monarchTextStyle(.body).foregroundStyle(theme.colors.textDefault)
            }
            .accessibilityElement(children: .combine)
        }
        MonarchFlowLayout(spacing: Tokens.spacing / 2, justification: .trailing) {
            switch state {
            case .review:
                if let onDiscard {
                    Button(labels.discard ?? Strings.string("discard"), action: onDiscard)
                        .buttonStyle(.monarch(.ghost, size: .sm))
                }
                Button(applyTitle) { onApply(included) }
                    .buttonStyle(.monarch(.primary, size: .sm))
                    .disabled(included.isEmpty)
            case .applying:
                MonarchButton(
                    Strings.count("applying", included.count),
                    variant: .primary,
                    size: .sm,
                    isLoading: true
                ) {}
            case .applied:
                if let onUndo {
                    Button(labels.undo ?? Strings.string("undo"), action: onUndo)
                        .buttonStyle(.monarch(.secondary, size: .sm))
                }
            case .partial:
                if let onUndo {
                    Button(labels.undo ?? Strings.string("undo"), action: onUndo)
                        .buttonStyle(.monarch(.ghost, size: .sm))
                }
                Button(labels.retry ?? Strings.string("retry")) {
                    onApply(Tokens.failedIds(rows, included: selection))
                }
                .buttonStyle(.monarch(.primary, size: .sm))
            case .undone:
                EmptyView()
            }
        }
        .frame(maxWidth: .infinity, alignment: .trailing)
    }
}

#if DEBUG
    #Preview("MonarchAiTableChanges") {
        MonarchPreviewMatrix {
            MonarchAiTableChanges(
                columns: [
                    MonarchAiTableChangesColumn(id: "name", header: "Supplier"),
                    MonarchAiTableChangesColumn(id: "delivery", header: "Delivery"),
                ],
                rows: [
                    MonarchAiTableChangeRow(
                        id: "norvale",
                        kind: .remove,
                        values: ["name": "Norvale Paper", "delivery": "14 days"],
                        reason: "No orders since March, and its contract ended in June."
                    ),
                    MonarchAiTableChangeRow(
                        id: "alder",
                        kind: .edit,
                        values: ["name": "Alder & Finch", "delivery": "9 days"],
                        changes: ["delivery": "6 days"]
                    ),
                ],
                title: "Tidy up the supplier list",
                onApply: { _ in }
            )
        }
    }
#endif
