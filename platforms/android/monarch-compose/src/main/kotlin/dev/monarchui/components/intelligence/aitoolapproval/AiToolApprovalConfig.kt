package dev.monarchui.components.intelligence.aitoolapproval

import dev.monarchui.components.intelligence.aiconversation.MonarchAiJSON
import dev.monarchui.components.intelligence.aiconversation.MonarchAiToolApprovalScope
import dev.monarchui.components.intelligence.aiconversation.MonarchAiToolCallRisk

/** What the controls of MonarchAiToolApproval need from the app. */
internal class AiToolApprovalConfig(
    val risk: MonarchAiToolCallRisk,
    val editable: Boolean,
    val allowReason: Boolean,
    val onAlwaysAllow: ((String) -> Unit)?,
    val onApprove: (MonarchAiJSON?) -> Unit,
    val onDeny: (String?) -> Unit,
    /** The scope choices offered, already empty for a destructive call. */
    val scopes: List<MonarchAiToolApprovalScope> = emptyList(),
    val onApproveScope: ((MonarchAiToolApprovalScope) -> Unit)? = null,
    /** Whether Ctrl+Enter approves: already false for a high or destructive risk. */
    val shortcut: Boolean = false,
)
