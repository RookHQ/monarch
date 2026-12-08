package dev.monarchui.components.feedback.snackbarhost

import androidx.compose.material3.SnackbarDuration
import androidx.compose.material3.SnackbarHostState
import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.remember
import dev.monarchui.foundation.MonarchTone
import dev.monarchui.theme.MonarchTheme
import dev.monarchui.tokens.MonarchTokens
import dev.monarchui.internal.preview.MonarchPreviews
import dev.monarchui.internal.preview.PreviewFrame

@MonarchPreviews
@Composable
internal fun MonarchSnackbarHostPreview() {
    PreviewFrame {
        MonarchTone.entries.forEach { tone ->
            val state = remember { SnackbarHostState() }
            LaunchedEffect(state) {
                state.showMonarchSnackbar(message = "${tone.name}: ticket archived.", tone = tone, actionLabel = "Undo")
            }
            MonarchSnackbarHost(hostState = state)
        }
    }
}


/** Solid toast at the top, in Rook Links green: success fills with the accent, an error with ink. */
@MonarchPreviews
@Composable
internal fun MonarchSnackbarSolidTopPreview() {
    MonarchTheme(accent = MonarchTokens.Accents.links) {
        PreviewFrame {
            val success = remember { SnackbarHostState() }
            val error = remember { SnackbarHostState() }
            LaunchedEffect(success) {
                success.showMonarchSnackbar(
                    message = "Link copied",
                    tone = MonarchTone.Success,
                    actionLabel = "Undo",
                    duration = SnackbarDuration.Indefinite,
                )
            }
            LaunchedEffect(error) {
                error.showMonarchSnackbar(
                    message = "Couldn't save",
                    tone = MonarchTone.Danger,
                    withDismissAction = true,
                    duration = SnackbarDuration.Indefinite,
                )
            }
            MonarchSnackbarHost(
                hostState = success,
                appearance = MonarchSnackbarAppearance.Solid,
                placement = MonarchSnackbarPlacement.Top,
            )
            MonarchSnackbarHost(hostState = error, appearance = MonarchSnackbarAppearance.Solid)
        }
    }
}
