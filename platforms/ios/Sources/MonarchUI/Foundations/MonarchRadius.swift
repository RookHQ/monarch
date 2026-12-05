import CoreGraphics
import MonarchTokens

/// Corner radii in points.
///
/// Read it from the theme: `theme.radius.md`.
public struct MonarchRadius: Sendable, Hashable {
    /// Square corners.
    public let none: CGFloat = MonarchTokens.Radius.none
    /// 4 points.
    public let xs: CGFloat = MonarchTokens.Radius.xs
    /// 6 points.
    public let sm: CGFloat = MonarchTokens.Radius.sm
    /// 8 points.
    public let md: CGFloat = MonarchTokens.Radius.md
    /// 12 points.
    public let lg: CGFloat = MonarchTokens.Radius.lg
    /// 16 points.
    public let xl: CGFloat = MonarchTokens.Radius.xl
    /// 20 points.
    public let xl2: CGFloat = MonarchTokens.Radius.xl2
    /// A radius large enough to make any shape a capsule.
    public let full: CGFloat = MonarchTokens.Radius.full

    /// 24 points. Things you press or pick (buttons, chips, segmented controls, pill tabs, search): a pill.
    public let action: CGFloat = MonarchTokens.Shape.action
    /// 12 points. Things you type into or choose a value in: text fields, selects, pickers.
    public let field: CGFloat = MonarchTokens.Shape.field
    /// 16 points. Things that hold content: cards, tiles, popovers, menus, toasts.
    public let surface: CGFloat = MonarchTokens.Shape.surface
    /// 20 points. Dialogs and sheets.
    public let overlay: CGFloat = MonarchTokens.Shape.overlay
    /// 8 points. Rows inside lists and menus.
    public let row: CGFloat = MonarchTokens.Shape.row

    /// The radii from the generated tokens.
    public init() {}
}
