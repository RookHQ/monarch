import Foundation

/// A piece of an insight's sentence.
@_spi(Experimental) public enum MonarchAiInsightText: Sendable, Hashable {
    /// Plain words.
    case words(String)
    /// A figure that stands out.
    case figure(String)
}

/// The change beside a key figure. Its direction and whether it is good are
/// read out, never carried by colour alone.
@_spi(Experimental) public struct MonarchAiInsightChange: Sendable, Hashable {
    /// How much it changed, in the unit of the figure.
    public var value: Double
    /// Written after the number, for example `pt`.
    public var unit: String?
    /// Which way is good.
    public var goodDirection: MonarchDeltaIndicatorGoodDirection

    /// A change.
    public init(_ value: Double, unit: String? = nil, goodDirection: MonarchDeltaIndicatorGoodDirection = .up) {
        self.value = value
        self.unit = unit
        self.goodDirection = goodDirection
    }
}

/// A key figure under the sentence.
@_spi(Experimental) public struct MonarchAiInsightFigure: Sendable, Hashable {
    /// What it is.
    public var label: String
    /// The figure as text, already formatted, for example `61%`.
    public var value: String
    /// The change beside it.
    public var change: MonarchAiInsightChange?
    /// The key of the chart series this figure belongs to: it then shows that series' line.
    public var series: String?

    /// A figure.
    public init(label: String, value: String, change: MonarchAiInsightChange? = nil, series: String? = nil) {
        self.label = label
        self.value = value
        self.change = change
        self.series = series
    }
}

/// The chart of an insight: the data of a ``MonarchLineChart``.
@_spi(Experimental) public struct MonarchAiInsightChart: Sendable {
    /// What the chart shows. Names the chart and its table.
    public var title: String
    /// The labels along the horizontal axis.
    public var categories: [String]
    /// The lines.
    public var series: [MonarchLineChartSeries]
    /// The name of the horizontal axis.
    public var xTitle: String?
    /// The values the axis covers.
    public var valueDomain: ClosedRange<Double>?
    /// A line or an area.
    public var variant: MonarchLineChartVariant
    /// Straight or smooth.
    public var curve: MonarchLineChartCurve
    /// Writes a value.
    public var formatValue: (@Sendable (Double) -> String)?

    /// A chart.
    public init(
        title: String,
        categories: [String],
        series: [MonarchLineChartSeries],
        xTitle: String? = nil,
        valueDomain: ClosedRange<Double>? = nil,
        variant: MonarchLineChartVariant = .line,
        curve: MonarchLineChartCurve = .monotone,
        formatValue: (@Sendable (Double) -> String)? = nil
    ) {
        self.title = title
        self.categories = categories
        self.series = series
        self.xTitle = xTitle
        self.valueDomain = valueDomain
        self.variant = variant
        self.curve = curve
        self.formatValue = formatValue
    }
}

/// One insight.
@_spi(Experimental) public struct MonarchAiInsight: Identifiable, Sendable {
    /// The id of the insight.
    public var id: String
    /// The insight in one sentence.
    public var text: [MonarchAiInsightText]
    /// One to three key figures.
    public var figures: [MonarchAiInsightFigure]
    /// A small chart to look into.
    public var chart: MonarchAiInsightChart?
    /// One question the person may want to ask next.
    public var question: String?
    /// How the assistant came to this, shown when the person asks.
    public var reason: String?
    /// What it is based on, shown with the reason.
    public var sources: [MonarchAiSourceListItem]

    /// An insight.
    public init(
        id: String,
        text: [MonarchAiInsightText],
        figures: [MonarchAiInsightFigure] = [],
        chart: MonarchAiInsightChart? = nil,
        question: String? = nil,
        reason: String? = nil,
        sources: [MonarchAiSourceListItem] = []
    ) {
        self.id = id
        self.text = text
        self.figures = figures
        self.chart = chart
        self.question = question
        self.reason = reason
        self.sources = sources
    }
}

/// Where the insights are in loading.
@_spi(Experimental) public enum MonarchAiInsightDeckStatus: Sendable, Hashable {
    /// Ready to read.
    case ready
    /// Still loading.
    case loading
    /// They could not be loaded.
    case error
}
