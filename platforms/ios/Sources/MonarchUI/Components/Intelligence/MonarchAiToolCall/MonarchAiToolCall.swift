import MonarchTokens
import SwiftUI

/// One tool call of an assistant turn as a card that opens: what the
/// assistant did in plain words, the state as an icon and a word, how long
/// it took and, when open, the exact input and output.
///
/// ```swift
/// MonarchAiToolCall(part, toolLabels: ["search_documents": "Search documents"]) { part in
///     part.input["query"]?.stringValue.map { "Searched documents for “\($0)”" }
/// }
/// ```
///
/// It is a standard `DisclosureGroup` in ``MonarchDisclosureGroupStyle``,
/// closed by default so a reply with many calls stays short. The title is
/// `summary`, else what `describeTool` returns, else the tool's label from
/// `toolLabels`, else the humanized tool name ("search_documents" reads
/// "Search documents"). The input and output are pretty-printed JSON in
/// ``MonarchAiCodeBlock``, with Copy; a long value is cut at
/// `maxValueLength` characters with a Show all button. A failed call shows
/// its error under the card without opening it.
///
/// The `chip` variant is one line for dense places: the icon, the summary,
/// the state (in words unless it is done) and the duration, with nothing to
/// open. `fileEdit` marks the call as a file edit: the summary becomes
/// "Edited plan.md" with the lines added and removed, under a pencil.
/// ``MonarchAiToolCallGroup`` folds several calls into one line.
///
/// Accessibility: the summary row is one button read as the title, the
/// state and the duration, with the value "Expanded" or "Collapsed". Icons
/// are decorative; the state is a word. When the state changes after the
/// card appears, "<tool>: <state>" is announced; the first state is never
/// announced. The error line is read as "Error: message". A chip is one
/// element read the same way, without the expanded value; the lines of a
/// file edit are read as "12 lines added" and "3 lines removed".
public struct MonarchAiToolCall: View {
    private let part: MonarchAiToolCallPart
    private let summary: String?
    private let systemImage: String?
    private let variant: MonarchAiToolCallVariant
    private let fileEdit: MonarchAiToolFileEdit?
    private let toolLabels: [String: String]
    private let isExpandedBinding: Binding<Bool>?
    private let announcesChanges: Bool
    private let maxValueLength: Int
    private let labels: MonarchAiToolCallLabels
    private let describeTool: (@MainActor (MonarchAiToolCallPart) -> String?)?

    @Environment(\.monarchTheme) private var theme
    @Environment(\.locale) private var locale
    @State private var ownIsExpanded = false

    /// A tool call card.
    ///
    /// - Parameters:
    ///   - part: The tool call, straight from the conversation model.
    ///   - summary: The one-line summary in words, already localised. Wins over `describeTool`.
    ///   - systemImage: Replaces the wrench symbol before the title. Decorative.
    ///   - variant: The card that opens, or a one-line chip with no details.
    ///   - fileEdit: Marks the call as a file edit: the title becomes "Edited plan.md" with the lines
    ///     added and removed, under a pencil.
    ///   - toolLabels: Display names by tool name. Unlisted tools get a humanized name.
    ///   - isExpanded: Whether the details are open. Kept inside, closed at first, when `nil`.
    ///   - announcesChanges: Whether a change of state is announced to VoiceOver.
    ///     Turn it off when the thread already announces it.
    ///   - maxValueLength: The longest input or output shown before Show all, in
    ///     characters. 0 shows everything.
    ///   - labels: Replacements for the built-in strings.
    ///   - describeTool: Builds the summary from the call, for example from its
    ///     input. Return `nil` to fall back to the tool's label.
    public init(
        _ part: MonarchAiToolCallPart,
        summary: String? = nil,
        systemImage: String? = nil,
        variant: MonarchAiToolCallVariant = .card,
        fileEdit: MonarchAiToolFileEdit? = nil,
        toolLabels: [String: String] = [:],
        isExpanded: Binding<Bool>? = nil,
        announcesChanges: Bool = true,
        maxValueLength: Int = 4000,
        labels: MonarchAiToolCallLabels = MonarchAiToolCallLabels(),
        describeTool: (@MainActor (MonarchAiToolCallPart) -> String?)? = nil
    ) {
        self.part = part
        self.summary = summary
        self.systemImage = systemImage
        self.variant = variant
        self.fileEdit = fileEdit
        self.toolLabels = toolLabels
        self.isExpandedBinding = isExpanded
        self.announcesChanges = announcesChanges
        self.maxValueLength = maxValueLength
        self.labels = labels
        self.describeTool = describeTool
    }

