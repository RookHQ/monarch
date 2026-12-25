import Foundation
import MonarchTokens

/// Component tokens and pure logic of ``MonarchAiFineTune``.
enum MonarchAiFineTuneTokens {
    static let spacing: CGFloat = MonarchTokens.Space.space3
    static let tightSpacing: CGFloat = MonarchTokens.Space.space2
    /// The width of the property names beside their controls.
    static let name: CGFloat = 92
    /// The points of drag that make one step.
    static let dragStep: CGFloat = 4
    static let historyLimit = 50
    static let assistantSymbol = "cpu"
    static let acceptSymbol = "checkmark"
    static let revertSymbol = "xmark"
    static let menuSymbol = "chevron.down"

    static func clamped(_ value: Double, to range: ClosedRange<Double>?) -> Double {
        guard let range else { return value }
        return min(range.upperBound, max(range.lowerBound, value))
    }

    /// The value after a drag of `distance` points from `start`.
    static func dragged(
        from start: Double,
        by distance: CGFloat,
        step: Double,
        range: ClosedRange<Double>?
    ) -> Double {
        let steps = (Double(distance) / Double(dragStep)).rounded()
        return clamped(start + steps * step, to: range)
    }

    /// A number without a needless decimal point, in the person's format.
    static func number(_ value: Double, locale: Locale = .autoupdatingCurrent) -> String {
        value.formatted(.number.locale(locale).precision(.fractionLength(0...2)))
    }

    /// The number typed, in the person's format or with a plain point. Nil when it is not one.
    static func parse(_ text: String, locale: Locale = .autoupdatingCurrent) -> Double? {
        let trimmed = text.trimmingCharacters(in: .whitespaces)
        if let number = Double(trimmed), number.isFinite { return number }
        return try? Double(trimmed, format: .number.locale(locale))
    }

    /// A value as people read it, with the field's unit or option label.
    static func text(
        _ value: MonarchAiFineTuneValue?,
        field: MonarchAiFineTuneField,
        on: String,
        off: String,
        empty: String
    )
        -> String
    {
        switch (value, field.kind) {
        case (.number(let number), .number(_, _, let unit)):
            return unit.map { "\(Self.number(number)) \($0)" } ?? Self.number(number)
        case (.number(let number), _): return Self.number(number)
        case (.flag(let flag), _): return flag ? on : off
        case (.text(let text), .choice(let options)), (.text(let text), .color(let options)):
            return options.first { $0.value == text }?.label ?? text
        case (.text(let text), _): return text.isEmpty ? empty : text
        case (nil, _): return empty
        }
    }

    /// The suggested fields still waiting for a decision, in the order they are shown.
    static func pending(
        _ proposal: MonarchAiFineTuneProposal?,
        sections: [MonarchAiFineTuneSection],
        values: [String: MonarchAiFineTuneValue],
        decided: Set<String>
    ) -> [String] {
        guard let proposal else { return [] }
        return sections.flatMap(\.fields).map(\.id).filter { id in
            guard let suggested = proposal.values[id], !decided.contains(id) else { return false }
            return suggested != values[id]
        }
    }
}
