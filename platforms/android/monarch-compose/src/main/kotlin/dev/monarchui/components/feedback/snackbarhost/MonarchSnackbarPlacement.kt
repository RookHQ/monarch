package dev.monarchui.components.feedback.snackbarhost

/** Which edge of the window a `MonarchSnackbarHost` shows its snackbars at. The web's toast `placement`. */
public enum class MonarchSnackbarPlacement {
    /** At the bottom, as the `snackbarHost` slot of a `Scaffold` places it. The default. */
    Bottom,

    /**
     * At the top, below the status bar and any display cutout, plus the host's `topInset` (the height of the app
     * bar). Put the host over the content, aligned to the top, not in the `snackbarHost` slot of a `Scaffold`. One
     * message at a time: a new one replaces the one on screen.
     */
    Top,
}
