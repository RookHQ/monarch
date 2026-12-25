import SwiftUI

/// Several tool calls that ran in a row, folded into one line: "Ran 4
/// steps", with the state as a symbol and the total time. While they run it
/// names the current step; opening it shows each call as a
/// ``MonarchAiToolCall``.
///
/// ```swift
/// MonarchAiToolCallGroup(calls, toolLabels: ["search_documents": "Search documents"])
/// ```
///
/// Use it so a reply that took many steps stays short. It is a standard
/// `DisclosureGroup` in ``MonarchDisclosureGroupStyle``, closed by default.
/// A group with a call that waits for approval says "Waiting for you"; a
/// group with failed calls adds "1 failed".
///
/// Accessibility: the summary row is one button read as the summary, the
/// failures and the total time, with the value "Expanded" or "Collapsed";
/// the symbols are decorative. When the last step ends, the outcome is
/// announced once ("Ran 4 steps", or "Ran 4 steps, 1 failed"); the steps are
/// never announced one by one. The list of steps is a container named
/// "Steps".
public struct MonarchAiToolCallGroup: View {
    private let parts: [MonarchAiToolCallPart]
    private let summary: String?
    private let itemVariant: MonarchAiToolCallVariant
    private let toolLabels: [String: String]
    private let isExpandedBinding: Binding<Bool>?
    private let announces: Bool
    private let labels: MonarchAiToolCallGroupLabels
    private let callLabels: MonarchAiToolCallLabels
    private let describeTool: (@MainActor (MonarchAiToolCallPart) -> String?)?
    private let fileEdit: (@MainActor (MonarchAiToolCallPart) -> MonarchAiToolFileEdit?)?

    @Environment(\.monarchTheme) private var theme
    @Environment(\.locale) private var locale
    @State private var ownIsExpanded = false

    private typealias Tokens = MonarchAiToolCallTokens

    /// A group of tool calls.
    ///
    /// - Parameters:
    ///   - parts: The tool calls that ran one after another, oldest first.
    ///   - summary: Replaces the summary line ("Ran 4 steps").
    ///   - itemVariant: How each step is drawn once the group is open.
    ///   - toolLabels: Display names by tool name. Unlisted tools get a humanized name.
    ///   - isExpanded: Whether the steps are shown. Kept inside, closed at first, when `nil`.
    ///   - announces: Whether the outcome is announced to VoiceOver when the group finishes.
    ///   - labels: Replacements for the built-in strings of the group.
    ///   - callLabels: Replacements for the built-in strings of every step.
    ///   - describeTool: Builds a step's summary from its call. Return `nil` for the tool's label.
    ///   - fileEdit: Reads the file a call changed, which draws that step as a file edit. Return `nil`
    ///     for other tools.
    public init(
        _ parts: [MonarchAiToolCallPart],
        summary: String? = nil,
        itemVariant: MonarchAiToolCallVariant = .card,
        toolLabels: [String: String] = [:],
        isExpanded: Binding<Bool>? = nil,
        announces: Bool = true,
        labels: MonarchAiToolCallGroupLabels = MonarchAiToolCallGroupLabels(),
        callLabels: MonarchAiToolCallLabels = MonarchAiToolCallLabels(),
        describeTool: (@MainActor (MonarchAiToolCallPart) -> String?)? = nil,
        fileEdit: (@MainActor (MonarchAiToolCallPart) -> MonarchAiToolFileEdit?)? = nil
    ) {
        self.parts = parts
        self.summary = summary
        self.itemVariant = itemVariant
        self.toolLabels = toolLabels
        self.isExpandedBinding = isExpanded
        self.announces = announces
        self.labels = labels
        self.callLabels = callLabels
        self.describeTool = describeTool
        self.fileEdit = fileEdit
    }

    private var isExpanded: Binding<Bool> { isExpandedBinding ?? $ownIsExpanded }
    private var state: MonarchAiToolCallTokens.GroupState { Tokens.groupState(parts) }

    /// The content of the view.
    public var body: some View {
        let shape = MonarchShapes.container
        DisclosureGroup(isExpanded: isExpanded) {
            VStack(alignment: .leading, spacing: Tokens.spacing) {
                ForEach(parts) { part in
                    MonarchAiToolCall(
                        part,
                        variant: itemVariant,
                        fileEdit: fileEdit?(part),
                        toolLabels: toolLabels,
                        // The group speaks for its steps.
                        announcesChanges: false,
                        labels: callLabels,
                        describeTool: describeTool
                    )
                }
            }
            .accessibilityElement(children: .contain)
            .accessibilityLabel(labels.steps ?? MonarchAiToolCallStrings.groupSteps)
        } label: {
            header
        }
        .disclosureGroupStyle(.monarch)
        .padding(Tokens.padding)
        .frame(maxWidth: .infinity, alignment: .leading)
        .background(shape.fill(theme.colors[role: Tokens.fill]))
        .overlay(shape.strokeBorder(theme.colors[role: Tokens.border], lineWidth: Tokens.borderWidth))
        .accessibilityElement(children: .contain)
        .onChange(of: state) { old, new in
            // Say the outcome once, when the last step ends. Never the steps one by one.
            guard announces, let text = Tokens.groupAnnouncement(from: old, to: new, parts: parts, labels: labels)
            else { return }
            AccessibilityNotification.Announcement(text).post()
        }
    }

    private var header: some View {
        let look = Tokens.groupLook(state)
        let title = summary ?? Tokens.groupSummary(parts, toolLabels: toolLabels, labels: labels)
        let failed = Tokens.groupFailed(Tokens.failedCount(parts), labels: labels)
        let duration = Tokens.groupDuration(parts, locale: locale, labels: labels, callLabels: callLabels)
        return HStack(alignment: .firstTextBaseline, spacing: Tokens.headerSpacing) {
            MonarchIcon(systemName: look.symbol, size: .sm)
                .foregroundStyle(theme.colors[role: MonarchTonePalette.palette(for: look.tone).strong])
            MonarchFlowLayout(spacing: Tokens.headerSpacing) {
                Text(title)
                    .monarchTextStyle(.label)
                    .foregroundStyle(theme.colors.textDefault)
                if let failed {
                    Text(failed)
                        .monarchTextStyle(.caption)
                        .foregroundStyle(theme.colors[role: Tokens.errorText])
                }
                if let duration {
                    Text(duration)
                        .monarchTextStyle(.caption)
                        .foregroundStyle(theme.colors[role: Tokens.secondaryText])
                        .monospacedDigit()
                }
            }
        }
        .accessibilityElement(children: .ignore)
        .accessibilityLabel(Tokens.groupLabel(summary: title, failed: failed, duration: duration))
    }
}

#if DEBUG
    #Preview("MonarchAiToolCallGroup") {
        MonarchPreviewMatrix {
            VStack(alignment: .leading) {
                MonarchAiToolCallGroup([
                    MonarchAiToolCallPart(id: "1", name: "search_documents", state: .succeeded),
                    MonarchAiToolCallPart(id: "2", name: "read_file", state: .succeeded),
                    MonarchAiToolCallPart(id: "3", name: "send_email", state: .failed, error: "Timed out"),
                ])
                MonarchAiToolCallGroup(
                    [
                        MonarchAiToolCallPart(id: "4", name: "search_documents", state: .succeeded),
                        MonarchAiToolCallPart(id: "5", name: "read_file", state: .running),
                    ],
                    itemVariant: .chip,
                    isExpanded: .constant(true)
                )
            }
        }
    }
#endif
