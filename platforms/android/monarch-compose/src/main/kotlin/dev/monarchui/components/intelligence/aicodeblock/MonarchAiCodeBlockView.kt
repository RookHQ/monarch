package dev.monarchui.components.intelligence.aicodeblock

/** The two sides of a code block that has the code from before the edit. */
public enum class MonarchAiCodeBlockView {
    /** The code as it is now. */
    Code,

    /** What changed, line by line. */
    Changes,
}
