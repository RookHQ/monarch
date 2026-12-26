package dev.monarchui.components.intelligence.aitoolapproval

import androidx.annotation.StringRes
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.unit.Dp
import androidx.compose.ui.unit.dp
import dev.monarchui.R
import dev.monarchui.components.actions.button.MonarchButtonVariant
import dev.monarchui.components.intelligence.aiconversation.MonarchAiJSON
import dev.monarchui.components.intelligence.aiconversation.MonarchAiToolApprovalOutcome
import dev.monarchui.components.intelligence.aiconversation.MonarchAiToolApprovalScope
import dev.monarchui.components.intelligence.aiconversation.MonarchAiToolCallRisk
import dev.monarchui.components.intelligence.aiconversation.MonarchAiToolCallState
import dev.monarchui.foundation.MonarchTone
import dev.monarchui.internal.MonarchTonePalette
import dev.monarchui.theme.MonarchColors
import dev.monarchui.tokens.MonarchTokens

/** What the person decided in this card. */
internal enum class AiToolApprovalDecision { Approved, Denied, Expired }

/** How a call that is no longer waiting ended. */
internal enum class AiToolApprovalOutcome { Approved, Denied, Cancelled, Expired, TimedOut, Failed }

/** The edited arguments when approving. */
internal sealed interface AiToolApprovalEdit {
    /** Not edited, or edited back to the original: approve without new input. */
    data object Unchanged : AiToolApprovalEdit

    /** Edited into valid JSON. */
    data class Edited(val input: MonarchAiJSON) : AiToolApprovalEdit

    /** Edited into text that is not JSON: approving is refused. */
    data object Invalid : AiToolApprovalEdit
}

/** Component tokens and the pure logic of MonarchAiToolApproval. */
internal object MonarchAiToolApprovalTokens {
    /** The gap between the blocks of the card. */
    val Gap: Dp = MonarchTokens.Space.space3.dp

    /** The gap inside a block. */
    val InnerGap: Dp = MonarchTokens.Space.space1.dp

    /** The gap between the buttons. */
    val ButtonGap: Dp = MonarchTokens.Space.space2.dp

    /** The tone of a risk. */
    fun tone(risk: MonarchAiToolCallRisk): MonarchTone = when (risk) {
        MonarchAiToolCallRisk.Low -> MonarchTone.Neutral
        MonarchAiToolCallRisk.Medium, MonarchAiToolCallRisk.High -> MonarchTone.Warning
        MonarchAiToolCallRisk.Destructive -> MonarchTone.Danger
    }

    /** The approve button: danger for a destructive call, primary otherwise. */
    fun approveVariant(risk: MonarchAiToolCallRisk): MonarchButtonVariant =
        if (risk == MonarchAiToolCallRisk.Destructive) MonarchButtonVariant.Danger else MonarchButtonVariant.Primary

    /** Always allow is never offered for a destructive call. */
    fun offersAlwaysAllow(hasCallback: Boolean, risk: MonarchAiToolCallRisk): Boolean =
        hasCallback && risk != MonarchAiToolCallRisk.Destructive

    /** The scope choices offered: none for a destructive call, which is always approved once. */
    fun offeredScopes(
        scopes: List<MonarchAiToolApprovalScope>,
        risk: MonarchAiToolCallRisk,
    ): List<MonarchAiToolApprovalScope> = if (risk == MonarchAiToolCallRisk.Destructive) emptyList() else scopes

    /** A shortcut never approves a call that can do real harm: only low and medium risk. */
    fun shortcut(enabled: Boolean, risk: MonarchAiToolCallRisk): Boolean =
        enabled && (risk == MonarchAiToolCallRisk.Low || risk == MonarchAiToolCallRisk.Medium)

    /** The built-in text of a risk. */
    @StringRes
    fun riskText(risk: MonarchAiToolCallRisk): Int = when (risk) {
        MonarchAiToolCallRisk.Low -> R.string.monarch_aitoolapproval_risk_low
        MonarchAiToolCallRisk.Medium -> R.string.monarch_aitoolapproval_risk_medium
        MonarchAiToolCallRisk.High -> R.string.monarch_aitoolapproval_risk_high
        MonarchAiToolCallRisk.Destructive -> R.string.monarch_aitoolapproval_risk_destructive
    }

    /** The built-in consequence of a risk, or `null` for none. */
    @StringRes
    fun consequenceText(risk: MonarchAiToolCallRisk): Int? =
        if (risk == MonarchAiToolCallRisk.Destructive) R.string.monarch_aitoolapproval_consequence_destructive else null

    /** The colour of the consequence line: the strong colour of the risk's tone. */
    fun consequenceColor(risk: MonarchAiToolCallRisk, colors: MonarchColors): Color =
        MonarchTonePalette.of(tone(risk), colors).strong

    /** The colour of the outcome line. */
    fun outcomeColor(outcome: AiToolApprovalOutcome, colors: MonarchColors): Color = when (outcome) {
        AiToolApprovalOutcome.Approved -> colors.successStrong
        AiToolApprovalOutcome.Denied -> colors.dangerStrong
        AiToolApprovalOutcome.Failed -> colors.dangerStrong
        AiToolApprovalOutcome.Cancelled, AiToolApprovalOutcome.Expired, AiToolApprovalOutcome.TimedOut ->
            colors.textMuted
    }

    /**
     * The outcome, or `null` while the call waits for this card's decision. An approval that [ended] without a
     * decision wins over everything, as on the web.
     */
    fun outcome(
        state: MonarchAiToolCallState,
        decision: AiToolApprovalDecision?,
        ended: MonarchAiToolApprovalOutcome? = null,
    ): AiToolApprovalOutcome? = when {
        ended == MonarchAiToolApprovalOutcome.Expired -> AiToolApprovalOutcome.Expired
        ended == MonarchAiToolApprovalOutcome.TimedOut -> AiToolApprovalOutcome.TimedOut
        ended == MonarchAiToolApprovalOutcome.Failed -> AiToolApprovalOutcome.Failed
        decision == AiToolApprovalDecision.Approved -> AiToolApprovalOutcome.Approved
        decision == AiToolApprovalDecision.Denied -> AiToolApprovalOutcome.Denied
        decision == AiToolApprovalDecision.Expired -> AiToolApprovalOutcome.Expired
        state == MonarchAiToolCallState.PendingApproval -> null
        state == MonarchAiToolCallState.Denied -> AiToolApprovalOutcome.Denied
        state == MonarchAiToolCallState.Cancelled -> AiToolApprovalOutcome.Cancelled
        else -> AiToolApprovalOutcome.Approved
    }
}
