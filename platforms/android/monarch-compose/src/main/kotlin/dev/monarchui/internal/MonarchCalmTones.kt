package dev.monarchui.internal

import androidx.compose.runtime.Composable
import androidx.compose.runtime.CompositionLocalProvider
import androidx.compose.runtime.remember
import dev.monarchui.theme.LocalMonarchColors
import dev.monarchui.theme.MonarchCalmFill
import dev.monarchui.theme.MonarchTheme

/**
 * Draws a status badge of an AI component calmly: the muted fill of every tone, with the tone kept by the icon and
 * the words.
 */
@Composable
internal fun MonarchCalmPill(content: @Composable () -> Unit) {
    CalmTones(MonarchCalmFill.Pill, content)
}

/** Draws a notice of an AI component calmly: the subtle fill and the default border, with the tone on its icon. */
@Composable
internal fun MonarchCalmNotice(content: @Composable () -> Unit) {
    CalmTones(MonarchCalmFill.Notice, content)
}

@Composable
private fun CalmTones(fill: MonarchCalmFill, content: @Composable () -> Unit) {
    val colors = MonarchTheme.colors
    val calm = remember(colors, fill) { colors.withCalmTones(fill) }
    CompositionLocalProvider(LocalMonarchColors provides calm, content = content)
}
