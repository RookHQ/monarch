package dev.monarchui.components.intelligence.aierrormessage

import androidx.compose.ui.unit.Dp
import androidx.compose.ui.unit.dp
import dev.monarchui.foundation.MonarchTone
import dev.monarchui.internal.MonarchSurfaceColors
import dev.monarchui.internal.MonarchTonePalette
import dev.monarchui.theme.MonarchColors
import dev.monarchui.tokens.MonarchTokens

/** The built-in actions of the card. */
internal enum class MonarchAiErrorAction { Retry, EditPrompt, SwitchModel, NewConversation, Summarize }

/** Component tokens and the pure logic of MonarchAiErrorMessage. */
internal object MonarchAiErrorMessageTokens {
    /**
     * Whether the details stand in for the description: asked to, there are details, and the app gave no message
     * of its own (which wins, and then the details stay in the disclosure).
     */
    fun detailsAsDescription(
        placement: MonarchAiErrorDetailsPlacement,
        message: String?,
        details: String?,
    ): Boolean = placement == MonarchAiErrorDetailsPlacement.Description && message == null && !details.isNullOrEmpty()

    val HorizontalPadding: Dp = MonarchTokens.Space.space4.dp
    val VerticalPadding: Dp = MonarchTokens.Space.space3.dp
    val ContentGap: Dp = MonarchTokens.Space.space3.dp
    val TitleGap: Dp = MonarchTokens.Space.space0_5.dp
    val ActionGap: Dp = MonarchTokens.Space.space2.dp
    val DetailsPadding: Dp = MonarchTokens.Space.space2.dp

    /** How often the countdown is updated, as on the web. */
    const val TICK_MILLIS: Long = 500L
    private const val MILLIS_PER_SECOND = 1000L

    /** Rate limits, long conversations and safety blocks are warnings; the rest are errors. */
    fun tone(kind: MonarchAiErrorKind): MonarchTone = when (kind) {
        MonarchAiErrorKind.RateLimit, MonarchAiErrorKind.ContextOverflow, MonarchAiErrorKind.SafetyBlock ->
            MonarchTone.Warning
        MonarchAiErrorKind.Network, MonarchAiErrorKind.ToolFailure, MonarchAiErrorKind.Unknown -> MonarchTone.Danger
    }

    /** The calm surface of the card, in every tone; only the icon takes the tone's strong colour. */
    fun colors(kind: MonarchAiErrorKind, colors: MonarchColors): MonarchSurfaceColors = MonarchSurfaceColors(
        container = colors.bgSubtle,
        content = MonarchTonePalette.of(tone(kind), colors).strong,
        border = colors.borderSubtle,
    )

    /** The box of the technical details: the surface colour with the default border. */
    fun detailsColors(colors: MonarchColors): MonarchSurfaceColors =
        MonarchSurfaceColors(container = colors.bgSurface, content = colors.textDefault, border = colors.borderDefault)

    /** The action order of each kind; the first available one is the secondary button, the rest are ghost buttons. */
    fun order(kind: MonarchAiErrorKind): List<MonarchAiErrorAction> = when (kind) {
        MonarchAiErrorKind.RateLimit -> listOf(
            MonarchAiErrorAction.Retry,
            MonarchAiErrorAction.SwitchModel,
            MonarchAiErrorAction.EditPrompt,
            MonarchAiErrorAction.NewConversation,
        )
        MonarchAiErrorKind.ContextOverflow -> listOf(
            MonarchAiErrorAction.NewConversation,
            MonarchAiErrorAction.Summarize,
            MonarchAiErrorAction.EditPrompt,
            MonarchAiErrorAction.SwitchModel,
            MonarchAiErrorAction.Retry,
        )
        MonarchAiErrorKind.SafetyBlock -> listOf(
            MonarchAiErrorAction.EditPrompt,
            MonarchAiErrorAction.Retry,
            MonarchAiErrorAction.NewConversation,
            MonarchAiErrorAction.SwitchModel,
        )
        MonarchAiErrorKind.Network, MonarchAiErrorKind.ToolFailure, MonarchAiErrorKind.Unknown -> listOf(
            MonarchAiErrorAction.Retry,
            MonarchAiErrorAction.EditPrompt,
            MonarchAiErrorAction.SwitchModel,
            MonarchAiErrorAction.NewConversation,
        )
    }

    /** The whole seconds left of a countdown, rounded up. */
    fun secondsLeft(millis: Long): Int =
        ((millis + MILLIS_PER_SECOND - 1) / MILLIS_PER_SECOND).toInt().coerceAtLeast(0)

    /** Whether a retry delay is a countdown: positive and finite. */
    fun countsDown(retryAfterMillis: Long?): Boolean = retryAfterMillis != null && retryAfterMillis > 0
}
