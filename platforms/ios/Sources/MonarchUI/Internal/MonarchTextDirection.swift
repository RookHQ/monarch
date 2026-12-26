import SwiftUI

/// The direction a piece of text written by a person or a model reads in, whatever the direction of
/// the interface around it: the web's `dir="auto"`.
enum MonarchTextDirection {
    /// The direction of the first strongly directional character (Unicode's first-strong rule), or
    /// `nil` when the text has none: digits, punctuation, emoji or nothing at all.
    static func firstStrong(_ text: String) -> LayoutDirection? {
        for scalar in text.unicodeScalars {
            if isRightToLeft(scalar) { return .rightToLeft }
            if scalar.properties.isAlphabetic { return .leftToRight }
        }
        return nil
    }

    /// The direction text is laid out in: its own, else the interface's.
    static func resolved(_ text: String, inherited: LayoutDirection) -> LayoutDirection {
        firstStrong(text) ?? inherited
    }

    /// Whether a character belongs to a right-to-left script: Hebrew, Arabic, Syriac, Thaana, N'Ko,
    /// Samaritan, Mandaic, their presentation forms, and the right-to-left blocks of the other planes.
    static func isRightToLeft(_ scalar: Unicode.Scalar) -> Bool {
        switch scalar.value {
        case 0x0590...0x08FF, 0xFB1D...0xFDFF, 0xFE70...0xFEFF, 0x10800...0x10FFF, 0x1E800...0x1EFFF:
            // The Arabic blocks also hold digits and marks that take the direction around them.
            return scalar.properties.isAlphabetic || scalar.properties.generalCategory == .otherLetter
        default:
            return false
        }
    }
}

/// Lays its content out in the direction of a text.
private struct MonarchTextDirectionModifier: ViewModifier {
    let text: String

    @Environment(\.layoutDirection) private var inherited

    func body(content: Content) -> some View {
        content.environment(\.layoutDirection, MonarchTextDirection.resolved(text, inherited: inherited))
    }
}

extension View {
    /// Lays the view out in the direction `text` reads in, as the web's `dir="auto"` does: a
    /// right-to-left answer starts at the right in a left-to-right interface, and the other way round.
    /// Text with no directional character keeps the direction of the interface. Leading and trailing
    /// inside the view follow the text.
    func monarchTextDirection(of text: String) -> some View {
        modifier(MonarchTextDirectionModifier(text: text))
    }
}
