import MonarchTokens
import SwiftUI

/// The shapes components share, so corners match across the library.
enum MonarchShapes {
    /// Things you press or pick (buttons, chips, segmented controls, pill tabs): a capsule.
    static var action: RoundedRectangle {
        RoundedRectangle(cornerRadius: MonarchTokens.Shape.action, style: .continuous)
    }

    /// Things you type into or choose a value in (text fields, selects, pickers): a 12-point corner.
    static var field: RoundedRectangle {
        RoundedRectangle(cornerRadius: MonarchTokens.Shape.field, style: .continuous)
    }

    /// Rows inside lists and menus, and small inner controls: an 8-point corner.
    static var control: RoundedRectangle {
        RoundedRectangle(cornerRadius: MonarchTokens.Shape.row, style: .continuous)
    }

    /// Cards, banners and other containers: a 16-point continuous corner.
    static var container: RoundedRectangle {
        RoundedRectangle(cornerRadius: MonarchTokens.Shape.surface, style: .continuous)
    }

    /// Dialogs and sheets: a 20-point continuous corner.
    static var overlay: RoundedRectangle {
        RoundedRectangle(cornerRadius: MonarchTokens.Shape.overlay, style: .continuous)
    }

    /// Checkboxes, tags and other small marks: a 4-point continuous corner.
    static var mark: RoundedRectangle {
        RoundedRectangle(cornerRadius: MonarchTokens.Radius.xs, style: .continuous)
    }

    /// The width of a border or hairline.
    static let borderWidth: CGFloat = MonarchTokens.Space.px
}