    private var isExpanded: Binding<Bool> { isExpandedBinding ?? $ownIsExpanded }

    private var label: String { MonarchAiToolCallTokens.toolLabel(part.name, toolLabels: toolLabels) }

    /// The content of the view.
    public var body: some View {
        Group {
            switch variant {
            case .card: card
            case .chip: chip
            }
        }
        .onChange(of: part.state) { _, _ in
            guard announcesChanges else { return }
            AccessibilityNotification.Announcement(
                MonarchAiToolCallTokens.announcement(
                    label: label,
                    state: MonarchAiToolCallTokens.stateName(part, labels: labels),
                    labels: labels
                )
            )
            .post()
        }
    }

    private var title: String {
        MonarchAiToolCallTokens.title(
            summary: summary,
            described: describeTool?(part),
            fileEdit: fileEdit.map { MonarchAiToolCallTokens.fileEditTitle($0, labels: labels) },
            label: label
        )
    }

    private var durationText: String? {
        MonarchAiToolCallTokens.duration(part).map {
            MonarchAiToolCallTokens.durationText($0, locale: locale, labels: labels)
        }
    }

    private var leadingSymbol: String {
        systemImage ?? MonarchAiToolCallTokens.leadingSymbol(isFileEdit: fileEdit != nil)
    }

    /// The lines a file edit added and removed: "+12" and "−3", read in words.
    @ViewBuilder private var lines: some View {
        if let fileEdit {
            if let additions = fileEdit.additions {
                Text(MonarchAiToolCallTokens.additionsText(additions, locale: locale))
                    .monarchTextStyle(.caption)
                    .monospacedDigit()
                    .foregroundStyle(theme.colors[role: MonarchAiToolCallTokens.addedText])
            }
            if let deletions = fileEdit.deletions {
                Text(MonarchAiToolCallTokens.deletionsText(deletions, locale: locale))
                    .monarchTextStyle(.caption)
                    .monospacedDigit()
                    .foregroundStyle(theme.colors[role: MonarchAiToolCallTokens.removedText])
            }
        }
    }

    private var spokenLabel: String {
        let stateName = MonarchAiToolCallTokens.stateName(part, labels: labels)
        return MonarchAiToolCallTokens.rowLabel(
            title: title,
            lines: fileEdit.map { MonarchAiToolCallTokens.spokenLines($0, locale: locale, labels: labels) } ?? [],
            state: variant == .chip && MonarchAiToolCallTokens.isQuiet(part) ? nil : stateName,
            duration: durationText
        )
    }

    /// One line: the icon, the title, the lines of a file edit, the state and the duration.
    private var chip: some View {
        let look = MonarchAiToolCallTokens.stateLook(part)
        let stateName = MonarchAiToolCallTokens.stateName(part, labels: labels)
        return MonarchFlowLayout(spacing: MonarchAiToolCallTokens.headerSpacing) {
            MonarchIcon(systemName: leadingSymbol, size: .sm)
                .foregroundStyle(theme.colors[role: MonarchAiToolCallTokens.toolIcon])
            Text(title)
                .monarchTextStyle(.label)
                .foregroundStyle(theme.colors.textDefault)
                .monarchTextDirection(of: title)
            lines
            MonarchIcon(systemName: look.symbol, size: .sm)
                .foregroundStyle(theme.colors[role: MonarchTonePalette.palette(for: look.tone).strong])
            // A finished call shows its state as the symbol; anything else also says it in words.
            if !MonarchAiToolCallTokens.isQuiet(part) {
                Text(stateName)
                    .monarchTextStyle(.caption)
                    .foregroundStyle(theme.colors[role: MonarchAiToolCallTokens.secondaryText])
            }
            if let durationText {
                Text(durationText)
                    .monarchTextStyle(.caption)
                    .foregroundStyle(theme.colors[role: MonarchAiToolCallTokens.secondaryText])
                    .monospacedDigit()
            }
        }
        .padding(.horizontal, MonarchAiToolCallTokens.chipPaddingHorizontal)
        .padding(.vertical, MonarchAiToolCallTokens.chipPaddingVertical)
        .background(MonarchShapes.control.fill(theme.colors[role: MonarchAiToolCallTokens.fill]))
        .overlay(
            MonarchShapes.control.strokeBorder(
                theme.colors[role: MonarchAiToolCallTokens.border],
                lineWidth: MonarchAiToolCallTokens.borderWidth
            )
        )
        .accessibilityElement(children: .ignore)
        .accessibilityLabel(spokenLabel)
    }

