import MonarchTokens
import SwiftUI

/// Several insights in one card, one at a time. Each is a sentence with its key
/// figures, a small chart and one question to ask next. Turn the page with the
/// buttons or a swipe; move over the chart to read each point in words, or view
/// it as a table. How the assistant came to it, and from what, opens on request.
///
/// ```swift
/// MonarchAiInsightDeck(insights, onAsk: { question, _ in ask(question) })
/// ```
@_spi(Experimental) public struct MonarchAiInsightDeck: View {
    private let insights: [MonarchAiInsight]
    private let index: Binding<Int>?
    private let status: MonarchAiInsightDeckStatus
    private let labels: MonarchAiInsightDeckLabels
    private let onAsk: (@MainActor (String, MonarchAiInsight) -> Void)?
    private let onDismiss: (@MainActor (MonarchAiInsight) -> Void)?
    private let onOpenSource: (@MainActor (MonarchAiSourceListItem) -> Void)?
    private let onRetry: (@MainActor () -> Void)?

    @Environment(\.monarchTheme) private var theme
    @Environment(\.layoutDirection) private var layoutDirection
    @State private var ownIndex = 0
    @State private var openWhy: String?
    @State private var point: Int?

    /// A deck of insights.
    ///
    /// - Parameters:
    ///   - insights: Most useful first. Remove one when `onDismiss` reports it.
    ///   - index: The position, when you keep it.
    ///   - status: Ready, loading or failed.
    ///   - labels: Replaces built-in strings.
    ///   - onAsk: Asks the follow-up question. Without it the question is not shown.
    ///   - onDismiss: Shows the dismiss button.
    ///   - onOpenSource: Opens a source. Without it a source with a safe URL is a link.
    ///   - onRetry: Loads again after a failure.
    public init(
        _ insights: [MonarchAiInsight],
        index: Binding<Int>? = nil,
        status: MonarchAiInsightDeckStatus = .ready,
        labels: MonarchAiInsightDeckLabels = MonarchAiInsightDeckLabels(),
        onAsk: (@MainActor (String, MonarchAiInsight) -> Void)? = nil,
        onDismiss: (@MainActor (MonarchAiInsight) -> Void)? = nil,
        onOpenSource: (@MainActor (MonarchAiSourceListItem) -> Void)? = nil,
        onRetry: (@MainActor () -> Void)? = nil
    ) {
        self.insights = insights
        self.index = index
        self.status = status
        self.labels = labels
        self.onAsk = onAsk
        self.onDismiss = onDismiss
        self.onOpenSource = onOpenSource
        self.onRetry = onRetry
    }

    /// The card.
    public var body: some View {
        MonarchCard {
            VStack(alignment: .leading, spacing: MonarchTokens.Space.space3) {
                header
                switch status {
                case .loading:
                    MonarchAiResponseSkeleton(lines: 4, label: word(labels.loading, "loading"))
                case .error:
                    failure
                case .ready:
                    if let insight = current {
                        page(insight)
                    } else {
                        Text(word(labels.empty, "empty"))
                            .monarchTextStyle(.body)
                            .foregroundStyle(theme.colors.textMuted)
                    }
                }
            }
            .frame(maxWidth: .infinity, alignment: .leading)
        }
        .accessibilityElement(children: .contain)
    }

    private var position: Int {
        MonarchAiInsightDeckTokens.page(index?.wrappedValue ?? ownIndex, count: insights.count)
    }

    private var current: MonarchAiInsight? {
        status == .ready && insights.indices.contains(position) ? insights[position] : nil
    }

    private func word(_ override: String?, _ key: String) -> String {
        override ?? MonarchAiInsightDeckStrings.string(key)
    }

    private func announce(_ text: String) {
        AccessibilityNotification.Announcement(text).post()
    }

    private func turn(_ step: Int) {
        guard insights.count > 1 else { return }
        let next = MonarchAiInsightDeckTokens.turned(position, by: step, count: insights.count)
        openWhy = nil
        point = nil
        if let index { index.wrappedValue = next } else { ownIndex = next }
        announce(
            "\(MonarchAiInsightDeckStrings.announce(next + 1, insights.count)). "
                + MonarchAiInsightDeckTokens.plain(insights[next].text)
        )
    }

