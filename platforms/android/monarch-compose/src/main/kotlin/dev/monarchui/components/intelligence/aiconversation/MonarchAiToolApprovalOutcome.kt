package dev.monarchui.components.intelligence.aiconversation

/**
 * How an approval ended when nobody decided. None of them can be approved any more. In the web's JSON the names
 * are kebab-case, such as `timed-out`.
 */
public enum class MonarchAiToolApprovalOutcome {
    /** The deadline passed on screen. */
    Expired,

    /** The service stopped waiting for a decision. */
    TimedOut,

    /** The decision could not be carried out. */
    Failed,
}
