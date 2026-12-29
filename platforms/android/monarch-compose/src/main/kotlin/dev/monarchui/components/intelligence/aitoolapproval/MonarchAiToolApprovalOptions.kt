package dev.monarchui.components.intelligence.aitoolapproval

import androidx.compose.runtime.Immutable
import dev.monarchui.components.intelligence.aiconversation.MonarchAiToolApprovalScope
import dev.monarchui.components.intelligence.aiconversation.MonarchAiToolCallPart

/**
 * The options of a `MonarchAiToolApproval` for the places that show the card for you: a `MonarchAiMessage` and a
 * `MonarchAiToolApprovalQueue`. Each has the meaning and the default of the parameter of the same name.
 *
 * @property editable offers Edit arguments.
 * @property showArguments shows the arguments section; without it Edit arguments is not offered either.
 * @property allowReason offers Add a reason for a denial.
 * @property showRisk shows the risk badge.
 * @property toolLabels display names per tool name; other tools get a humanized name.
 * @property argumentLabels labels per argument key; other keys are humanized.
 * @property consequence what happens if the call is approved; `null` uses the risk's default line.
 * @property scopes the choices of how long the approval holds, in this order; empty offers none.
 * @property approveShortcut lets Ctrl+Enter on a hardware keyboard approve a call of low or medium risk.
 * @property description why the assistant asks, under the title.
 * @property evidence what the reason rests on.
 * @property onAskAgain shows Ask again once the request expired, timed out or failed.
 */
@Immutable
public class MonarchAiToolApprovalOptions(
    public val editable: Boolean = true,
    public val showArguments: Boolean = true,
    public val allowReason: Boolean = true,
    public val showRisk: Boolean = true,
    public val toolLabels: Map<String, String> = emptyMap(),
    public val argumentLabels: Map<String, String> = emptyMap(),
    public val consequence: String? = null,
    public val scopes: List<MonarchAiToolApprovalScope> = emptyList(),
    public val approveShortcut: Boolean = false,
    public val description: String? = null,
    public val evidence: List<MonarchAiToolApprovalEvidence> = emptyList(),
    public val onAskAgain: ((MonarchAiToolCallPart) -> Unit)? = null,
)
