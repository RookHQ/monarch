import MonarchTokens
import SwiftUI

/// Several tool calls waiting for approval, shown one at a time with the
/// position ("1 of 3") and Previous and Next.
///
/// ```swift
/// MonarchAiToolApprovalQueue(
///     message.toolCalls.filter { $0.state == .pendingApproval },
///     onExpire: { call in conversation.expireTool(call.id) },
///     onDeny: { call, reason in conversation.denyTool(call.id, reason: reason) },
///     onApprove: { call, input, scope in conversation.approveTool(call.id, input: input, scope: scope) }
/// )
/// ```
///
/// Pass only the calls that still wait: a call leaves the queue when it
/// leaves the list, and the next one comes into view. Each call is drawn by
/// its own ``MonarchAiToolApproval``, so edits and a typed reason never leak
/// from one request to the next. With a single call the queue is just the
/// approval card; with none it draws nothing.
///
/// Accessibility: the queue is a container named "Approvals". The bar shows
/// "3 approvals waiting" and the position with a "Previous approval" and a
/// "Next approval" button of at least 44 points. When another request comes
/// into view, by a button or because the one before it was decided,
/// "Approval 2 of 3: Send email" is announced. Focus is never moved onto
/// Approve.
@_spi(Experimental) public struct MonarchAiToolApprovalQueue: View {
    private let parts: [MonarchAiToolCallPart]
    private let selectionBinding: Binding<Int>?
    private let options: MonarchAiToolApprovalOptions
    private let toolLabels: [String: String]
    private let cardLabels: MonarchAiToolApprovalLabels
    private let labels: MonarchAiToolApprovalQueueLabels
    private let summary: (@MainActor (MonarchAiToolCallPart) -> String?)?
    private let onAlwaysAllow: (@MainActor (String) -> Void)?
    private let onExpire: (@MainActor (MonarchAiToolCallPart) -> Void)?
    private let showsWaiting: Bool
    private let onAskAgain: (@MainActor (MonarchAiToolCallPart) -> Void)?
    private let onDeny: @MainActor (MonarchAiToolCallPart, String?) -> Void
    private let onApprove: @MainActor (MonarchAiToolCallPart, MonarchAiJSON?, MonarchAiToolApprovalScope) -> Void

    @Environment(\.monarchTheme) private var theme
    @State private var ownSelection = 0

    private typealias Tokens = MonarchAiToolApprovalTokens

    /// A queue of approvals.
    ///
    /// - Parameters:
    ///   - parts: The tool calls waiting for a decision, oldest first.
    ///   - selection: The call in view, counted from 0, when the app controls it. Kept inside when `nil`.
    ///   - options: What every card shows and offers: arguments, reason, risk and scopes.
    ///   - toolLabels: Display names by tool name. Unlisted tools get a humanized name.
    ///   - cardLabels: Replacements for the built-in strings of every card.
    ///   - labels: Replacements for the built-in strings of the queue.
    ///   - summary: The title of a call in plain words. Return `nil` for the tool's label.
    ///   - onAlwaysAllow: Shows "Always allow this tool" on each card, or is called for the scope `always`.
    ///   - onExpire: Called when the deadline of the call in view passes.
    ///   - showsWaiting: Lists the requests waiting behind the one in view.
    ///   - onAskAgain: Shows "Ask again" once a request expired, timed out or failed.
    ///   - onDeny: Called when the person denies the call in view, with the reason typed, if any.
    ///   - onApprove: Called when the person approves the call in view, with the edited input (or `nil`)
    ///     and the scope (`once` when no scope is offered).
    public init(
        _ parts: [MonarchAiToolCallPart],
        selection: Binding<Int>? = nil,
        options: MonarchAiToolApprovalOptions = MonarchAiToolApprovalOptions(),
        toolLabels: [String: String] = [:],
        cardLabels: MonarchAiToolApprovalLabels = MonarchAiToolApprovalLabels(),
        labels: MonarchAiToolApprovalQueueLabels = MonarchAiToolApprovalQueueLabels(),
        summary: (@MainActor (MonarchAiToolCallPart) -> String?)? = nil,
        onAlwaysAllow: (@MainActor (String) -> Void)? = nil,
        onExpire: (@MainActor (MonarchAiToolCallPart) -> Void)? = nil,
        showsWaiting: Bool = true,
        onAskAgain: (@MainActor (MonarchAiToolCallPart) -> Void)? = nil,
        onDeny: @escaping @MainActor (MonarchAiToolCallPart, String?) -> Void,
        onApprove: @escaping @MainActor (MonarchAiToolCallPart, MonarchAiJSON?, MonarchAiToolApprovalScope) -> Void
    ) {
        self.parts = parts
        self.selectionBinding = selection
        self.options = options
        self.toolLabels = toolLabels
        self.cardLabels = cardLabels
        self.labels = labels
        self.summary = summary
        self.onAlwaysAllow = onAlwaysAllow
        self.onExpire = onExpire
        self.showsWaiting = showsWaiting
        self.onAskAgain = onAskAgain
        self.onDeny = onDeny
        self.onApprove = onApprove
    }

