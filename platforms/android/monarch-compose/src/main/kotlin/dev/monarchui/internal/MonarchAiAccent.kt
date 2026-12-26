package dev.monarchui.internal

import androidx.compose.runtime.Composable
import androidx.compose.runtime.CompositionLocalProvider
import androidx.compose.runtime.remember
import dev.monarchui.theme.LocalMonarchColors
import dev.monarchui.theme.MonarchTheme

/**
 * Draws [content] with the accent roles reading the AI accent, as the web does inside an AI component: the check
 * of a selected agent, the radio of a tone, the checkbox of a knowledge scope are neutral ink, not the brand red.
 */
@Composable
internal fun MonarchAiAccent(content: @Composable () -> Unit) {
    val colors = MonarchTheme.colors
    val ai = remember(colors) { colors.withAiAsAccent() }
    CompositionLocalProvider(LocalMonarchColors provides ai, content = content)
}
