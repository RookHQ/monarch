package dev.monarchui.components.intelligence.aimessage

import dev.monarchui.components.intelligence.aiactivitytrace.MonarchAiActivityItem
import dev.monarchui.components.intelligence.aiconversation.MonarchAiArtifactPart
import dev.monarchui.components.intelligence.aiconversation.MonarchAiEditProposalPart
import dev.monarchui.components.intelligence.aiconversation.MonarchAiErrorPart
import dev.monarchui.components.intelligence.aiconversation.MonarchAiFilePart
import dev.monarchui.components.intelligence.aiconversation.MonarchAiJSON
import dev.monarchui.components.intelligence.aiconversation.MonarchAiPart
import dev.monarchui.components.intelligence.aiconversation.MonarchAiPlanPart
import dev.monarchui.components.intelligence.aiconversation.MonarchAiPlanStep
import dev.monarchui.components.intelligence.aiconversation.MonarchAiQuestionAnswer
import dev.monarchui.components.intelligence.aiconversation.MonarchAiSourcePart
import dev.monarchui.components.intelligence.aiconversation.MonarchAiToolApprovalScope
import dev.monarchui.components.intelligence.aiconversation.MonarchAiToolCallPart
import dev.monarchui.components.intelligence.aieditproposal.MonarchAiEditHunk
import dev.monarchui.components.intelligence.aierrormessage.MonarchAiErrorMessageOptions
import dev.monarchui.components.intelligence.aigenerativeui.MonarchAiUiAction
import dev.monarchui.components.intelligence.aigenerativeui.MonarchAiUiRegistry
import dev.monarchui.components.intelligence.aiplan.MonarchAiPlanControls
import dev.monarchui.components.intelligence.aitoolapproval.MonarchAiToolApprovalOptions
import dev.monarchui.components.intelligence.aitoolcall.MonarchAiToolFileEdit

/** What the parts of one MonarchAiMessage need from it: callbacks, registries and labels. */
internal class AiMessagePartContext(
    val announces: Boolean,
    val lastText: Int,
    val replyDone: Boolean,
    val sources: List<MonarchAiSourcePart>,
    val sourceNumbers: Map<String, Int>,
    val labels: MonarchAiMessageLabels,
    val onRetry: (() -> Unit)? = null,
    val onResume: (() -> Unit)? = null,
    val onForgetMemory: ((id: String) -> Unit)? = null,
    val onEditMemory: ((id: String, text: String) -> Unit)? = null,
    val onApproveTool: ((toolCallId: String, input: MonarchAiJSON?) -> Unit)? = null,
    val onDenyTool: ((toolCallId: String, reason: String?) -> Unit)? = null,
    val onAlwaysAllowTool: ((toolName: String) -> Unit)? = null,
    val onOpenArtifact: ((MonarchAiArtifactPart) -> Unit)? = null,
    val onOpenFile: ((MonarchAiFilePart) -> Unit)? = null,
    val onOpenSource: ((MonarchAiSourcePart) -> Unit)? = null,
    val onOpenLink: ((url: String) -> Unit)? = null,
    val uiRegistry: MonarchAiUiRegistry? = null,
    val onUiAction: ((MonarchAiUiAction) -> Unit)? = null,
    val editHunks: ((MonarchAiEditProposalPart) -> List<MonarchAiEditHunk>?)? = null,
    val partsVariant: MonarchAiMessagePartsVariant = MonarchAiMessagePartsVariant.Rich,
    val toolLabels: Map<String, String> = emptyMap(),
    val describeTool: ((MonarchAiToolCallPart) -> String?)? = null,
    val onApprovePlan: ((steps: List<MonarchAiPlanStep>, part: MonarchAiPlanPart) -> Unit)? = null,
    val onRejectPlan: ((part: MonarchAiPlanPart) -> Unit)? = null,
    val toolApproval: MonarchAiToolApprovalOptions = MonarchAiToolApprovalOptions(),
    val onApproveToolScope: ((toolCallId: String, scope: MonarchAiToolApprovalScope) -> Unit)? = null,
    val onExpireTool: ((toolCallId: String) -> Unit)? = null,
    val onAnswerQuestion: ((questionId: String, answers: List<MonarchAiQuestionAnswer>) -> Unit)? = null,
    val onSkipQuestion: ((questionId: String) -> Unit)? = null,
    val toolGroupThreshold: Int = MonarchAiMessageTokens.DEFAULT_TOOL_GROUP_THRESHOLD,
    val toolFileEdit: ((MonarchAiToolCallPart) -> MonarchAiToolFileEdit?)? = null,
    val errorMessage: ((MonarchAiErrorPart) -> MonarchAiErrorMessageOptions)? = null,
    val planControls: ((MonarchAiPlanPart) -> MonarchAiPlanControls?)? = null,
    val activityVariant: MonarchAiMessageActivityVariant = MonarchAiMessageActivityVariant.Parts,
    val classifyActivityTool: ((MonarchAiToolCallPart) -> MonarchAiActivityItem?)? = null,
) {
    /** Whether reasoning and tool calls are gathered into one activity trace. */
    val traced: Boolean get() = rich && activityVariant == MonarchAiMessageActivityVariant.Trace

    /** Whether a tool call that waits for approval shows its approval card. */
    val approvals: Boolean get() = onApproveTool != null || onDenyTool != null

    /** Whether tool calls and plans use the full components. */
    val rich: Boolean get() = partsVariant == MonarchAiMessagePartsVariant.Rich

    /** The index of the first source part: the source list is shown there, once. */
    var firstSource: Int = -1
        private set

    /** Records where the first source part is in [parts]. */
    fun place(parts: List<MonarchAiPart>): AiMessagePartContext = apply {
        firstSource = parts.indexOfFirst { it is MonarchAiSourcePart }
    }
}
