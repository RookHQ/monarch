package dev.monarchui.components.intelligence.aiconversation

/** Whether an approved plan is running, paused or stopped by the person. */
public enum class MonarchAiPlanRunState {
    /** The assistant works through the steps. */
    Running,

    /** The person paused the plan; it can be resumed. */
    Paused,

    /** The person stopped the plan; it does not go on. */
    Stopped,
}
