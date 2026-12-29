@file:OptIn(ExperimentalMonarchApi::class)

package dev.monarchui.components.intelligence.aicredentialsetup

import androidx.compose.ui.graphics.Color
import androidx.compose.ui.unit.Dp
import androidx.compose.ui.unit.dp
import dev.monarchui.ExperimentalMonarchApi
import dev.monarchui.theme.MonarchColors
import dev.monarchui.tokens.MonarchTokens

/** Component tokens and the pure logic of MonarchAiCredentialSetup. */
internal object MonarchAiCredentialSetupTokens {
    val SectionGap: Dp = MonarchTokens.Space.space3.dp
    val TextGap: Dp = MonarchTokens.Space.space1.dp
    val ActionGap: Dp = MonarchTokens.Space.space2.dp
    val RowPadding: Dp = MonarchTokens.Space.space2_5.dp

    /** What a field says under itself. */
    enum class Note { Moved, Valid, Invalid, Missing }

    /** The note a field's text earns by its format; `null` when it is empty or has no format. */
    fun check(field: MonarchAiCredentialField, text: String): Note? {
        val fits = text.trim().takeIf { it.isNotEmpty() }?.let { monarchAiCredentialMatches(field, it) }
        return fits?.let { if (it) Note.Valid else Note.Invalid }
    }

    /** The notes of a press on Connect: what is missing or wrong. */
    fun submitted(fields: List<MonarchAiCredentialField>, values: Map<String, String>): Map<String, Note> =
        fields.mapNotNull { field ->
            val text = values[field.id].orEmpty().trim()
            val note = when {
                text.isNotEmpty() -> check(field, text)
                field.optional -> null
                else -> Note.Missing
            }
            note?.let { field.id to it }
        }.toMap()

    fun bad(note: Note?): Boolean = note == Note.Invalid || note == Note.Missing

    fun noteColor(bad: Boolean, colors: MonarchColors): Color = if (bad) colors.dangerStrong else colors.successStrong

    /** What was put in by one change: the text between the common start and end. */
    fun inserted(old: String, new: String): String {
        var start = 0
        while (start < old.length && start < new.length && old[start] == new[start]) start++
        var end = 0
        while (end < old.length - start && end < new.length - start &&
            old[old.length - 1 - end] == new[new.length - 1 - end]
        ) {
            end++
        }
        return new.substring(start, new.length - end)
    }
}
