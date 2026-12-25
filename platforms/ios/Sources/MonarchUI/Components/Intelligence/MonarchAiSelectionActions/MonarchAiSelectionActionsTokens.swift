import Foundation
import MonarchTokens
import SwiftUI

/// Component tokens and pure logic of ``MonarchAiSelectionActions``.
enum MonarchAiSelectionActionsTokens {
    /// The gap between the text and the bar, and inside the bar.
    static let spacing: CGFloat = MonarchTokens.Space.space3
    /// The gap between buttons.
    static let buttonSpacing: CGFloat = MonarchTokens.Space.space1
    /// The inner padding of the bar.
    static let barInset: CGFloat = MonarchTokens.Space.space2
    static let moreSymbol = "ellipsis"
    static let sendSymbol = "arrow.up"
    static let failedSymbol = "xmark.circle"
    static let closeSymbol = "xmark"
    static let doneSymbol = "checkmark.circle"

    /// The characters of the text that a passage covers, or nil when it is not in the text.
    static func range(of passage: String, in text: String) -> Range<Int>? {
        guard !passage.isEmpty, let found = text.range(of: passage) else { return nil }
        let start = text.distance(from: text.startIndex, to: found.lowerBound)
        return start..<(start + text.distance(from: found.lowerBound, to: found.upperBound))
    }

    /// The range without its leading and trailing spaces, inside the text. Nil when nothing is left.
    static func trimmed(_ range: Range<Int>, in text: String) -> Range<Int>? {
        let characters = Array(text)
        var lower = max(0, range.lowerBound)
        var upper = min(characters.count, range.upperBound)
        while lower < upper, characters[lower].isWhitespace { lower += 1 }
        while upper > lower, characters[upper - 1].isWhitespace { upper -= 1 }
        return lower < upper ? lower..<upper : nil
    }

    static func passage(_ range: Range<Int>, in text: String) -> String {
        String(Array(text)[range.clamped(to: 0..<text.count)])
    }

    /// The text with the range replaced.
    static func replacing(_ range: Range<Int>, with replacement: String, in text: String) -> String {
        let characters = Array(text)
        let safe = range.clamped(to: 0..<characters.count)
        return String(characters[..<safe.lowerBound]) + replacement + String(characters[safe.upperBound...])
    }

    /// The actions on the bar, and the ones in its menu under their headings.
    static func split(
        _ actions: [MonarchAiSelectionAction],
        visible: Int
    ) -> (bar: [MonarchAiSelectionAction], menu: [(group: String, actions: [MonarchAiSelectionAction])]) {
        let shown = max(0, visible)
        var order: [String] = []
        var groups: [String: [MonarchAiSelectionAction]] = [:]
        for action in actions.dropFirst(shown) {
            let group = action.group ?? ""
            if groups[group] == nil { order.append(group) }
            groups[group, default: []].append(action)
        }
        return (Array(actions.prefix(shown)), order.map { (group: $0, actions: groups[$0] ?? []) })
    }
}
