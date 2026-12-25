import MonarchTokens
import SwiftUI

/// The passages the assistant found before it answered: where each is, how much
/// was read, the text itself and the source it can be opened in.
///
/// ```swift
/// MonarchAiPassageList(passages) { passage in open = passage }
/// ```
@_spi(Experimental) public struct MonarchAiPassageList: View {
    private let passages: [MonarchAiPassage]
    private let isLoading: Bool
    private let lines: Int
    private let labels: MonarchAiPassageListLabels
    private let onOpen: (@MainActor (MonarchAiPassage) -> Void)?

    @Environment(\.monarchTheme) private var theme

    /// A list of passages.
    ///
    /// - Parameters:
    ///   - passages: The passages, best match first.
    ///   - isLoading: The search is still running.
    ///   - lines: Lines of text shown per passage.
    ///   - labels: Replaces built-in strings.
    ///   - onOpen: Called when a source is pressed, for example to open
    ///     ``MonarchAiSourcePreview``. Without it a source with a safe URL is a link.
    public init(
        _ passages: [MonarchAiPassage],
        isLoading: Bool = false,
        lines: Int = 3,
        labels: MonarchAiPassageListLabels = MonarchAiPassageListLabels(),
        onOpen: (@MainActor (MonarchAiPassage) -> Void)? = nil
    ) {
        self.passages = passages
        self.isLoading = isLoading
        self.lines = max(1, lines)
        self.labels = labels
        self.onOpen = onOpen
    }

    /// The list.
    public var body: some View {
        VStack(alignment: .leading, spacing: MonarchTokens.Space.space2) {
            HStack(alignment: .firstTextBaseline, spacing: MonarchTokens.Space.space2) {
                Text(labels.heading ?? MonarchAiPassageListStrings.heading)
                    .monarchTextStyle(.label)
                    .foregroundStyle(theme.colors.textDefault)
                    .accessibilityAddTraits(.isHeader)
                if !passages.isEmpty {
                    Text(verbatim: "\(passages.count)")
                        .monarchTextStyle(.caption)
                        .foregroundStyle(theme.colors.textMuted)
                        .accessibilityLabel(
                            labels.count?(passages.count) ?? MonarchAiPassageListStrings.count(passages.count)
                        )
                }
            }
            ForEach(Array(passages.enumerated()), id: \.element.id) { index, passage in
                if index > 0 { MonarchDivider() }
                row(passage)
            }
            if isLoading {
                MonarchAiResponseSkeleton(lines: 3, label: labels.loading ?? MonarchAiPassageListStrings.loading)
            } else if passages.isEmpty {
                Text(labels.empty ?? MonarchAiPassageListStrings.empty)
                    .monarchTextStyle(.body)
                    .foregroundStyle(theme.colors.textMuted)
            }
        }
        .frame(maxWidth: .infinity, alignment: .leading)
        .accessibilityElement(children: .contain)
    }

    private func row(_ passage: MonarchAiPassage) -> some View {
        VStack(alignment: .leading, spacing: MonarchTokens.Space.space1) {
            HStack(alignment: .firstTextBaseline, spacing: MonarchTokens.Space.space2) {
                Text(passage.title)
                    .monarchTextStyle(.bodyStrong)
                    .foregroundStyle(theme.colors.textDefault)
                    .frame(maxWidth: .infinity, alignment: .leading)
                if let size = passage.size {
                    Text(size)
                        .monarchTextStyle(.caption)
                        .foregroundStyle(theme.colors.textMuted)
                }
            }
            Text(passage.text)
                .monarchTextStyle(.body)
                .foregroundStyle(theme.colors.textMuted)
                .lineLimit(lines)
            source(passage)
        }
    }

    @ViewBuilder private func source(_ passage: MonarchAiPassage) -> some View {
        let source = passage.source
        let spoken = labels.open?(source.title) ?? MonarchAiPassageListStrings.open(source.title)
        if let onOpen {
            Button {
                onOpen(passage)
            } label: {
                chip(source)
            }
            .buttonStyle(.plain)
            .monarchMinimumHitTarget()
            .accessibilityLabel(spoken)
        } else if let url = MonarchAiSourceFormat.safeURL(source.url) {
            Link(destination: url) { chip(source) }
                .buttonStyle(.plain)
                .monarchMinimumHitTarget()
                .accessibilityLabel(spoken)
        } else {
            chip(source)
        }
    }

    private func chip(_ source: MonarchAiSourcePart) -> some View {
        HStack(spacing: MonarchTokens.Space.space2) {
            MonarchIcon(systemName: MonarchAiSourceFormat.symbol(source.kind), size: .sm)
                .foregroundStyle(theme.colors.textMuted)
                .accessibilityHidden(true)
            Text(source.title)
                .monarchTextStyle(.caption)
                .foregroundStyle(theme.colors.textDefault)
                .multilineTextAlignment(.leading)
        }
    }
}

#if DEBUG
    #Preview("MonarchAiPassageList") {
        MonarchPreviewMatrix {
            MonarchAiPassageList(
                [
                    MonarchAiPassage(
                        id: "1",
                        title: "Late replies",
                        text: "Replies after the closing date are counted only if there is room.",
                        source: MonarchAiSourcePart(id: "s", title: "Volunteer guide", kind: .doc),
                        size: "264 words"
                    )
                ],
                onOpen: { _ in }
            )
        }
    }
#endif
