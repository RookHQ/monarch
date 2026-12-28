package dev.monarchui.components.intelligence.aifinetune

import androidx.compose.runtime.Immutable
import dev.monarchui.ExperimentalMonarchApi

/** The value of one property. */
@ExperimentalMonarchApi
@Immutable
public sealed interface MonarchAiFineTuneValue {
    /** A number. */
    public data class Number(val value: Double) : MonarchAiFineTuneValue

    /** A choice, a colour token or text. */
    public data class Text(val value: String) : MonarchAiFineTuneValue

    /** On or off. */
    public data class Flag(val value: Boolean) : MonarchAiFineTuneValue
}
