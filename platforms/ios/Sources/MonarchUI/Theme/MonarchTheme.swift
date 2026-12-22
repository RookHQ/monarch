import MonarchTokens
import SwiftUI

/// Everything a component needs to draw itself: colours, typography, spacing,
/// radii, elevation and motion for one resolved theme.
///
/// Components read it from the environment and never read `MonarchTokens`
/// directly:
///
/// ```swift
/// @Environment(\.monarchTheme) private var theme
/// ```
///
/// Install it with `monarchTheme(scheme:contrast:accent:typography:)`.
public struct MonarchTheme: Sendable, Hashable {
    // The parts are held once, in a box, so a theme is one pointer wide. Views store and capture themes; at full
    // size (about 7 KB) each one made every view body and modifier around it that much larger, and a screen of
    // a few nested components overflowed the main thread's 1 MB stack on a device (the simulator has 8 MB).
    private let box: Box

    private final class Box: Sendable {
        let tokens: MonarchThemeTokens
        let colors: MonarchColors
        let typography: MonarchTypography
        let spacing: MonarchSpacing
        let radius: MonarchRadius
        let elevation: MonarchElevation
        let motion: MonarchMotion

        init(tokens: MonarchThemeTokens, typography: MonarchTypography) {
            self.tokens = tokens
            self.colors = MonarchColors(tokens.colors)
            self.typography = typography
            self.spacing = MonarchSpacing()
            self.radius = MonarchRadius()
            self.elevation = MonarchElevation(tokens.shadows)
            self.motion = MonarchMotion()
        }
    }

    /// The generated tokens this theme was built from.
    public var tokens: MonarchThemeTokens { box.tokens }
    /// Semantic colours.
    public var colors: MonarchColors { box.colors }
    /// Font families used by ``MonarchTextStyle``.
    public var typography: MonarchTypography { box.typography }
    /// The spacing scale.
    public var spacing: MonarchSpacing { box.spacing }
    /// Corner radii.
    public var radius: MonarchRadius { box.radius }
    /// Shadow layers for each elevation level.
    public var elevation: MonarchElevation { box.elevation }
    /// Durations and curves.
    public var motion: MonarchMotion { box.motion }

    /// Builds a theme from generated tokens.
    public init(tokens: MonarchThemeTokens, typography: MonarchTypography = .system) {
        self.box = Box(tokens: tokens, typography: typography)
    }

    /// Two themes are equal when they hold the same tokens and typography.
    public static func == (lhs: MonarchTheme, rhs: MonarchTheme) -> Bool {
        lhs.box === rhs.box || (lhs.box.tokens == rhs.box.tokens && lhs.box.typography == rhs.box.typography)
    }

    /// Hashes the tokens and the typography.
    public func hash(into hasher: inout Hasher) {
        hasher.combine(box.tokens)
        hasher.combine(box.typography)
    }

    /// The theme id: `light`, `dark`, `hc-light` or `hc-dark`.
    public var id: String { tokens.id }
    /// Whether the theme has a dark canvas.
    public var isDark: Bool { tokens.isDark }
    /// Whether the theme is one of the two high-contrast themes.
    public var isHighContrast: Bool { tokens.isHighContrast }
    /// The width of the focus ring in points.
    public var focusRingWidth: CGFloat { tokens.focusRingWidth }

    /// The light theme with the default accent.
    public static let light = MonarchTheme(tokens: MonarchTokens.light)
    /// The dark theme with the default accent.
    public static let dark = MonarchTheme(tokens: MonarchTokens.dark)
    /// The high-contrast light theme with the default accent.
    public static let highContrastLight = MonarchTheme(tokens: MonarchTokens.hcLight)
    /// The high-contrast dark theme with the default accent.
    public static let highContrastDark = MonarchTheme(tokens: MonarchTokens.hcDark)
}
