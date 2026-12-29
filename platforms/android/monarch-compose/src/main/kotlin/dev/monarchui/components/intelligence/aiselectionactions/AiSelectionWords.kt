@file:OptIn(ExperimentalMonarchApi::class)

package dev.monarchui.components.intelligence.aiselectionactions

import androidx.compose.foundation.layout.padding
import androidx.compose.runtime.Composable
import androidx.compose.ui.Modifier
import dev.monarchui.ExperimentalMonarchApi
import dev.monarchui.R
import dev.monarchui.internal.monarchString

/** Side padding of a menu heading and of the working line. */
internal val MonarchAiSelectionMenuPadding: Modifier =
    Modifier.padding(horizontal = MonarchAiSelectionActionsTokens.Padding)

/** The built-in words used outside composition. */
internal class AiSelectionWords(
    val typed: String,
    val failed: String,
    val changed: String,
    val same: String,
    val accepted: String,
    val open: String,
    val ready: String,
    val undone: String,
) {
    companion object {
        @Composable
        fun of(labels: MonarchAiSelectionActionsLabels): AiSelectionWords = AiSelectionWords(
            typed = monarchString(labels.typed, R.string.monarch_aiselectionactions_typed),
            failed = monarchString(labels.failed, R.string.monarch_aiselectionactions_failed),
            changed = monarchString(labels.changed, R.string.monarch_aiselectionactions_changed),
            same = monarchString(labels.same, R.string.monarch_aiselectionactions_same),
            accepted = monarchString(labels.accepted, R.string.monarch_aiselectionactions_accepted),
            open = monarchString(labels.announceOpen, R.string.monarch_aiselectionactions_announce_open),
            ready = monarchString(labels.announceReady, R.string.monarch_aiselectionactions_announce_ready),
            undone = monarchString(labels.undone, R.string.monarch_aiselectionactions_undone),
        )
    }
}
