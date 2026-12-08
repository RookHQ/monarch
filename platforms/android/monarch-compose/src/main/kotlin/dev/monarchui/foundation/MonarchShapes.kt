package dev.monarchui.foundation

import androidx.compose.foundation.shape.CornerBasedShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.runtime.Immutable
import androidx.compose.ui.unit.dp
import dev.monarchui.tokens.MonarchTokens

/**
 * The Monarch corner shapes. Property names are the token names in
 * `MonarchTokens.Radius`.
 *
 * Read it through `MonarchTheme.shapes`.
 */
@Immutable
public class MonarchShapes private constructor() {
    /** Square corners. */
    public val none: CornerBasedShape = RoundedCornerShape(MonarchTokens.Radius.none.dp)

    /** 4dp corners. */
    public val xs: CornerBasedShape = RoundedCornerShape(MonarchTokens.Radius.xs.dp)

    /** 6dp corners. */
    public val sm: CornerBasedShape = RoundedCornerShape(MonarchTokens.Radius.sm.dp)

    /** 8dp corners. */
    public val md: CornerBasedShape = RoundedCornerShape(MonarchTokens.Radius.md.dp)

    /** 12dp corners. */
    public val lg: CornerBasedShape = RoundedCornerShape(MonarchTokens.Radius.lg.dp)

    /** 16dp corners. */
    public val xl: CornerBasedShape = RoundedCornerShape(MonarchTokens.Radius.xl.dp)

    /** 20dp corners. */
    public val xl2: CornerBasedShape = RoundedCornerShape(MonarchTokens.Radius.xl2.dp)

    /** Fully rounded ends: badges and pills. */
    public val full: CornerBasedShape = RoundedCornerShape(percent = FULL_PERCENT)

    /**
     * Things you press or pick: buttons, icon buttons, chips, segmented controls, pill tabs, search bars.
     * `MonarchTokens.Shape.action`: a pill on every one-line control, a rounded rectangle when a label wraps.
     */
    public val action: CornerBasedShape = RoundedCornerShape(MonarchTokens.Shape.action.dp)

    /** Things you type into or choose a value in: text fields, selects, pickers. `MonarchTokens.Shape.field`. */
    public val field: CornerBasedShape = RoundedCornerShape(MonarchTokens.Shape.field.dp)

    /** Things that hold content: cards, tiles, popovers, menus, toasts. `MonarchTokens.Shape.surface`. */
    public val surface: CornerBasedShape = RoundedCornerShape(MonarchTokens.Shape.surface.dp)

    /** Dialogs and sheets. `MonarchTokens.Shape.overlay`. */
    public val overlay: CornerBasedShape = RoundedCornerShape(MonarchTokens.Shape.overlay.dp)

    /** Rows inside lists and menus. `MonarchTokens.Shape.row`. */
    public val row: CornerBasedShape = RoundedCornerShape(MonarchTokens.Shape.row.dp)

    /** Holds the shape scale. */
    public companion object {
        private const val FULL_PERCENT = 50

        /** The Monarch corner shapes. */
        public val Default: MonarchShapes = MonarchShapes()
    }
}