    /// The call as a quiet line that opens to its details in a bordered box.
    private var card: some View {
        VStack(alignment: .leading, spacing: MonarchAiToolCallTokens.spacing) {
            DisclosureGroup(isExpanded: isExpanded) {
                details
                    .padding(MonarchAiToolCallTokens.padding)
                    .frame(maxWidth: .infinity, alignment: .leading)
                    .overlay(
                        MonarchShapes.container.strokeBorder(
                            theme.colors[role: MonarchAiToolCallTokens.detailsBorder],
                            lineWidth: MonarchAiToolCallTokens.borderWidth
                        )
                    )
            } label: {
                header
            }
            .disclosureGroupStyle(.monarch)
            if part.state == .failed, let error = part.error, !error.isEmpty {
                errorLine(error)
            }
        }
        .frame(maxWidth: .infinity, alignment: .leading)
        .accessibilityElement(children: .contain)
    }

    private var header: some View {
        let stateName = MonarchAiToolCallTokens.stateName(part, labels: labels)
        let look = MonarchAiToolCallTokens.stateLook(part)
        let duration = durationText
        return HStack(alignment: .firstTextBaseline, spacing: MonarchAiToolCallTokens.headerSpacing) {
            MonarchIcon(systemName: leadingSymbol, size: .sm)
                .foregroundStyle(theme.colors[role: MonarchAiToolCallTokens.toolIcon])
            // Narrow: the state goes on its own line, under the title.
            ViewThatFits(in: .horizontal) {
                HStack(alignment: .firstTextBaseline, spacing: MonarchAiToolCallTokens.headerSpacing) {
                    heading.lineLimit(1)
                    facts(look: look, stateName: stateName, duration: duration)
                }
                VStack(alignment: .leading, spacing: MonarchTokens.Space.space1) {
                    heading
                    facts(look: look, stateName: stateName, duration: duration)
                }
            }
        }
        .accessibilityElement(children: .ignore)
        .accessibilityLabel(spokenLabel)
    }

    private var heading: some View {
        Text(title)
            .monarchTextStyle(.label)
            .foregroundStyle(theme.colors.textDefault)
    }

    private func facts(look: (tone: MonarchTone, symbol: String), stateName: String, duration: String?) -> some View {
        HStack(alignment: .firstTextBaseline, spacing: MonarchAiToolCallTokens.headerSpacing) {
            lines
            HStack(spacing: MonarchTokens.Space.space1) {
                MonarchIcon(systemName: look.symbol, size: .sm)
                    .foregroundStyle(theme.colors[role: MonarchTonePalette.palette(for: look.tone).strong])
                Text(stateName)
                    .monarchTextStyle(.caption)
                    .foregroundStyle(theme.colors[role: MonarchAiToolCallTokens.secondaryText])
            }
            if let duration {
                Text(duration)
                    .monarchTextStyle(.caption)
                    .foregroundStyle(theme.colors[role: MonarchAiToolCallTokens.secondaryText])
                    .monospacedDigit()
            }
        }
        .fixedSize()
    }

    @ViewBuilder private var details: some View {
        let input = MonarchAiToolCallTokens.inputValue(part)
        VStack(alignment: .leading, spacing: MonarchAiToolCallTokens.spacing) {
            Text(MonarchAiToolCallStrings.toolLine(labels.tool ?? MonarchAiToolCallStrings.tool, part.name))
                .monarchTextStyle(.caption)
                .foregroundStyle(theme.colors[role: MonarchAiToolCallTokens.secondaryText])
            if let input {
                MonarchAiToolCallValue(
                    title: labels.input ?? MonarchAiToolCallStrings.input,
                    value: input,
                    maxLength: maxValueLength,
                    labels: labels
                )
            }
            if let output = part.output {
                MonarchAiToolCallValue(
                    title: labels.output ?? MonarchAiToolCallStrings.output,
                    value: output,
                    maxLength: maxValueLength,
                    labels: labels
                )
            }
            if input == nil, part.output == nil {
                Text(labels.empty ?? MonarchAiToolCallStrings.empty)
                    .monarchTextStyle(.caption)
                    .foregroundStyle(theme.colors[role: MonarchAiToolCallTokens.secondaryText])
            }
        }
    }

