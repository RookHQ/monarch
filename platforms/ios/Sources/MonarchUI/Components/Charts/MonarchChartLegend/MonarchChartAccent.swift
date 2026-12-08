import Foundation
import MonarchTokens

extension MonarchColorTokens {
    /// The colour of a chart series in the product accent, the same rule as
    /// `--mn-color-data-accent` on the web: the accent fill when it meets the
    /// theme's non-text contrast target on every chart background
    /// (canvas, surface, raised and subtle), otherwise the accent strong role,
    /// the accessible version of the same brand. The brand colour itself is
    /// never changed.
    var dataAccent: MonarchRGBA {
        MonarchChartAccent.role(self) == .solid ? accentSolid : accentStrong
    }
}

/// The pure rule behind ``MonarchChartColor/accent``.
enum MonarchChartAccent {
    /// Which accent role a chart series in the accent uses.
    enum Role: Sendable, Hashable {
        /// The brand fill.
        case solid
        /// The accessible version of the brand.
        case strong
    }

    /// The non-text target in the standard themes (WCAG 1.4.11).
    static let standardTarget = 3.0
    /// The non-text target in the high-contrast themes.
    static let highContrastTarget = 4.5

    /// The non-text target of the theme these colours belong to. The
    /// high-contrast themes are the ones whose focus ring stays the default
    /// text colour instead of following the accent.
    static func target(_ colors: MonarchColorTokens) -> Double {
        let highContrast = colors.focusRing == colors.textDefault && colors.accentStrong != colors.textDefault
        return highContrast ? highContrastTarget : standardTarget
    }

    /// The role a chart series in the accent uses in these colours.
    static func role(_ colors: MonarchColorTokens, target: Double? = nil) -> Role {
        let needed = target ?? self.target(colors)
        let backgrounds = [colors.bgCanvas, colors.bgSurface, colors.bgRaised, colors.bgSubtle]
        let fits = backgrounds.allSatisfy { contrast(colors.accentSolid, $0) >= needed }
        return fits ? .solid : .strong
    }

    /// The WCAG contrast ratio of two opaque colours.
    static func contrast(_ a: MonarchRGBA, _ b: MonarchRGBA) -> Double {
        let la = luminance(a)
        let lb = luminance(b)
        return (max(la, lb) + 0.05) / (min(la, lb) + 0.05)
    }

    /// The WCAG relative luminance of an sRGB colour.
    static func luminance(_ c: MonarchRGBA) -> Double {
        func channel(_ v: Double) -> Double {
            v <= 0.040_45 ? v / 12.92 : pow((v + 0.055) / 1.055, 2.4)
        }
        return 0.2126 * channel(c.red) + 0.7152 * channel(c.green) + 0.0722 * channel(c.blue)
    }
}
