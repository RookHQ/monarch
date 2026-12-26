import SwiftUI

/// A Markdown table as a `Grid` that scrolls sideways inside its own border,
/// so a wide table never widens the answer. Columns take the width of their
/// widest cell up to ``MonarchAiMarkdownTokens/maxCellWidth`` (scaled with
/// the text size), then wrap. VoiceOver reads the table's name and size, and
/// header cells have the header trait.
struct MonarchAiMarkdownTableView: View {
    let table: MonarchAiMarkdownTableContent
    let context: MonarchAiMarkdownContext
    let isMuted: Bool

    @Environment(\.monarchTheme) private var theme
    @ScaledMetric(relativeTo: .body) private var maxCellWidth = MonarchAiMarkdownTokens.maxCellWidth

    private typealias Tokens = MonarchAiMarkdownTokens

    var body: some View {
        let rows = [table.header] + table.rows
        let columns = table.alignments.count
        let shape = RoundedRectangle(cornerRadius: Tokens.tableRadius, style: .continuous)
        // A table that fits fills the width, so its header reaches the border; a wider one scrolls.
        ViewThatFits(in: .horizontal) {
            grid(rows, columns: columns)
            ScrollView(.horizontal) { grid(rows, columns: columns) }
        }
        .clipShape(shape)
        .overlay {
            shape.strokeBorder(theme.colors[role: Tokens.Role.tableBorder], lineWidth: Tokens.borderWidth)
                .allowsHitTesting(false)
        }
        .accessibilityElement(children: .contain)
        .accessibilityLabel(context.labels.table)
        .accessibilityValue(context.labels.tableSize(rows.count, columns))
    }

    private func grid(_ rows: [[[MonarchAiMarkdownInline]]], columns: Int) -> some View {
        MonarchAiMarkdownTableLayout(columns: columns) {
            ForEach(rows.indices, id: \.self) { row in
                ForEach(0..<columns, id: \.self) { column in
                    cell(column < rows[row].count ? rows[row][column] : [], row: row, column: column)
                        .padding(.top, row > 0 ? Tokens.borderWidth : 0)
                        .overlay(alignment: .top) {
                            if row > 0 {
                                Rectangle()
                                    .fill(theme.colors[role: Tokens.Role.tableBorder])
                                    .frame(height: Tokens.borderWidth)
                                    .accessibilityHidden(true)
                            }
                        }
                }
            }
        }
    }

    private func cell(_ content: [MonarchAiMarkdownInline], row: Int, column: Int) -> some View {
        let alignment = table.alignments[column]
        let isHeader = row == 0
        return MonarchAiMarkdownCellLayout(maxWidth: maxCellWidth) {
            Text(context.renderer.attributed(content))
                .monarchTextStyle(isHeader ? .bodyStrong : .body)
                .foregroundStyle(theme.colors[role: Tokens.textRole(isMuted: isMuted)])
                .multilineTextAlignment(Tokens.textAlignment(alignment))
        }
        .padding(.horizontal, Tokens.cellHorizontalPadding)
        .padding(.vertical, Tokens.cellVerticalPadding)
        .frame(maxWidth: .infinity, maxHeight: .infinity, alignment: Tokens.alignment(alignment))
        .background(isHeader ? theme.colors[role: Tokens.Role.tableHeader] : Color.clear)
        .accessibilityAddTraits(isHeader ? .isHeader : [])
    }
}

/// Lays out one cell at its ideal width, capped so long text wraps instead
/// of making the column wider.
struct MonarchAiMarkdownCellLayout: Layout {
    let maxWidth: CGFloat

    private func width(of subview: LayoutSubview) -> CGFloat {
        min(subview.sizeThatFits(.unspecified).width, maxWidth)
    }

    func sizeThatFits(proposal: ProposedViewSize, subviews: Subviews, cache: inout ()) -> CGSize {
        guard let subview = subviews.first else { return .zero }
        return subview.sizeThatFits(ProposedViewSize(width: width(of: subview), height: nil))
    }

    func placeSubviews(in bounds: CGRect, proposal: ProposedViewSize, subviews: Subviews, cache: inout ()) {
        guard let subview = subviews.first else { return }
        subview.place(
            at: bounds.origin,
            anchor: .topLeading,
            proposal: ProposedViewSize(width: bounds.width, height: nil)
        )
    }
}

/// Places cells row by row. Every column is as wide as its widest cell, and
/// the columns share any width left over, so the table never exceeds the
/// width it is offered unless its content does.
struct MonarchAiMarkdownTableLayout: Layout {
    let columns: Int

    private func columnWidths(_ subviews: Subviews, available: CGFloat?) -> [CGFloat] {
        var widths = [CGFloat](repeating: 0, count: columns)
        for index in subviews.indices {
            widths[index % columns] = max(widths[index % columns], subviews[index].sizeThatFits(.unspecified).width)
        }
        if let available, available.isFinite {
            let extra = max(0, available - widths.reduce(0, +)) / CGFloat(columns)
            widths = widths.map { $0 + extra }
        }
        return widths
    }

    private func rowHeights(_ subviews: Subviews, widths: [CGFloat]) -> [CGFloat] {
        stride(from: 0, to: subviews.count, by: columns).map { start in
            (start..<min(start + columns, subviews.count)).reduce(0) { height, index in
                let proposal = ProposedViewSize(width: widths[index - start], height: nil)
                return max(height, subviews[index].sizeThatFits(proposal).height)
            }
        }
    }

    func sizeThatFits(proposal: ProposedViewSize, subviews: Subviews, cache: inout ()) -> CGSize {
        guard columns > 0 else { return .zero }
        let widths = columnWidths(subviews, available: proposal.width)
        return CGSize(width: widths.reduce(0, +), height: rowHeights(subviews, widths: widths).reduce(0, +))
    }

    func placeSubviews(in bounds: CGRect, proposal: ProposedViewSize, subviews: Subviews, cache: inout ()) {
        guard columns > 0 else { return }
        let widths = columnWidths(subviews, available: bounds.width)
        let heights = rowHeights(subviews, widths: widths)
        var y = bounds.minY
        for (row, height) in heights.enumerated() {
            var x = bounds.minX
            for column in 0..<columns where row * columns + column < subviews.count {
                subviews[row * columns + column].place(
                    at: CGPoint(x: x, y: y),
                    anchor: .topLeading,
                    proposal: ProposedViewSize(width: widths[column], height: height)
                )
                x += widths[column]
            }
            y += height
        }
    }
}
