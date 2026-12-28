import Foundation

/// The decisions behind the deck, kept pure so they can be tested.
enum MonarchAiInsightDeckTokens {
    /// How far a finger travels sideways to turn the page.
    static let swipe: CGFloat = 48
    /// The height of the chart.
    static let chartHeight: CGFloat = 160

    /// The page kept inside the list.
    static func page(_ index: Int, count: Int) -> Int {
        max(0, min(index, count - 1))
    }

    /// One page on or back. After the last comes the first, so no button goes dead.
    static func turned(_ index: Int, by step: Int, count: Int) -> Int {
        guard count > 0 else { return 0 }
        return ((index + step) % count + count) % count
    }

    /// The sentence without its emphasis.
    static func plain(_ text: [MonarchAiInsightText]) -> String {
        text.map { piece in
            switch piece {
            case .words(let words): words
            case .figure(let figure): figure
            }
        }.joined()
    }

    /// Whether the figures name every line, so a legend would say it twice.
    static func figuresAreLegend(_ insight: MonarchAiInsight) -> Bool {
        guard let chart = insight.chart else { return false }
        return chart.series.allSatisfy { series in insight.figures.contains { $0.series == series.key } }
    }

    /// A point of the chart in words, such as `12 May: Returning 61%, New 22%`.
    static func point(_ index: Int, chart: MonarchAiInsightChart, noValue: String) -> String? {
        guard chart.categories.indices.contains(index) else { return nil }
        let values = chart.series.map { series in
            let value = series.values.indices.contains(index) ? series.values[index] : nil
            return "\(series.label) \(value.map { format($0, chart: chart) } ?? noValue)"
        }
        return "\(chart.categories[index]): \(values.joined(separator: ", "))"
    }

    static func format(_ value: Double, chart: MonarchAiInsightChart) -> String {
        chart.formatValue?(value) ?? value.formatted()
    }

    /// The written change, signed, with its unit.
    static func change(_ value: Double, unit: String?, locale: Locale = .current) -> String {
        let number = abs(value).formatted(.number.locale(locale))
        return unit.map { "\(number) \($0)" } ?? number
    }
}
