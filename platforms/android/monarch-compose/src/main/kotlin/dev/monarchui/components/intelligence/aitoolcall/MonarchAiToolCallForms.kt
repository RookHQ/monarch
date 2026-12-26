package dev.monarchui.components.intelligence.aitoolcall

import androidx.annotation.StringRes
import dev.monarchui.R
import dev.monarchui.components.intelligence.aiconversation.MonarchAiToolApprovalOutcome
import dev.monarchui.components.intelligence.aiconversation.MonarchAiToolCallPart
import dev.monarchui.components.intelligence.aiconversation.MonarchAiToolCallState

/** The pure logic of the chip, the file edit and the approval outcome of a tool call. */
internal object MonarchAiToolCallForms {
    /**
     * The turn of the toggle chevron while expanded. The chevron mirrors right to left, so there it turns the other
     * way and still ends pointing down.
     */
    fun expandedRotation(rtl: Boolean): Float =
        if (rtl) -MonarchAiToolCallTokens.EXPANDED_ROTATION else MonarchAiToolCallTokens.EXPANDED_ROTATION

    /**
     * How the approval of a call ended when nobody decided, once the call no longer waits: it then says so
     * instead of a bare "Cancelled".
     */
    fun approvalOutcome(part: MonarchAiToolCallPart): MonarchAiToolApprovalOutcome? =
        part.approvalOutcome.takeIf { part.state != MonarchAiToolCallState.PendingApproval }

    /** The built-in text of an approval that ended without a decision. */
    @StringRes
    fun approvalOutcomeText(outcome: MonarchAiToolApprovalOutcome): Int = when (outcome) {
        MonarchAiToolApprovalOutcome.Expired -> R.string.monarch_aitoolcall_approval_expired
        MonarchAiToolApprovalOutcome.TimedOut -> R.string.monarch_aitoolcall_approval_timed_out
        MonarchAiToolApprovalOutcome.Failed -> R.string.monarch_aitoolcall_approval_failed
    }

    /** A finished call shows its state as a mark only; anything else also says it in words. */
    fun quiet(part: MonarchAiToolCallPart): Boolean =
        part.state == MonarchAiToolCallState.Succeeded && part.approvalOutcome == null

    /** The last segment of a path: `docs/plan.md` is `plan.md`. */
    fun fileBaseName(path: String): String = path.trimEnd('/', '\\').substringAfterLast('/').substringAfterLast('\\')

    /** The built-in verb of a file action. */
    @StringRes
    fun fileActionText(action: MonarchAiToolFileAction): Int = when (action) {
        MonarchAiToolFileAction.Created -> R.string.monarch_aitoolcall_file_created
        MonarchAiToolFileAction.Edited -> R.string.monarch_aitoolcall_file_edited
        MonarchAiToolFileAction.Deleted -> R.string.monarch_aitoolcall_file_deleted
        MonarchAiToolFileAction.Renamed -> R.string.monarch_aitoolcall_file_renamed
    }
}
