@file:OptIn(ExperimentalMonarchApi::class)

package dev.monarchui.components.intelligence.aifinetune

import androidx.compose.ui.unit.Dp
import androidx.compose.ui.unit.dp
import dev.monarchui.ExperimentalMonarchApi
import dev.monarchui.tokens.MonarchTokens
import java.text.NumberFormat
import java.util.Locale

/** Component tokens and the pure logic of MonarchAiFineTune. */
internal object MonarchAiFineTuneTokens {
    val SectionGap: Dp = MonarchTokens.Space.space3.dp
    val TextGap: Dp = MonarchTokens.Space.space1.dp
    val ActionGap: Dp = MonarchTokens.Space.space2.dp
    val Swatch: Dp = MonarchTokens.Space.space4.dp

    /** Up to this many choices are segments; more are a menu. */
    const val SEGMENTS: Int = 4
    private const val DECIMALS = 3

    /** The fields with a suggestion that is different and not yet decided. */
    fun inReview(
        fields: List<MonarchAiFineTuneField>,
        proposal: MonarchAiFineTuneProposal?,
        values: Map<String, MonarchAiFineTuneValue>,
        decided: Set<String>,
    ): List<MonarchAiFineTuneField> = fields.filter { field ->
        val next = proposal?.values?.get(field.id)
        next != null && next != values[field.id] && field.id !in decided
    }

    /** A number with its unit: "16 px", "100%". */
    fun number(value: Double, unit: String?, locale: Locale): String {
        val text = NumberFormat.getNumberInstance(locale).apply { maximumFractionDigits = DECIMALS }.format(value)
        return when (unit) {
            null -> text
            "%" -> "$text%"
            else -> "$text\u00a0$unit"
        }
    }

    /** [value] as a person reads it. */
    fun text(
        field: MonarchAiFineTuneField,
        value: MonarchAiFineTuneValue?,
        words: Words,
        locale: Locale,
    ): String = when (value) {
        is MonarchAiFineTuneValue.Number -> number(value.value, (field as? MonarchAiFineTuneField.Number)?.unit, locale)
        is MonarchAiFineTuneValue.Flag -> if (value.value) words.on else words.off
        is MonarchAiFineTuneValue.Text -> options(field).firstOrNull { it.value == value.value }?.label
            ?: value.value.ifEmpty { words.empty }
        null -> words.empty
    }

    fun options(field: MonarchAiFineTuneField): List<MonarchAiFineTuneOption> = when (field) {
        is MonarchAiFineTuneField.Choice -> field.options
        is MonarchAiFineTuneField.Color -> field.options
        else -> emptyList()
    }

    /** The built-in words [text] needs. */
    class Words(val on: String, val off: String, val empty: String)
}
