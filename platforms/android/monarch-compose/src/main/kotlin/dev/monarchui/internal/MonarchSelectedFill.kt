package dev.monarchui.internal

import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.runtime.Composable
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.Shape
import dev.monarchui.theme.MonarchTheme

/**
 * The mark of a selected or current row: a soft neutral fill in [shape], never a bar at its edge. In the high
 * contrast themes a strong outline joins the fill, which alone is a quiet step from the surface.
 */
@Composable
internal fun Modifier.monarchSelectedFill(selected: Boolean, shape: Shape): Modifier {
    if (!selected) return this
    val colors = MonarchTheme.colors
    val filled = background(colors.bgMuted, shape)
    return if (MonarchTheme.isHighContrast) {
        filled.border(MonarchShapeDefaults.BorderWidth, colors.borderStrong, shape)
    } else {
        filled
    }
}