    private var header: some View {
        HStack(spacing: MonarchTokens.Space.space1) {
            Text(word(labels.title, "title"))
                .monarchTextStyle(.bodyStrong)
                .foregroundStyle(theme.colors.textDefault)
                .accessibilityAddTraits(.isHeader)
                .frame(maxWidth: .infinity, alignment: .leading)
            if let insight = current {
                if insights.count > 1 {
                    iconButton("chevron.left", word(labels.previous, "previous")) { turn(-1) }
                    Text(
                        labels.position?(position + 1, insights.count)
                            ?? MonarchAiInsightDeckStrings.position(position + 1, insights.count)
                    )
                    .monarchTextStyle(.caption)
                    .monospacedDigit()
                    .foregroundStyle(theme.colors.textMuted)
                    iconButton("chevron.right", word(labels.next, "next")) { turn(1) }
                }
                if let onDismiss {
                    iconButton("xmark", word(labels.dismiss, "dismiss")) {
                        openWhy = nil
                        point = nil
                        announce(word(labels.dismissed, "dismissed"))
                        onDismiss(insight)
                    }
                }
            }
        }
    }

    private func iconButton(_ symbol: String, _ label: String, action: @escaping () -> Void) -> some View {
        Button(action: action) {
            MonarchIcon(systemName: symbol, size: .sm)
                .flipsForRightToLeftLayoutDirection(true)
                .foregroundStyle(theme.colors.textMuted)
                .frame(width: 28, height: 28)
        }
        .buttonStyle(.plain)
        .monarchMinimumHitTarget()
        .accessibilityLabel(label)
    }

    @ViewBuilder private var failure: some View {
        let message = word(labels.error, "error")
        if let onRetry {
            MonarchInlineErrorRetry(message, retryLabel: word(labels.retry, "retry"), onRetry: onRetry)
        } else {
            Text(message)
                .monarchTextStyle(.body)
                .foregroundStyle(theme.colors.textDefault)
        }
    }

    private var swipe: some Gesture {
        DragGesture(minimumDistance: 16)
            .onEnded { drag in
                let across = drag.translation.width
                guard abs(across) >= MonarchAiInsightDeckTokens.swipe, abs(across) > abs(drag.translation.height)
                else { return }
                let forward = layoutDirection == .rightToLeft ? across > 0 : across < 0
                turn(forward ? 1 : -1)
            }
    }

    private func page(_ insight: MonarchAiInsight) -> some View {
        VStack(alignment: .leading, spacing: MonarchTokens.Space.space3) {
            VStack(alignment: .leading, spacing: MonarchTokens.Space.space3) {
                sentence(insight.text)
                if !insight.figures.isEmpty { figures(insight) }
            }
            .frame(maxWidth: .infinity, alignment: .leading)
            .contentShape(Rectangle())
            // The chart keeps sideways drags for reading its points.
            .simultaneousGesture(swipe)
            if let chart = insight.chart {
                plot(chart, insight: insight)
                    .padding(.top, MonarchTokens.Space.space2)
            }
            if let question = insight.question, let onAsk {
                MonarchButton(question, variant: .secondary, size: .sm) { onAsk(question, insight) }
            }
            if insight.reason != nil || !insight.sources.isEmpty { why(insight) }
        }
        .id(insight.id)
    }

    private func sentence(_ pieces: [MonarchAiInsightText]) -> some View {
        var text = AttributedString()
        for piece in pieces {
            switch piece {
            case .words(let words):
                var run = AttributedString(words)
                run.foregroundColor = theme.colors.textMuted
                text += run
            case .figure(let figure):
                var run = AttributedString(figure)
                run.foregroundColor = theme.colors.textDefault
                run.inlinePresentationIntent = .stronglyEmphasized
                text += run
            }
        }
        return Text(text).monarchTextStyle(.subheading)
    }

