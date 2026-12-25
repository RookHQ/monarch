package dev.monarchui.components.intelligence.aiconversation

/** How long an approval holds. */
public enum class MonarchAiToolApprovalScope {
    /** This call only. */
    Once,

    /** The rest of the session: later calls of the same tool in this conversation are not asked again. */
    Session,

    /** From now on; the app remembers it. */
    Always,
}
