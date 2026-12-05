import MonarchTokens
import SwiftUI
import Testing

@testable import MonarchUI

@Suite("Chart accent and axis labels")
struct MonarchChartAccentTests {
    private let backgrounds: [KeyPath<MonarchColorTokens, MonarchRGBA>] = [
        \.bgCanvas, \.bgSurface, \.bgRaised, \.bgSubtle,
    ]

    @Test("The accent series colour meets the theme's non-text target for every bundled accent and theme")
    func accentContrast() {
        for theme in MonarchTokens.themes {
            let target = theme.isHighContrast ? 4.5 : 3.0
            for accent in MonarchTokens.Accents.all {
                let colors = theme.withAccent(accent).colors
                // The theme's target, read from the colours, picks the same role as the theme's own flag.
                #expect(MonarchChartAccent.role(colors) == MonarchChartAccent.role(colors, target: target))
                for background in backgrounds {
                    let ratio = MonarchChartAccent.contrast(colors.dataAccent, colors[keyPath: background])
                    #expect(ratio >= target, "\(accent.id) \(theme.id)")
                }
                let solidFits = backgrounds.allSatisfy {
                    MonarchChartAccent.contrast(colors.accentSolid, colors[keyPath: $0]) >= target
                }
                #expect(colors.dataAccent == (solidFits ? colors.accentSolid : colors.accentStrong))
            }
        }
    }

    @Test("The brand fill is kept where it reads; a light brand falls back to the strong role")
    func accentRole() {
        let links = MonarchTokens.light.withAccent(MonarchTokens.Accents.links).colors
        let base = MonarchTokens.light.withAccent(MonarchTokens.Accents.base).colors
        #expect(MonarchChartAccent.role(links) == .solid)
        #expect(MonarchChartAccent.role(base) == .strong)
    }

    @Test("The accent maps to the accent series role and the accent tint")
    func accentRoles() {
        #expect(MonarchChartLegendTokens.role(.accent) == \MonarchColorTokens.dataAccent)
        #expect(MonarchChartLegendTokens.tintRole(.accent) == \MonarchColorTokens.accentSubtle)
        #expect(MonarchChartLegendTokens.tintRole(.data1) == nil)
    }

    @Test("Accent first puts the accent before the five data slots; the default order is unchanged")
    func palettes() {
        let data = (0..<6).map { MonarchChartLegendTokens.color(nil, index: $0) }
        #expect(data == [.data1, .data2, .data3, .data4, .data5, .neutral])
        let accentFirst = (0..<7).map { MonarchChartLegendTokens.color(nil, index: $0, palette: .accentFirst) }
        #expect(accentFirst == [.accent, .data1, .data2, .data3, .data4, .data5, .neutral])
        #expect(MonarchChartLegendTokens.color(.data3, index: 0, palette: .accentFirst) == .data3)
    }

    @Test("A burndown in accent first draws the remaining work in the accent and the scope in data 1")
    func burndownPalette() {
        #expect(MonarchBurndownChartTokens.color(.remaining) == .data1)
        #expect(MonarchBurndownChartTokens.color(.scope) == .data2)
        #expect(MonarchBurndownChartTokens.color(.remaining, palette: .accentFirst) == .accent)
        #expect(MonarchBurndownChartTokens.color(.scope, palette: .accentFirst) == .data1)
        #expect(MonarchBurndownChartTokens.color(.ideal, palette: .accentFirst) == .neutral)
    }

    @Test("Bar lists and funnels take a colour, the first data slot by default")
    func singleColour() {
        #expect(MonarchBarListTokens.bar(isHighlighted: false) == \MonarchColorTokens.data1)
        #expect(MonarchBarListTokens.bar(isHighlighted: false, color: .accent) == \MonarchColorTokens.dataAccent)
    }

    @Test("Overlapping areas fill an accent series with the flat tint and paint it first; stacks keep their order")
    func areaTint() {
        let series = MonarchLineChartTokens.resolve(
            [
                MonarchLineChartSeries("web", label: "Web", values: [1, 2]),
                MonarchLineChartSeries("app", label: "App", values: [2, 3], color: .accent),
            ],
            count: 2
        )
        #expect(MonarchAreaChartTokens.tintRole(series[1], stacking: .overlap) == \MonarchColorTokens.accentSubtle)
        #expect(MonarchAreaChartTokens.tintRole(series[1], stacking: .stacked) == nil)
        #expect(MonarchAreaChartTokens.tintRole(series[0], stacking: .overlap) == nil)
        #expect(MonarchLineChartTokens.paintOrder(series, variant: .area).map(\.key) == ["app", "web"])
        #expect(MonarchLineChartTokens.paintOrder(series, variant: .line).map(\.key) == ["web", "app"])
    }

    /// The leading and trailing edge of each shown label, anchored as the axis draws them.
    private func overlaps(_ positions: [CGFloat], _ labels: [String], _ shown: [Int]) -> Bool {
        let last = positions.count - 1
        let boxes = shown.map { index -> (CGFloat, CGFloat) in
            let width = MonarchChartAxisLabels.estimatedWidth(labels[index])
            let point = positions[index]
            if index == 0 { return (point, point + width) }
            if index == last { return (point - width, point) }
            return (point - width / 2, point + width / 2)
        }
        return zip(boxes, boxes.dropFirst()).contains { $0.1 > $1.0 }
    }

    @Test("Thirty daily labels on a phone-width plot never touch, the first always shown")
    func phoneAxis() {
        let calendar = Calendar(identifier: .gregorian)
        let start = Date(timeIntervalSince1970: 1_793_577_600)
        let dates = (0..<30).compactMap { calendar.date(byAdding: .day, value: $0, to: start) }
        let labels = dates.indices.map { "Nov \($0 + 2), 2026" }
        let positions = MonarchChartAxisLabels.positions(.dates(dates), width: 300)
        let shown = MonarchChartAxisLabels.indices(.dates(dates), labels: labels, width: 300)
        #expect(shown.first == 0)
        #expect(!overlaps(positions, labels, shown))
    }

    @Test("Uneven dates are measured by time, so two close days do not both get a label")
    func unevenDates() {
        let day: TimeInterval = 86_400
        let start = Date(timeIntervalSince1970: 1_793_577_600)
        let dates = [start, start.addingTimeInterval(day), start.addingTimeInterval(30 * day)]
        let shown = MonarchChartAxisLabels.indices(.dates(dates), labels: ["Nov 2", "Nov 3", "Dec 2"], width: 300)
        #expect(shown == [0, 2])
    }

    @Test("The last point is labelled when it fits; a single label stays when nothing else fits")
    func edges() {
        #expect(MonarchChartAxisLabels.fit(positions: [0, 400], widths: [20, 20]) == [0, 1])
        #expect(MonarchChartAxisLabels.fit(positions: [0, 10], widths: [40, 40]) == [0])
        #expect(MonarchChartAxisLabels.fit(positions: [], widths: []) == [])
    }
}
