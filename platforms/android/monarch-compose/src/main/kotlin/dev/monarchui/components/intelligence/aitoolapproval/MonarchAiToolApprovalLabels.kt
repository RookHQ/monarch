package dev.monarchui.components.intelligence.aitoolapproval

import androidx.compose.runtime.Immutable
import dev.monarchui.components.intelligence.aiconversation.MonarchAiToolApprovalOutcome
import dev.monarchui.components.intelligence.aiconversation.MonarchAiToolApprovalScope
import dev.monarchui.components.intelligence.aiconversation.MonarchAiToolCallRisk

/**
 * Replacements for the built-in strings of `MonarchAiToolApproval`. Every
 * `null` keeps the built-in text.
 *
 * @property eyebrow the small text above the title. Default "Approval needed". An empty string shows nothing.
 * @property risk the risk badge per risk. Default "Low risk", "Medium risk", "High risk", "Can't be undone".
 * @property consequence the consequence line per risk when the app gives none; `null` from it shows nothing. Default
 * "This can't be undone once it runs." for destructive calls only.
 * @property details the heading of the arguments. Default "Details".
 * @property noArguments shown when the call has no arguments. Default "No arguments.".
 * @property approve the approve button. Default "Approve".
 * @property deny the deny button. Default "Deny".
 * @property editArguments opens the JSON editor. Default "Edit arguments".
 * @property discardEdits closes the JSON editor and drops the edits. Default "Discard edits".
 * @property argumentsJson the label of the JSON editor. Default "Arguments (JSON)".
 * @property invalidJson shown when the edited arguments are not valid JSON. Default "Fix the JSON before approving.".
 * @property addReason opens the reason field. Default "Add a reason".
 * @property reason the label of the reason field. Default "Reason (optional)".
 * @property alwaysAllow the label of the always-allow checkbox. Default "Always allow this tool".
 * @property approved shown once the call is approved. Default "Approved".
 * @property denied shown once the call is denied. Default "Denied".
 * @property cancelled shown when the reply stopped before anyone decided. Default "Cancelled".
 * @property announce announced when the card appears; receives the title. Default "Approval needed: title".
 * @property emptyValue stands in for an argument that has no value. Default "—".
 * @property expired shown once the deadline passed before anyone decided. Default "Expired".
 * @property timedOut shown when the service stopped waiting for a decision. Default "Timed out".
 * @property failed shown when the decision could not be carried out. Default "Couldn't be completed".
 * @property outcomeDetail the line that explains each of those three outcomes; an empty string shows nothing and
 * `null` keeps the built-in line.
 * @property expiresIn the visible countdown from the formatted time left. Default "Expires in 0:42".
 * @property timeLeft formats the seconds left. Default `m:ss`, or `h:mm:ss` from an hour up.
 * @property expiresSoon announced at one minute, 30 and 10 seconds left, never every second. Default "Expires in 30
 * seconds".
 * @property scope the label of the scope choice. Default "Allow".
 * @property scopeName the scope choices. Default "Just this once", "For this session", "Always".
 * @property scopeDescription a line under each scope choice. Default none.
 * @property shortcutHint the hint of the approve shortcut, from its keys. Default "Ctrl+Enter to approve".
 * @property askAgain asks for a new request once nobody decided in time. Default "Ask again".
 */
@Immutable
public class MonarchAiToolApprovalLabels(
    public val eyebrow: String? = null,
    public val risk: ((MonarchAiToolCallRisk) -> String)? = null,
    public val consequence: ((MonarchAiToolCallRisk) -> String?)? = null,
    public val details: String? = null,
    public val noArguments: String? = null,
    public val approve: String? = null,
    public val deny: String? = null,
    public val editArguments: String? = null,
    public val discardEdits: String? = null,
    public val argumentsJson: String? = null,
    public val invalidJson: String? = null,
    public val addReason: String? = null,
    public val reason: String? = null,
    public val alwaysAllow: String? = null,
    public val approved: String? = null,
    public val denied: String? = null,
    public val cancelled: String? = null,
    public val announce: ((title: String) -> String)? = null,
    public val emptyValue: String? = null,
    public val expired: String? = null,
    public val timedOut: String? = null,
    public val failed: String? = null,
    public val outcomeDetail: ((MonarchAiToolApprovalOutcome) -> String?)? = null,
    public val expiresIn: ((time: String) -> String)? = null,
    public val timeLeft: ((seconds: Long) -> String)? = null,
    public val expiresSoon: ((seconds: Int) -> String)? = null,
    public val scope: String? = null,
    public val scopeName: ((MonarchAiToolApprovalScope) -> String?)? = null,
    public val scopeDescription: ((MonarchAiToolApprovalScope) -> String?)? = null,
    public val shortcutHint: ((keys: String) -> String)? = null,
    public val askAgain: String? = null,
)
