import Foundation
import MonarchTokens
import SwiftUI

/// The x labels of a time or category axis, chosen as the web's
/// `fitLabelIndices` chooses them, so no two labels touch.
enum MonarchChartAxisLabels {
    /// The space kept between two labels.
    static let gap: CGFloat = MonarchTokens.Space.space3
    /// The size the label widths are estimated at: the axis label size.
    static let fontSize: CGFloat = MonarchTokens.FontSize.xs2
    /// The plot width used before the plot has been measured: a phone.
    static let fallbackWidth: CGFloat = 300

    /// A rough width of `text` at `fontSize`, the web's `estimateTextWidth`,
    /// so both platforms pick the same labels.
    static func estimatedWidth(_ text: String, fontSize: CGFloat = fontSize) -> CGFloat {
        (CGFloat(text.count) * fontSize * 0.6).rounded(.up)
    }

    /// Where each x value sits along a plot `width` wide, from its leading
    /// edge: dates by time, so uneven dates show, categories evenly.
    static func positions(_ xs: MonarchLineChartTokens.XValues, width: CGFloat) -> [CGFloat] {
        switch xs {
        case .dates(let dates):
            guard let first = dates.first, let last = dates.last, dates.count > 1 else {
                return dates.map { _ in 0 }
            }
            let span = last.timeIntervalSince(first)
            guard span > 0 else { return evenPositions(dates.count, width: width) }
            return dates.map { CGFloat($0.timeIntervalSince(first) / span) * width }
        case .categories(let categories):
            return evenPositions(categories.count, width: width)
        }
    }

    private static func evenPositions(_ count: Int, width: CGFloat) -> [CGFloat] {
        guard count > 1 else { return Array(repeating: 0, count: count) }
        return (0..<count).map { CGFloat($0) / CGFloat(count - 1) * width }
    }

    /// The indices of the labels to write. Each label is measured where it
    /// really sits: the first starts at its point, the last ends at its
    /// point and the rest are centred. Labels are taken at a regular stride
    /// from the first; the last point is labelled when it fits, replacing
    /// the label before it when the two would touch.
    static func fit(positions: [CGFloat], widths: [CGFloat], gap: CGFloat = gap) -> [Int] {
        let count = min(positions.count, widths.count)
        guard count > 1 else { return count == 1 ? [0] : [] }
        let last = count - 1
        func box(_ index: Int) -> (CGFloat, CGFloat) {
            let point = positions[index]
            let width = widths[index]
            if index == 0 { return (point, point + width) }
            if index == last { return (point - width, point) }
            return (point - width / 2, point + width / 2)
        }
        func clear(_ a: Int, _ b: Int) -> Bool { box(a).1 + gap <= box(b).0 }
        for step in 1..<count {
            var out = [0]
            var fits = true
            for index in stride(from: step, to: count, by: step) {
                if !clear(out[out.count - 1], index) {
                    fits = false
                    break
                }
                out.append(index)
            }
            guard fits else { continue }
            let previous = out[out.count - 1]
            if previous != last {
                if clear(previous, last) {
                    out.append(last)
                } else if out.count > 1, clear(out[out.count - 2], last) {
                    out[out.count - 1] = last
                }
            }
            return out
        }
        return [0]
    }

    /// The labels to write for `labels` at `xs` on a plot `width` wide.
    static func indices(_ xs: MonarchLineChartTokens.XValues, labels: [String], width: CGFloat) -> [Int] {
        let plotWidth = width > 0 ? width : fallbackWidth
        return fit(positions: positions(xs, width: plotWidth), widths: labels.map { estimatedWidth($0) })
    }

    /// Where a label sits against its tick: the first starts there, the last
    /// ends there, the rest centre.
    static func anchor(_ index: Int?, count: Int) -> UnitPoint {
        guard let index, count > 1 else { return .top }
        if index == 0 { return .topLeading }
        if index == count - 1 { return .topTrailing }
        return .top
    }
}
