package dev.monarchui.components.intelligence.aitoolapproval

import androidx.compose.runtime.Immutable

/**
 * Replacements for the built-in strings of a `MonarchAiToolApprovalQueue`. Every `null` keeps the built-in text.
 *
 * @property label the TalkBack name of the position switcher. Default "Approvals".
 * @property waiting the visible count, from the number of calls. Default "3 approvals waiting".
 * @property position the visible position, from the position counted from 1 and the count. Default "1 of 3".
 * @property previous the TalkBack name of the button that shows the approval before. Default "Previous approval".
 * @property next the TalkBack name of the button that shows the approval after. Default "Next approval".
 * @property announcement announced when another call comes into view, from the position, the count and the title.
 * Default "Approval 2 of 3: Send email".
 * @property approval the strings of each `MonarchAiToolApproval`.
 * @property show the name of a request waiting behind. Default "Show approval 2 of 3: Send email".
 */
@Immutable
public class MonarchAiToolApprovalQueueLabels(
    public val label: String? = null,
    public val waiting: ((count: Int) -> String)? = null,
    public val position: ((position: Int, count: Int) -> String)? = null,
    public val previous: String? = null,
    public val next: String? = null,
    public val announcement: ((position: Int, count: Int, title: String) -> String)? = null,
    public val approval: MonarchAiToolApprovalLabels = MonarchAiToolApprovalLabels(),
    public val show: ((position: Int, count: Int, title: String) -> String)? = null,
)
