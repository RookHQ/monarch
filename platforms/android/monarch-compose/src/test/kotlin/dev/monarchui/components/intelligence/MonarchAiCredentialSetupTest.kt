package dev.monarchui.components.intelligence

import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.verticalScroll
import androidx.compose.ui.Modifier
import androidx.compose.ui.semantics.SemanticsActions
import androidx.compose.ui.semantics.SemanticsProperties
import androidx.compose.ui.test.hasSetTextAction
import androidx.compose.ui.test.junit4.v2.createComposeRule
import androidx.compose.ui.test.onNodeWithContentDescription
import androidx.compose.ui.test.onNodeWithText
import androidx.compose.ui.test.performSemanticsAction
import androidx.compose.ui.test.performTextInput
import dev.monarchui.ExperimentalMonarchApi
import dev.monarchui.components.intelligence.aicredentialsetup.MonarchAiCredentialField
import dev.monarchui.components.intelligence.aicredentialsetup.MonarchAiCredentialSetup
import dev.monarchui.components.intelligence.aicredentialsetup.MonarchAiCredentialSetupState
import dev.monarchui.components.intelligence.aicredentialsetup.MonarchAiCredentialSetupTokens
import dev.monarchui.components.intelligence.aicredentialsetup.monarchAiCredentialsIn
import dev.monarchui.testing.ComponentFixtures
import dev.monarchui.testing.fixture
import dev.monarchui.testing.setMonarchContent
import org.junit.Rule
import org.junit.runner.RunWith
import org.robolectric.RobolectricTestRunner
import kotlin.test.Test
import kotlin.test.assertEquals
import kotlin.test.assertFalse
import kotlin.test.assertTrue

@OptIn(ExperimentalMonarchApi::class)
private val Keys = listOf(
    MonarchAiCredentialField(
        id = "bot",
        label = "Bot key",
        pattern = Regex("demo-bot-[a-z-]+"),
        format = "Starts with demo-bot-",
        whereLabel = "Apps and bots",
        whereUrl = "https://example.com/apps",
    ),
    MonarchAiCredentialField("sign", "Signing key", Regex("demo-sign-[a-z-]+"), "Starts with demo-sign-"),
)

@OptIn(ExperimentalMonarchApi::class)
internal object MonarchAiCredentialSetupFixtures : ComponentFixtures {
    override val id = "ai-credential-setup"
    override val fixtures = listOf(
        fixture("empty", tall = true) {
            MonarchAiCredentialSetup("Harbour Desk", Keys, onConnect = {}, url = "https://example.com")
        },
        fixture("refused", tall = true) {
            MonarchAiCredentialSetup(
                service = "Harbour Desk",
                fields = Keys,
                onConnect = {},
                state = MonarchAiCredentialSetupState.Failed,
                fieldErrors = mapOf("sign" to "This key belongs to another app."),
            )
        },
        fixture("verifying", tall = true) {
            MonarchAiCredentialSetup(
                service = "Harbour Desk",
                fields = Keys,
                onConnect = {},
                state = MonarchAiCredentialSetupState.Verifying,
                onCancel = {},
            )
        },
        fixture("connected", tall = true) {
            MonarchAiCredentialSetup(
                service = "Harbour Desk",
                fields = Keys,
                onConnect = {},
                state = MonarchAiCredentialSetupState.Connected,
                account = "Northfield workspace",
                onDisconnect = {},
            )
        },
    )
}

@OptIn(ExperimentalMonarchApi::class)
@RunWith(RobolectricTestRunner::class)
class MonarchAiCredentialSetupTest {
    @get:Rule
    val rule = createComposeRule()

    /** The fields in their order: the bot key, then the signing key. */
    private fun field(index: Int) = rule.onAllNodes(hasSetTextAction())[index]

    private fun click(text: String) = rule.onNodeWithText(text).performSemanticsAction(SemanticsActions.OnClick)

    @Test
    fun keysPastedTogetherGoToTheirFieldsInAnyOrder() {
        val sent = mutableListOf<Map<String, String>>()
        rule.setMonarchContent {
            MonarchAiCredentialSetup(
                service = "Harbour Desk",
                fields = Keys,
                onConnect = { sent += it },
                modifier = Modifier.verticalScroll(rememberScrollState()),
            )
        }
        field(0).performTextInput("SIGNING=demo-sign-xy\nBOT=demo-bot-ab")
        rule.onNodeWithText("Recognised: Bot key, Signing key").assertExists()
        rule.onNodeWithText("This is the Signing key, so it was placed here.").assertExists()
        // A password field: what is drawn and read is masked.
        val config = field(0).fetchSemanticsNode().config
        assertTrue(SemanticsProperties.Password in config)
        assertFalse("demo" in config[SemanticsProperties.EditableText].text)
        click("Connect")
        assertEquals(listOf(mapOf("bot" to "demo-bot-ab", "sign" to "demo-sign-xy")), sent)
    }

    @Test
    fun missingAndWrongKeysAreSaidAndNothingIsSent() {
        var sent = 0
        rule.setMonarchContent {
            MonarchAiCredentialSetup(
                service = "Harbour Desk",
                fields = Keys,
                onConnect = { sent++ },
                modifier = Modifier.verticalScroll(rememberScrollState()),
            )
        }
        field(0).performTextInput("nope")
        click("Connect")
        rule.onNodeWithText("This doesn’t look like the Bot key. Starts with demo-bot-.").assertExists()
        rule.onNodeWithText("Paste the Signing key to continue.").assertExists()
        assertEquals(0, sent)
    }

    @Test
    fun disconnectAsksFirst() {
        var gone = 0
        rule.setMonarchContent {
            MonarchAiCredentialSetup(
                service = "Harbour Desk",
                fields = Keys,
                onConnect = {},
                state = MonarchAiCredentialSetupState.Connected,
                onDisconnect = { gone++ },
            )
        }
        click("Disconnect")
        assertEquals(0, gone)
        rule.onNodeWithText("Disconnect Harbour Desk?").assertExists()
        rule.onNodeWithContentDescription("Show Bot key").assertDoesNotExist()
    }

    @Test
    fun recognitionReadsLinesNamesAndJson() {
        assertEquals(
            mapOf("sign" to "demo-sign-q", "bot" to "demo-bot-z"),
            monarchAiCredentialsIn("{\"a\": \"demo-sign-q\", \"b\": \"demo-bot-z\"}", Keys),
        )
        assertEquals(emptyMap(), monarchAiCredentialsIn("hello there", Keys))
        assertEquals("bc", MonarchAiCredentialSetupTokens.inserted("ad", "abcd"))
    }
}
