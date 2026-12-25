import SwiftUI

/// Everything the assistant did for one answer, in one disclosure: its
/// reasoning, the steps it took, what it searched for (with how many sources
/// came back) and the files it changed.
///
/// ```swift
/// MonarchAiActivityTrace(MonarchAiActivityItem.items(from: message.parts))
/// ```
///
/// Closed, it is one line: the current step while it works ("Searching for
/// “Q3 report”…"), then "Worked for 42s". Open, it is the list, each line
/// with a symbol for its kind and its state in words. It is a standard
/// `DisclosureGroup` in ``MonarchDisclosureGroupStyle``, closed by default.
///
/// Accessibility: the summary row is one button read as "Assistant
/// activity:", the summary and the failures, with the value "Expanded" or
/// "Collapsed". Each line is one element read as its text, its counts, its
/// state, its duration and its detail; the symbols are decorative and the
/// state is always a word, never colour alone. When the work ends the
/// outcome is announced once ("Worked for 42s", or "Worked for 42s, 1
/// failed"), never line by line. The list is a container named "Activity".
/// Model-written text keeps its own direction.
@_spi(Experimental) public struct MonarchAiActivityTrace: View {
    private let items: [MonarchAiActivityItem]
    private let durationMs: Int?
    private let toolLabels: [String: String]
    private let isExpandedBinding: Binding<Bool>?
    private let announces: Bool
    private let labels: MonarchAiActivityTraceLabels

    @Environment(\.monarchTheme) private var theme
    @Environment(\.locale) private var locale
    @State private var ownIsExpanded = false

    private typealias Tokens = MonarchAiActivityTraceTokens

    /// An activity trace.
    ///
    /// - Parameters:
    ///   - items: What the assistant did, oldest first.
    ///   - durationMs: How long the whole thing took, in milliseconds, for the summary. The sum of the
    ///     lines' durations by default.
    ///   - toolLabels: Display names by tool name, for tool lines without a label.
    ///   - isExpanded: Whether the list is shown. Kept inside, closed at first, when `nil`.
    ///   - announces: Whether the summary is announced once the work ends. Turn it off when the
    ///     conversation announces.
    ///   - labels: Replacements for the built-in strings.
    public init(
        _ items: [MonarchAiActivityItem],
        durationMs: Int? = nil,
        toolLabels: [String: String] = [:],
        isExpanded: Binding<Bool>? = nil,
        announces: Bool = true,
        labels: MonarchAiActivityTraceLabels = MonarchAiActivityTraceLabels()
    ) {
        self.items = items
        self.durationMs = durationMs
        self.toolLabels = toolLabels
        self.isExpandedBinding = isExpanded
        self.announces = announces
        self.labels = labels
    }

    private var isExpanded: Binding<Bool> { isExpandedBinding ?? $ownIsExpanded }

    /// The content of the view.
    public var body: some View {
        let shape = MonarchShapes.container
        DisclosureGroup(isExpanded: isExpanded) {
            VStack(alignment: .leading, spacing: Tokens.lineSpacing) {
                ForEach(items) { item in
                    line(item)
                }
            }
            .frame(maxWidth: .infinity, alignment: .leading)
            .accessibilityElement(children: .contain)
            .accessibilityLabel(labels.list ?? MonarchAiActivityTraceStrings.list)
        } label: {
            summaryRow
        }
        .disclosureGroupStyle(.monarch)
        .padding(Tokens.padding)
        .frame(maxWidth: .infinity, alignment: .leading)
        .background(shape.fill(theme.colors[role: Tokens.fill]))
        .overlay(shape.strokeBorder(theme.colors[role: Tokens.border], lineWidth: Tokens.borderWidth))
        .accessibilityElement(children: .contain)
        .onChange(of: Tokens.isWorking(items)) { wasWorking, _ in
            // Say the outcome once, when the work ends. Never line by line.
            guard announces,
                let text = Tokens.announcement(
                    wasWorking: wasWorking,
                    items: items,
                    durationMs: durationMs,
                    locale: locale,
                    labels: labels
                )
            else { return }
            AccessibilityNotification.Announcement(text).post()
        }
    }

