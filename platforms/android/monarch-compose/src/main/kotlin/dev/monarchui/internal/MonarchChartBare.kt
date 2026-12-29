package dev.monarchui.internal

import androidx.compose.runtime.compositionLocalOf

/** True inside a component that is itself a card: a chart there draws no card of its own. */
internal val LocalMonarchChartBare = compositionLocalOf { false }
