import MonarchTokens
import SwiftUI

/// One task of ``MonarchAiBackgroundTasks``: icon, title, status line,
/// detail, bar and actions.
struct MonarchAiBackgroundTasksRow: View {
    let task: MonarchAiBackgroundTask
    let now: Date
    let labels: MonarchAiBackgroundTasksLabels
    let actions: [MonarchAiBackgroundTaskAction]
    let perform: @MainActor (MonarchAiBackgroundTaskAction) -> Void

    @Environment(\.monarchTheme) private var theme
    @Environment(\.locale) private var locale
    @Environment(\.monarchAiPopoverCard) private var isCard

    private var buttons: [MonarchAiBackgroundTaskAction] { actions.filter { $0 != .dismiss } }

    var body: some View {
        VStack(alignment: .leading, spacing: MonarchAiBackgroundTasksTokens.rowSpacing) {
            HStack(alignment: .top, spacing: MonarchAiBackgroundTasksTokens.iconSpacing) {
                icon
                VStack(alignment: .leading, spacing: MonarchAiBackgroundTasksTokens.textSpacing) {
                    Text(task.title)
                        .monarchTextStyle(.bodyStrong)
                        .foregroundStyle(theme.colors[role: MonarchAiBackgroundTasksTokens.title])
                    // The status in strong text, then the agent and the time in muted text, as on the web.
                    let meta = MonarchAiBackgroundTasksTokens.meta(task, now: now, locale: locale, labels: labels)
                    MonarchFlowLayout(spacing: MonarchTokens.Space.space2) {
                        if let status = meta.first {
                            Text(status)
                                .monarchTextStyle(.caption, weight: .semibold)
                                .foregroundStyle(theme.colors.textDefault)
                        }
                        ForEach(Array(meta.dropFirst().enumerated()), id: \.offset) { _, part in
                            Text(part)
                                .monarchTextStyle(.caption)
                                .foregroundStyle(theme.colors[role: MonarchAiBackgroundTasksTokens.muted])
                        }
                    }
                    .accessibilityElement(children: .ignore)
                    .accessibilityLabel(meta.joined(separator: ", "))
                    if let detail = MonarchAiBackgroundTasksTokens.detail(task) {
                        Text(detail)
                            .monarchTextStyle(.caption)
                            .foregroundStyle(
                                theme.colors[role: MonarchAiBackgroundTasksTokens.detailColor(task.status)]
                            )
                    }
                }
                .frame(maxWidth: .infinity, alignment: .leading)
                .accessibilityElement(children: .combine)
                if actions.contains(.dismiss) {
                    Button {
                        perform(.dismiss)
                    } label: {
                        MonarchIcon(
                            systemName: MonarchAiBackgroundTasksTokens.dismissSymbol,
                            label: MonarchAiBackgroundTasksTokens.actionLabel(
                                .dismiss,
                                title: task.title,
                                labels: labels
                            ),
                            size: .sm
                        )
                        .foregroundStyle(theme.colors[role: MonarchAiBackgroundTasksTokens.muted])
                        .monarchMinimumHitTarget()
                        .contentShape(Rectangle())
                    }
                    .buttonStyle(.plain)
                }
            }
            if MonarchAiBackgroundTasksTokens.showsBar(task) {
                ProgressView(value: MonarchAiBackgroundTasksTokens.fraction(task)) {
                    EmptyView()
                }
                .progressViewStyle(.monarchLinear)
                .accessibilityLabel(
                    labels.progressLabel?(task.title) ?? MonarchAiBackgroundTasksStrings.progressLabel(task.title)
                )
                // Everything under a task's title starts where the title starts.
                .padding(.leading, textInset)
            }
            if !buttons.isEmpty {
                // A flow layout, so the buttons wrap at the largest text sizes.
                ViewThatFits(in: .horizontal) {
                    HStack(spacing: MonarchAiBackgroundTasksTokens.actionSpacing) { actionButtons }
                    VStack(alignment: .leading, spacing: MonarchAiBackgroundTasksTokens.actionSpacing) { actionButtons }
                }
                .padding(.leading, textInset)
            }
        }
        .padding(.vertical, isCard ? MonarchTokens.Space.space2 : MonarchAiBackgroundTasksTokens.rowPadding)
        .frame(maxWidth: isCard ? .infinity : nil, alignment: .leading)
        .swipeActions(edge: .trailing) {
            if actions.contains(.dismiss) {
                Button(MonarchAiBackgroundTasksTokens.actionTitle(.dismiss, labels: labels), role: .destructive) {
                    perform(.dismiss)
                }
            }
            if actions.contains(.cancel) {
                Button(MonarchAiBackgroundTasksTokens.actionTitle(.cancel, labels: labels), role: .destructive) {
                    perform(.cancel)
                }
            }
        }
    }

    /// The width of the icon column and its gap.
    private var textInset: CGFloat { 20 + MonarchAiBackgroundTasksTokens.iconSpacing }

    @ViewBuilder private var icon: some View {
        if task.status == .running {
            Circle()
                .trim(from: 0, to: 0.75)
                .stroke(theme.colors.aiStrong, style: StrokeStyle(lineWidth: 2, lineCap: .round))
                .frame(width: 16, height: 16)
                .frame(width: 20, height: 20)
                .accessibilityHidden(true)
        } else {
            MonarchIcon(systemName: MonarchAiBackgroundTasksTokens.symbol(task.status), size: .md)
                .foregroundStyle(theme.colors[role: MonarchAiBackgroundTasksTokens.symbolColor(task.status)])
        }
    }

    @ViewBuilder private var actionButtons: some View {
        ForEach(buttons, id: \.self) { action in
            MonarchButton(
                MonarchAiBackgroundTasksTokens.actionTitle(action, labels: labels),
                variant: variant(action),
                size: .sm
            ) {
                perform(action)
            }
            .accessibilityLabel(MonarchAiBackgroundTasksTokens.actionLabel(action, title: task.title, labels: labels))
        }
    }

    private func variant(_ action: MonarchAiBackgroundTaskAction) -> MonarchButtonVariant {
        switch action {
        case .respond: .primary
        case .retry, .open: .secondary
        case .cancel, .dismiss: .ghost
        }
    }
}
