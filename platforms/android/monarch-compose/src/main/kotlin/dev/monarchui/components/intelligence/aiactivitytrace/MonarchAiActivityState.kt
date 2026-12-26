package dev.monarchui.components.intelligence.aiactivitytrace

/** Where one line of a `MonarchAiActivityTrace` stands. */
public enum class MonarchAiActivityState {
    /** Going on now. */
    Running,

    /** Finished. */
    Done,

    /** Ended with an error. */
    Failed,
}
