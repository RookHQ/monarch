package dev.monarchui.components.intelligence.aitoolcall

import androidx.compose.runtime.Immutable

/** How a `MonarchAiToolCall` is drawn. */
public enum class MonarchAiToolCallVariant {
    /** The card that opens to show the input and the output. */
    Card,

    /** One line for dense places: icon, summary, state and duration, with no details to open. */
    Chip,
}

/** What a tool call did to a file. */
public enum class MonarchAiToolFileAction {
    /** The file was created. */
    Created,

    /** The file was changed. */
    Edited,

    /** The file was deleted. */
    Deleted,

    /** The file was renamed. */
    Renamed,
}

/**
 * A file a tool call changed, for the file-edit form of a tool call: "Edited plan.md +12 −3".
 *
 * @property path the file's path or name. The last segment is shown.
 * @property action what was done to the file.
 * @property additions lines added, shown as `+12` and read as "12 lines added".
 * @property deletions lines removed, shown as `−3` and read as "3 lines removed".
 */
@Immutable
public class MonarchAiToolFileEdit(
    public val path: String,
    public val action: MonarchAiToolFileAction = MonarchAiToolFileAction.Edited,
    public val additions: Int? = null,
    public val deletions: Int? = null,
)
