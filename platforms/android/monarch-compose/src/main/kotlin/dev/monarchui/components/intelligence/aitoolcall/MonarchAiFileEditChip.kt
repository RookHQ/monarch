package dev.monarchui.components.intelligence.aitoolcall

import androidx.compose.runtime.Composable
import androidx.compose.ui.Modifier
import dev.monarchui.components.intelligence.aiconversation.MonarchAiToolCallPart
import dev.monarchui.components.intelligence.aiconversation.MonarchAiToolCallState
import dev.monarchui.internal.MonarchDefaultIcons

/**
 * A one-line chip for a file the assistant changed: "Edited plan.md +12 −3". For an edit that is a tool call, use
 * `MonarchAiToolCall` with the chip variant and `fileEdit` instead, so its state follows the call.
 *
 * Built on the chip form of `MonarchAiToolCall`: the pencil, the verb and the last segment of the path, the lines
 * added and removed, and the state as a mark. TalkBack reads it as one element, with the lines as "12 lines
 * added" and "3 lines removed".
 *
 * @param path the file's path or name. The last segment is shown.
 * @param modifier the modifier of the chip.
 * @param action what was done to the file.
 * @param additions lines added, shown as `+12`.
 * @param deletions lines removed, shown as `−3`.
 * @param state how the edit is going.
 * @param icon the icon before the title: the pencil. Decorative; `null` draws none.
 * @param labels replacements for the built-in strings.
 */
@Composable
public fun MonarchAiFileEditChip(
    path: String,
    modifier: Modifier = Modifier,
    action: MonarchAiToolFileAction = MonarchAiToolFileAction.Edited,
    additions: Int? = null,
    deletions: Int? = null,
    state: MonarchAiToolCallState = MonarchAiToolCallState.Succeeded,
    icon: (@Composable () -> Unit)? = MonarchDefaultIcons.Pencil,
    labels: MonarchAiToolCallLabels = MonarchAiToolCallLabels(),
) {
    val edit = MonarchAiToolFileEdit(path, action, additions, deletions)
    MonarchAiToolCall(
        part = MonarchAiToolCallPart(id = path, name = "edit_file", state = state),
        modifier = modifier,
        announcesChanges = false,
        icon = icon,
        labels = labels,
        variant = MonarchAiToolCallVariant.Chip,
        fileEdit = { edit },
    )
}
