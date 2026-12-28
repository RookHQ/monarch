package dev.monarchui.components.intelligence.aicredentialsetup

import androidx.compose.runtime.Immutable
import dev.monarchui.ExperimentalMonarchApi

/**
 * One key a service needs.
 *
 * @param id the key of the value in `onConnect`.
 * @param label the name of the key, such as "Signing secret".
 * @param pattern what a complete key looks like, tested against the whole text.
 * @param format the format in words, such as "Starts with demo-bot-".
 * @param whereLabel the name of the page where the key is found.
 * @param whereUrl that page; only http, https and mailto addresses are linked.
 * @param optional the service works without it.
 */
@ExperimentalMonarchApi
@Immutable
public data class MonarchAiCredentialField(
    val id: String,
    val label: String,
    val pattern: Regex? = null,
    val format: String? = null,
    val whereLabel: String? = null,
    val whereUrl: String? = null,
    val optional: Boolean = false,
)