    private var selection: Binding<Int> { selectionBinding ?? $ownSelection }
    private var index: Int { Tokens.queueIndex(selection.wrappedValue, count: parts.count) }

    private func title(of part: MonarchAiToolCallPart) -> String {
        Tokens.title(summary: summary?(part), part: part, toolLabels: toolLabels)
    }

    private func announcement(at index: Int) -> String {
        guard parts.indices.contains(index) else { return "" }
        return Tokens.queueAnnouncement(
            index: index,
            count: parts.count,
            title: title(of: parts[index]),
            labels: labels
        )
    }

    /// The content of the view.
    public var body: some View {
        if parts.indices.contains(index) {
            let part = parts[index]
            VStack(alignment: .leading, spacing: Tokens.buttonSpacing) {
                if parts.count > 1 {
                    bar
                }
                MonarchAiToolApproval(
                    part,
                    options: options,
                    summary: summary?(part),
                    toolLabels: toolLabels,
                    labels: cardLabels,
                    onAlwaysAllow: onAlwaysAllow,
                    onExpire: { onExpire?(part) },
                    onAskAgain: onAskAgain,
                    onDeny: { reason in onDeny(part, reason) },
                    onApprove: { input, scope in onApprove(part, input, scope) }
                )
                // The queue announces the request with its position; alone, the card announces itself.
                .announcingAppearance(parts.count < 2)
                // One card per call: its edits and reason start over.
                .id(part.id)
                if showsWaiting {
                    waiting(after: index)
                }
            }
            .accessibilityElement(children: .contain)
            .accessibilityLabel(labels.label ?? MonarchAiToolApprovalStrings.queueLabel)
            // When the list changes (the queue appears, or a decided call left it), say which request
            // is in view. A move by Previous or Next is announced by the switcher.
            .onChange(of: parts.map(\.id), initial: true) { _, _ in
                guard parts.count > 1 else { return }
                AccessibilityNotification.Announcement(announcement(at: index)).post()
            }
        }
    }

    /// The next requests by name, so people see what else waits.
    @ViewBuilder private func waiting(after index: Int) -> some View {
        ForEach(Array(parts.indices.dropFirst(index + 1).prefix(2)), id: \.self) { place in
            Button {
                selection.wrappedValue = place
            } label: {
                Text(title(of: parts[place]))
                    .monarchTextStyle(.body)
                    .foregroundStyle(theme.colors[role: Tokens.secondaryText])
                    .lineLimit(1)
                    .frame(maxWidth: .infinity, minHeight: MonarchAccessibility.minimumHitTarget, alignment: .leading)
                    .padding(.horizontal, MonarchTokens.Space.space4)
                    .contentShape(Rectangle())
                    .overlay(
                        MonarchShapes.control.strokeBorder(theme.colors.borderDefault, lineWidth: 1)
                    )
            }
            .buttonStyle(.plain)
            .accessibilityLabel(
                labels.show?(place + 1, parts.count, title(of: parts[place]))
                    ?? MonarchAiToolApprovalStrings.queueShow(place + 1, parts.count, title(of: parts[place]))
            )
        }
    }

    private var bar: some View {
        HStack(alignment: .center, spacing: Tokens.buttonSpacing) {
            Text(Tokens.queueWaiting(parts.count, labels: labels))
                .monarchTextStyle(.caption)
                .foregroundStyle(theme.colors[role: Tokens.secondaryText])
                .frame(maxWidth: .infinity, alignment: .leading)
            MonarchAiMessageBranch(
                selection: Binding(get: { index }, set: { selection.wrappedValue = $0 }),
                count: parts.count,
                label: labels.label ?? MonarchAiToolApprovalStrings.queueLabel,
                previousLabel: labels.previous ?? MonarchAiToolApprovalStrings.queuePrevious,
                nextLabel: labels.next ?? MonarchAiToolApprovalStrings.queueNext,
                formatPosition: { position, count in
                    Tokens.queuePosition(position, count: count, labels: labels)
                },
                // Read, and announced after a move, with the title of the request: "Approval 2 of 3: Send email".
                formatAnnouncement: { position, _ in announcement(at: position - 1) }
            )
        }
    }
}

#if DEBUG
    #Preview("MonarchAiToolApprovalQueue") {
        MonarchPreviewMatrix {
            MonarchAiToolApprovalQueue(
                [
                    MonarchAiToolCallPart(id: "1", name: "send_email", state: .pendingApproval),
                    MonarchAiToolCallPart(id: "2", name: "create_event", state: .pendingApproval, risk: .low),
                    MonarchAiToolCallPart(id: "3", name: "delete_records", state: .pendingApproval, risk: .destructive),
                ],
                onDeny: { _, _ in },
                onApprove: { _, _, _ in }
            )
        }
    }
#endif
