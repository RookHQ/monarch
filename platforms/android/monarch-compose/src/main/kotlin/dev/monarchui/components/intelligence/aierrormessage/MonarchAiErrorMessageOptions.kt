package dev.monarchui.components.intelligence.aierrormessage

import androidx.compose.runtime.Immutable

/** Where a `MonarchAiErrorMessage` shows its details. */
public enum class MonarchAiErrorDetailsPlacement {
    /** Collapsed under "Technical details". */
    Disclosure,

    /**
     * As the description, in place of the kind's built-in text: for a service that already writes messages people
     * can read.
     */
    Description,
}

/**
 * The options of a `MonarchAiErrorMessage` for the places that show the card for you, such as a
 * `MonarchAiMessage`. Each has the meaning of the parameter of the same name.
 *
 * @property detailsPlacement where the service's own message goes.
 * @property title replaces the built-in title of the kind.
 * @property message replaces the built-in description of the kind; the details then stay in the disclosure.
 */
@Immutable
public class MonarchAiErrorMessageOptions(
    public val detailsPlacement: MonarchAiErrorDetailsPlacement = MonarchAiErrorDetailsPlacement.Disclosure,
    public val title: String? = null,
    public val message: String? = null,
)
