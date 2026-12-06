package dev.monarchui.components.feedback.snackbarhost

/** How a Monarch snackbar is painted. The web's toast `appearance`. */
public enum class MonarchSnackbarAppearance {
    /** The raised surface with a hairline and the tone on the status mark only. The default. */
    Standard,

    /**
     * A filled panel. Success, info and neutral messages fill with the product accent (its solid role, with the
     * on-solid text and icon), so every product shows its own colour; warning and danger fill with the ink of the
     * inverse surface and its text, with the alert mark, never red. Flat, with one large shadow. One message at a
     * time: a new one replaces the one on screen.
     */
    Solid,
}
