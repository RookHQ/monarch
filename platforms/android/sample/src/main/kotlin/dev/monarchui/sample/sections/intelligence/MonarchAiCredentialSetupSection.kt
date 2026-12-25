package dev.monarchui.sample.sections.intelligence

import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import dev.monarchui.ExperimentalMonarchApi
import dev.monarchui.components.intelligence.aicredentialsetup.MonarchAiCredentialField
import dev.monarchui.components.intelligence.aicredentialsetup.MonarchAiCredentialSetup
import dev.monarchui.components.intelligence.aicredentialsetup.MonarchAiCredentialSetupState
import dev.monarchui.sample.CataloguePage

/** The catalogue page of AiCredentialSetup. */
object MonarchAiCredentialSetupSection : CataloguePage {
    override val title = "AiCredentialSetup"

    @OptIn(ExperimentalMonarchApi::class)
    @Composable
    override fun Content() {
        var state by remember { mutableStateOf(MonarchAiCredentialSetupState.Idle) }
        MonarchAiCredentialSetup(
            service = "Harbour Desk",
            fields = listOf(
                MonarchAiCredentialField("bot", "Bot key", Regex("demo-bot-.+"), "Starts with demo-bot-"),
                MonarchAiCredentialField("sign", "Signing key", Regex("demo-sign-.+"), "Starts with demo-sign-"),
            ),
            state = state,
            onConnect = { state = MonarchAiCredentialSetupState.Connected },
            onDisconnect = { state = MonarchAiCredentialSetupState.Idle },
        )
    }
}
