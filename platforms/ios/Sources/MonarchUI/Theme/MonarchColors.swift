import MonarchTokens
import SwiftUI

/// A key path that names one semantic colour role, for example `\.bgCanvas`.
public typealias MonarchColorRole = KeyPath<MonarchColorTokens, MonarchRGBA>

/// The semantic colours of the current theme as SwiftUI colours.
///
/// Every role of the generated `MonarchColorTokens` is available by name, so a
/// role added to the tokens needs no change here:
///
/// ```swift
/// @Environment(\.monarchTheme) private var theme
/// Text("Hello").foregroundStyle(theme.colors.textDefault)
/// ```
@dynamicMemberLookup
public struct MonarchColors: Sendable, Hashable {
    /// The token colours are held once, in a box. The table is several kilobytes, and a view that stores or
    /// captures a theme would otherwise carry a copy of it: view bodies would grow to tens of kilobytes and a
    /// screen of a few nested components could overflow the main thread's 1 MB stack on a device.
    private let box: Box

    private final class Box: Sendable {
        let tokens: MonarchColorTokens
        init(_ tokens: MonarchColorTokens) { self.tokens = tokens }
    }

    /// The token colours this value reads from.
    public var tokens: MonarchColorTokens { box.tokens }

    /// Wraps the colour roles of one theme.
    public init(_ tokens: MonarchColorTokens) {
        self.box = Box(tokens)
    }

    /// Two colour sets are equal when they hold the same tokens.
    public static func == (lhs: MonarchColors, rhs: MonarchColors) -> Bool {
        lhs.box === rhs.box || lhs.box.tokens == rhs.box.tokens
    }

    /// Hashes the tokens.
    public func hash(into hasher: inout Hasher) { hasher.combine(box.tokens) }

    /// The colour for a role, by member name.
    public subscript(dynamicMember role: MonarchColorRole) -> Color {
        Color(monarch: box.tokens[keyPath: role])
    }

    /// The colour for a role held in a variable.
    public subscript(role role: MonarchColorRole) -> Color {
        Color(monarch: box.tokens[keyPath: role])
    }
}
