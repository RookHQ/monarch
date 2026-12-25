@file:OptIn(ExperimentalMonarchApi::class)

package dev.monarchui.components.intelligence.aicredentialsetup

import dev.monarchui.ExperimentalMonarchApi

private val Space = Regex("\\s+")
private val Separators = Regex("[\\s,;{}]+")
private val Punctuation = Regex("[^\\p{L}\\p{N}]")
private const val QUOTES = "\"'`"

/** Whether [text] as a whole looks like this key; `null` when it has no pattern to check. */
@ExperimentalMonarchApi
public fun monarchAiCredentialMatches(field: MonarchAiCredentialField, text: String): Boolean? =
    field.pattern?.matchEntire(text)?.let { true } ?: field.pattern?.let { false }

private fun plain(text: String): String = text.lowercase().replace(Punctuation, "")

private fun unquote(text: String): String = text.trim { it in QUOTES }

/**
 * Finds keys in pasted text by what they look like: one key, several on lines of
 * their own, `NAME=value` lines or JSON, in any order. Returns the text for each
 * field it recognised. When a key fits more than one field, a name beside it
 * decides, then [pastedInto], then the first field not in [filled].
 */
@ExperimentalMonarchApi
public fun monarchAiCredentialsIn(
    text: String,
    fields: List<MonarchAiCredentialField>,
    pastedInto: String? = null,
    filled: Set<String> = emptySet(),
): Map<String, String> {
    val found = LinkedHashMap<String, String>()
    fun place(value: String, name: String): Boolean {
        val fits = fields.filter { it.id !in found && monarchAiCredentialMatches(it, value) == true }
        val field = choose(fits, name, pastedInto, filled)
        if (field != null) found[field.id] = value
        return field != null
    }

    val whole = text.trim()
    if (whole.isEmpty() || place(whole, "")) return found
    var before = ""
    whole.split(Separators).forEach { piece ->
        val value = unquote(piece)
        if (value.isEmpty()) return@forEach
        if (place(value, before)) {
            before = ""
            return@forEach
        }
        val at = value.indexOfFirst { it == ':' || it == '=' }
        if (at > 0 && place(unquote(value.substring(at + 1)), value.substring(0, at))) {
            before = ""
        } else {
            // Words that are no key may be the name of the next one: "Signing secret: …".
            before += value
        }
    }
    return found
}

/** Of the fields a key fits: the one named beside it, then the one pasted into, then the first one free. */
private fun choose(
    fits: List<MonarchAiCredentialField>,
    name: String,
    pastedInto: String?,
    filled: Set<String>,
): MonarchAiCredentialField? {
    val named = plain(name)
    return fits.firstOrNull { field -> named.isNotEmpty() && isNamed(field, named) }
        ?: fits.firstOrNull { it.id == pastedInto }
        ?: fits.firstOrNull { it.id !in filled }
        ?: fits.firstOrNull()
}

private fun isNamed(field: MonarchAiCredentialField, named: String): Boolean =
    listOf(field.id, field.label).map { plain(it) }.any { it.isNotEmpty() && it in named }

/** How many pieces [text] holds: more than one cannot be a single key typed by hand. */
internal fun credentialPieces(text: String): Int = text.trim().split(Space).size