    private var summaryRow: some View {
        let summary = Tokens.summary(
            items,
            durationMs: durationMs,
            toolLabels: toolLabels,
            locale: locale,
            labels: labels
        )
        let failed = Tokens.failedText(items, labels: labels)
        return HStack(alignment: .firstTextBaseline, spacing: Tokens.itemSpacing) {
            MonarchIcon(systemName: Tokens.summarySymbol(items), size: .sm)
                .foregroundStyle(theme.colors[role: Tokens.summaryColor(items)])
            MonarchFlowLayout(spacing: Tokens.itemSpacing) {
                Text(summary)
                    .monarchTextStyle(.label)
                    .foregroundStyle(theme.colors.textDefault)
                if let failed {
                    Text(failed)
                        .monarchTextStyle(.caption)
                        .foregroundStyle(theme.colors[role: Tokens.failedText])
                }
            }
        }
        .accessibilityElement(children: .ignore)
        .accessibilityLabel(Tokens.summaryLabel(summary: summary, failed: failed, labels: labels))
    }

    private func line(_ item: MonarchAiActivityItem) -> some View {
        HStack(alignment: .firstTextBaseline, spacing: Tokens.itemSpacing) {
            MonarchIcon(systemName: Tokens.symbol(item), size: .sm)
                .foregroundStyle(theme.colors[role: Tokens.symbolColor(item)])
            VStack(alignment: .leading, spacing: 0) {
                MonarchFlowLayout(spacing: Tokens.itemSpacing) {
                    Text(Tokens.lineText(item, toolLabels: toolLabels, labels: labels))
                        .monarchTextStyle(.body)
                        .foregroundStyle(theme.colors.textDefault)
                    if let sources = Tokens.sources(item, locale: locale, labels: labels) {
                        meta(sources)
                    }
                    if case .edit(let edit) = item.kind {
                        if let additions = edit.additions {
                            Text(MonarchAiToolCallTokens.additionsText(additions, locale: locale))
                                .monarchTextStyle(.caption)
                                .monospacedDigit()
                                .foregroundStyle(theme.colors[role: Tokens.addedText])
                        }
                        if let deletions = edit.deletions {
                            Text(MonarchAiToolCallTokens.deletionsText(deletions, locale: locale))
                                .monarchTextStyle(.caption)
                                .monospacedDigit()
                                .foregroundStyle(theme.colors[role: Tokens.removedText])
                        }
                    }
                    // A finished line shows its state as the symbol; a running or failed one also in words.
                    if item.state != .done {
                        Text(Tokens.stateName(item.state, labels: labels))
                            .monarchTextStyle(.caption)
                            .foregroundStyle(
                                theme.colors[role: item.state == .failed ? Tokens.failedText : Tokens.secondaryText]
                            )
                    }
                    if let duration = Tokens.duration(item, locale: locale, labels: labels) {
                        meta(duration).monospacedDigit()
                    }
                }
                if let detail = Tokens.detail(item) {
                    Text(detail)
                        .monarchTextStyle(.caption)
                        .foregroundStyle(theme.colors[role: Tokens.secondaryText])
                        .frame(maxWidth: .infinity, alignment: .leading)
                        // Model text takes its own direction.
                        .monarchTextDirection(of: detail)
                }
            }
            .frame(maxWidth: .infinity, alignment: .leading)
        }
        .accessibilityElement(children: .ignore)
        .accessibilityLabel(Tokens.lineLabel(item, toolLabels: toolLabels, locale: locale, labels: labels))
    }

    private func meta(_ text: String) -> some View {
        Text(text)
            .monarchTextStyle(.caption)
            .foregroundStyle(theme.colors[role: Tokens.secondaryText])
    }
}

#if DEBUG
    #Preview("MonarchAiActivityTrace") {
        MonarchPreviewMatrix {
            VStack(alignment: .leading) {
                MonarchAiActivityTrace(
                    [
                        .reasoning(id: "r1", text: "Start with the report and the forecast.", durationMs: 4_000),
                        .search(id: "s1", query: "Q3 revenue report", sourceCount: 8, durationMs: 6_000),
                        .step(id: "p1", label: "Read the two newest reports", detail: "14 pages", durationMs: 18_000),
                        .edit(id: "e1", path: "docs/launch/summary.md", additions: 12, deletions: 3, durationMs: 9_000),
                        .tool(id: "t1", name: "send_summary", state: .failed),
                    ],
                    isExpanded: .constant(true)
                )
                MonarchAiActivityTrace([
                    .reasoning(id: "r1", text: "", durationMs: 2_000),
                    .search(id: "s1", query: "Q3 report", state: .running),
                ])
            }
        }
    }
#endif