    private func figures(_ insight: MonarchAiInsight) -> some View {
        MonarchFlowLayout(spacing: MonarchTokens.Space.space6, rowSpacing: MonarchTokens.Space.space2) {
            ForEach(insight.figures, id: \.self) { figure in
                VStack(alignment: .leading, spacing: MonarchTokens.Space.space1) {
                    HStack(spacing: MonarchTokens.Space.space2) {
                        mark(figure.series, chart: insight.chart)
                        Text(figure.label)
                            .monarchTextStyle(.caption)
                            .foregroundStyle(theme.colors.textMuted)
                    }
                    HStack(alignment: .firstTextBaseline, spacing: MonarchTokens.Space.space2) {
                        Text(figure.value)
                            .monarchTextStyle(.subheading)
                            .foregroundStyle(theme.colors.textDefault)
                        if let change = figure.change {
                            MonarchDeltaIndicator(
                                change.value,
                                goodDirection: change.goodDirection,
                                formatValue: { MonarchAiInsightDeckTokens.change($0, unit: change.unit) }
                            )
                            // A change is one figure; it moves to the next row whole.
                            .fixedSize()
                        }
                    }
                }
                .accessibilityElement(children: .combine)
            }
        }
    }

    /// The line of the series a figure belongs to, dashed as in the chart.
    @ViewBuilder private func mark(_ key: String?, chart: MonarchAiInsightChart?) -> some View {
        if let chart, let key, let index = chart.series.firstIndex(where: { $0.key == key }) {
            let series = chart.series[index]
            let color = MonarchChartLegendTokens.color(series.color, index: index)
            HStack(spacing: 2) {
                ForEach(0..<(series.isDashed ? 3 : 1), id: \.self) { _ in
                    Capsule().frame(width: series.isDashed ? 4 : 16, height: 2)
                }
            }
            .foregroundStyle(theme.colors[role: MonarchChartLegendTokens.role(color)])
            .accessibilityHidden(true)
        }
    }

    private func plot(_ chart: MonarchAiInsightChart, insight: MonarchAiInsight) -> some View {
        // The words follow the chart's inspected point.
        let words = point.flatMap {
            MonarchAiInsightDeckTokens.point($0, chart: chart, noValue: MonarchAiInsightDeckStrings.string("noValue"))
        }
        let period = chart.categories.first.flatMap { first in
            chart.categories.last.map { MonarchAiInsightDeckStrings.period(first, $0) }
        }
        let format = chart.formatValue
        return MonarchLineChart(
            chart.title,
            categories: chart.categories,
            series: chart.series,
            description: words ?? period,
            xTitle: chart.xTitle,
            variant: chart.variant,
            curve: chart.curve,
            valueDomain: chart.valueDomain,
            isLegendInteractive: false,
            activeIndex: $point,
            height: MonarchAiInsightDeckTokens.chartHeight,
            formatValue: format.map { format in { format($0) } }
        )
        // The deck is the card; the chart sits flat inside it.
        .environment(\.monarchChartBare, true)
        .environment(\.monarchChartTickFormat, format)
    }

    private func why(_ insight: MonarchAiInsight) -> some View {
        let isOpen = openWhy == insight.id
        return VStack(alignment: .leading, spacing: MonarchTokens.Space.space2) {
            Button {
                openWhy = isOpen ? nil : insight.id
            } label: {
                HStack(spacing: MonarchTokens.Space.space1) {
                    Text(word(labels.why, "why"))
                    MonarchIcon(systemName: isOpen ? "chevron.up" : "chevron.down", size: .sm)
                }
            }
            .buttonStyle(.monarch(.ghost, size: .sm))
            .frame(maxWidth: .infinity, alignment: .trailing)
            if isOpen {
                MonarchDivider()
                if let reason = insight.reason {
                    Text(reason)
                        .monarchTextStyle(.body)
                        .foregroundStyle(theme.colors.textMuted)
                }
                if !insight.sources.isEmpty {
                    MonarchAiSourceList(insight.sources, onOpen: onOpenSource)
                }
            }
        }
    }
}

#if DEBUG
    #Preview("MonarchAiInsightDeck") {
        MonarchPreviewMatrix {
            MonarchAiInsightDeck(
                [
                    MonarchAiInsight(
                        id: "1",
                        text: [.words("Returning customers now place "), .figure("61%"), .words(" of orders.")],
                        figures: [MonarchAiInsightFigure(label: "Returning", value: "61%", series: "a")],
                        chart: MonarchAiInsightChart(
                            title: "Share of orders by week",
                            categories: ["3 Mar", "10 Mar", "17 Mar"],
                            series: [MonarchLineChartSeries("a", label: "Returning", values: [48, 55, 61])]
                        ),
                        question: "What brought them back?",
                        reason: "Compared who placed each order."
                    )
                ],
                onAsk: { _, _ in },
                onDismiss: { _ in }
            )
        }
    }
#endif