    private func errorLine(_ error: String) -> some View {
        HStack(alignment: .firstTextBaseline, spacing: MonarchAiToolCallTokens.headerSpacing) {
            MonarchIcon(systemName: MonarchAiToolCallTokens.errorSymbol, size: .sm)
            Text(error)
                .monarchTextStyle(.caption)
                .frame(maxWidth: .infinity, alignment: .leading)
        }
        .foregroundStyle(theme.colors[role: MonarchAiToolCallTokens.errorText])
        // The tool's own error text takes its own direction.
        .monarchTextDirection(of: error)
        .accessibilityElement(children: .ignore)
        .accessibilityLabel(MonarchAiToolCallStrings.errorLine(labels.error ?? MonarchAiToolCallStrings.error, error))
    }
}

/// One value of the details: its heading and the code block, cut to the
/// longest length with a Show all button.
private struct MonarchAiToolCallValue: View {
    let title: String
    let value: MonarchAiJSON
    let maxLength: Int
    let labels: MonarchAiToolCallLabels

    @Environment(\.monarchTheme) private var theme
    @Environment(\.locale) private var locale
    @State private var showsAll = false

    var body: some View {
        let formatted = MonarchAiToolCallTokens.formatted(value)
        let shown = MonarchAiToolCallTokens.truncated(formatted.text, max: showsAll ? 0 : maxLength)
        VStack(alignment: .leading, spacing: MonarchAiToolCallTokens.spacing) {
            MonarchAiCodeBlock(
                shown.text,
                language: formatted.isJSON ? "json" : nil,
                title: title,
                showsWrapToggle: false,
                isWrapped: .constant(true)
            )
            if shown.isTruncated {
                HStack(alignment: .firstTextBaseline, spacing: MonarchAiToolCallTokens.spacing) {
                    Text(
                        MonarchAiToolCallTokens.truncatedNote(
                            shown: shown.text.count,
                            total: formatted.text.count,
                            locale: locale,
                            labels: labels
                        )
                    )
                    .monarchTextStyle(.caption)
                    .foregroundStyle(theme.colors[role: MonarchAiToolCallTokens.secondaryText])
                    .frame(maxWidth: .infinity, alignment: .leading)
                    Button(labels.showMore ?? MonarchAiToolCallStrings.showMore) {
                        showsAll = true
                    }
                    .buttonStyle(.monarch(.ghost, size: .sm))
                }
            }
        }
    }
}

#if DEBUG
    #Preview("MonarchAiToolCall") {
        MonarchPreviewMatrix {
            VStack(alignment: .leading) {
                MonarchAiToolCall(
                    MonarchAiToolCallPart(
                        id: "1",
                        name: "search_documents",
                        input: ["query": "Q3 plan"],
                        state: .succeeded,
                        output: ["count": 3],
                        startedAt: "2026-01-01T10:00:00Z",
                        endedAt: "2026-01-01T10:00:02Z"
                    ),
                    isExpanded: .constant(true)
                )
                MonarchAiToolCall(
                    MonarchAiToolCallPart(id: "chip", name: "search_documents", state: .running),
                    variant: .chip
                )
                MonarchAiToolCall(
                    MonarchAiToolCallPart(id: "edit", name: "edit_file", state: .succeeded),
                    variant: .chip,
                    fileEdit: MonarchAiToolFileEdit(path: "docs/plan.md", additions: 12, deletions: 3)
                )
                ForEach(MonarchAiToolCallState.allCases, id: \.self) { state in
                    MonarchAiToolCall(
                        MonarchAiToolCallPart(id: state.rawValue, name: "send_email", state: state, error: "Timed out")
                    )
                }
            }
        }
    }
#endif
