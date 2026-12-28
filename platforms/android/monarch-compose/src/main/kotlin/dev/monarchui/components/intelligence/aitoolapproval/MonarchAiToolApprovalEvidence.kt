package dev.monarchui.components.intelligence.aitoolapproval

import androidx.compose.runtime.Immutable

/**
 * One thing the assistant points to when it explains why it asks.
 *
 * @property id a stable id.
 * @property text what it says, such as a line of the message.
 * @property source where it is from, such as "Support, Tuesday".
 */
@Immutable
public data class MonarchAiToolApprovalEvidence(
    public val id: String,
    public val text: String,
    public val source: String? = null,
)
