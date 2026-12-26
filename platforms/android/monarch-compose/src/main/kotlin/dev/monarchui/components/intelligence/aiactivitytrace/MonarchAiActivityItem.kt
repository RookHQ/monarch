package dev.monarchui.components.intelligence.aiactivitytrace

import dev.monarchui.components.intelligence.aiconversation.MonarchAiPart
import dev.monarchui.components.intelligence.aiconversation.MonarchAiToolCallPart
import dev.monarchui.components.intelligence.aitoolcall.MonarchAiToolFileAction

/**
 * One line of a `MonarchAiActivityTrace`: something the assistant did for an answer. The subtype says what kind
 * of work it was and which fields it has.
 *
 * @property id a stable id of the line.
 * @property state where the line stands.
 * @property durationMs how long it took, once known.
 */
public sealed interface MonarchAiActivityItem {
    public val id: String
    public val state: MonarchAiActivityState
    public val durationMs: Long?

    /**
     * The model thought.
     *
     * @property text what it thought.
     * @property redacted the text is withheld: the line shows that reasoning happened, not what it said.
     */
    public data class Reasoning(
        override val id: String,
        public val text: String,
        override val state: MonarchAiActivityState = MonarchAiActivityState.Done,
        override val durationMs: Long? = null,
        public val redacted: Boolean = false,
    ) : MonarchAiActivityItem

    /**
     * A step in plain words, such as "Read the attached contract".
     *
     * @property label the step.
     * @property detail one more line: a result, a count, why it failed.
     */
    public data class Step(
        override val id: String,
        public val label: String,
        override val state: MonarchAiActivityState = MonarchAiActivityState.Done,
        override val durationMs: Long? = null,
        public val detail: String? = null,
    ) : MonarchAiActivityItem

    /**
     * A search.
     *
     * @property query what was looked for.
     * @property sourceCount how many sources came back.
     */
    public data class Search(
        override val id: String,
        public val query: String,
        override val state: MonarchAiActivityState = MonarchAiActivityState.Done,
        override val durationMs: Long? = null,
        public val sourceCount: Int? = null,
    ) : MonarchAiActivityItem

    /**
     * A change to a file.
     *
     * @property path the file's path or name. The last segment is shown.
     * @property action what was done to the file.
     * @property additions lines added, shown as `+12`.
     * @property deletions lines removed, shown as `−3`.
     */
    public data class Edit(
        override val id: String,
        public val path: String,
        override val state: MonarchAiActivityState = MonarchAiActivityState.Done,
        override val durationMs: Long? = null,
        public val action: MonarchAiToolFileAction = MonarchAiToolFileAction.Edited,
        public val additions: Int? = null,
        public val deletions: Int? = null,
    ) : MonarchAiActivityItem

    /**
     * Any other tool call, shown by its name in plain words.
     *
     * @property name the tool's name as the model called it, such as `send_email`.
     * @property label replaces the plain-words name, such as "Sent the summary to 3 people".
     */
    public data class Tool(
        override val id: String,
        public val name: String,
        override val state: MonarchAiActivityState = MonarchAiActivityState.Done,
        override val durationMs: Long? = null,
        public val label: String? = null,
    ) : MonarchAiActivityItem

    /** Builds activity lines from the parts of a message. */
    public companion object {
        /**
         * The reasoning, tool calls and plan steps of a message as activity lines, in order. Text, sources and
         * everything else are left out; a tool call waiting for approval is left out too, because it needs its
         * own card.
         *
         * @param parts the parts of a message.
         * @param toolLabels display names per tool name.
         * @param classifyTool turns a tool call into a typed line: return a `Search` or an `Edit` (or any other
         * line) for the tools you know and `null` for the rest, which become `Tool` lines.
         */
        public fun fromParts(
            parts: List<MonarchAiPart>,
            toolLabels: Map<String, String> = emptyMap(),
            classifyTool: ((MonarchAiToolCallPart) -> MonarchAiActivityItem?)? = null,
        ): List<MonarchAiActivityItem> = MonarchAiActivityParts.fromParts(parts, toolLabels, classifyTool)
    }
}
