package dev.monarchui.components.feedback.snackbarhost

/** How TalkBack announces a snackbar. The web's toast `politeness`. */
public enum class MonarchSnackbarPoliteness {
    /** After what TalkBack is reading. The default for every tone. */
    Polite,

    /** At once, interrupting. Only for an error that blocks the user. */
    Assertive,
}
