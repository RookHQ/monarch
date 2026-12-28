package dev.monarchui.components.intelligence.aicredentialsetup

import androidx.compose.runtime.Composable
import dev.monarchui.ExperimentalMonarchApi
import dev.monarchui.internal.preview.MonarchPreviews
import dev.monarchui.internal.preview.PreviewFrame

@OptIn(ExperimentalMonarchApi::class)
@MonarchPreviews
@Composable
internal fun MonarchAiCredentialSetupPreview() {
    PreviewFrame {
        MonarchAiCredentialSetup(
            service = "Harbour Desk",
            fields = listOf(MonarchAiCredentialField("bot", "Bot key", format = "Starts with demo-bot-")),
            onConnect = {},
        )
    }
}
