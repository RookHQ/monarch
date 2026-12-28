@file:OptIn(ExperimentalMonarchApi::class)

package dev.monarchui.components.intelligence.aicredentialsetup

import androidx.compose.runtime.Stable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateMapOf
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.setValue
import dev.monarchui.ExperimentalMonarchApi
import dev.monarchui.components.intelligence.aicredentialsetup.MonarchAiCredentialSetupTokens.Note

/**
 * What is typed into the fields. It lives only in memory: never in saved state, semantics of this state, a log or
 * an announcement.
 */
@Stable
internal class AiCredentialSetupForm {
    val values = mutableStateMapOf<String, String>()
    val notes = mutableStateMapOf<String, Note>()
    val revealed = mutableStateMapOf<String, Boolean>()

    /** Fields changed since the service refused the keys: its errors about them no longer apply. */
    val changed = mutableStateMapOf<String, Boolean>()

    /** Nothing pasted looked like a key. */
    var unrecognised by mutableStateOf(false)

    /** The fields the last paste filled, for the announcement. */
    var recognised by mutableStateOf<List<String>>(emptyList())

    fun clear() {
        values.clear()
        notes.clear()
        revealed.clear()
        changed.clear()
        unrecognised = false
        recognised = emptyList()
    }

    private fun set(id: String, value: String) {
        values[id] = value
        changed[id] = true
        notes.remove(id)
        unrecognised = false
    }

    /** Puts recognised keys in their fields; returns how many there were. */
    fun place(text: String, fields: List<MonarchAiCredentialField>, pastedInto: String?): Int {
        val filled = fields.map { it.id }.filter { !values[it].isNullOrEmpty() }.toSet()
        val found = monarchAiCredentialsIn(text, fields, pastedInto, filled)
        found.forEach { (id, key) ->
            set(id, key)
            notes[id] = if (id == pastedInto) Note.Valid else Note.Moved
        }
        if (found.isNotEmpty()) recognised = fields.filter { it.id in found }.map { it.label }
        return found.size
    }

    /** A change of one field's text: typing, or a paste that may belong elsewhere. */
    fun edit(field: MonarchAiCredentialField, new: String, fields: List<MonarchAiCredentialField>) {
        val inserted = MonarchAiCredentialSetupTokens.inserted(values[field.id].orEmpty(), new)
        val pasted = inserted.length > 1
        if (pasted && place(inserted, fields, field.id) > 0) return
        if (pasted && credentialPieces(inserted) > 1) {
            unrecognised = true
            return
        }
        set(field.id, new)
        if (pasted) MonarchAiCredentialSetupTokens.check(field, new)?.let { notes[field.id] = it }
    }
}
