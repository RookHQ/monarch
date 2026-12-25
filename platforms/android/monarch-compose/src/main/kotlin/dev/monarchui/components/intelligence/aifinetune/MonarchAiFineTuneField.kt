package dev.monarchui.components.intelligence.aifinetune

import androidx.compose.runtime.Immutable
import dev.monarchui.ExperimentalMonarchApi

/** One property that can be adjusted. */
@ExperimentalMonarchApi
@Immutable
public sealed interface MonarchAiFineTuneField {
    /** The key of the value. */
    public val id: String

    /** The name of the property. */
    public val label: String

    /** A number, typed or stepped. */
    public data class Number(
        override val id: String,
        override val label: String,
        val minimum: Double? = null,
        val maximum: Double? = null,
        val step: Double = 1.0,
        val unit: String? = null,
    ) : MonarchAiFineTuneField

    /** One of a few values: segments up to four, a menu beyond. */
    public data class Choice(
        override val id: String,
        override val label: String,
        val options: List<MonarchAiFineTuneOption>,
    ) : MonarchAiFineTuneField

    /** A colour from the app's tokens. */
    public data class Color(
        override val id: String,
        override val label: String,
        val options: List<MonarchAiFineTuneOption>,
    ) : MonarchAiFineTuneField

    /** On or off. */
    public data class Toggle(override val id: String, override val label: String) : MonarchAiFineTuneField

    /** A line of text. */
    public data class Text(
        override val id: String,
        override val label: String,
        val placeholder: String? = null,
        val maxLength: Int? = null,
    ) : MonarchAiFineTuneField
}
