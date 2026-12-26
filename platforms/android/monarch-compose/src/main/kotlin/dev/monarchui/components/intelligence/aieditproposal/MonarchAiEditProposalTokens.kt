package dev.monarchui.components.intelligence.aieditproposal

import androidx.compose.ui.graphics.Color
import androidx.compose.ui.text.style.TextDecoration
import androidx.compose.ui.unit.Dp
import androidx.compose.ui.unit.dp
import dev.monarchui.components.files.diffviewer.MonarchDiffViewerLineKind
import dev.monarchui.theme.MonarchColors
import dev.monarchui.tokens.MonarchTokens

/** The colours of one kind of text in a change. */
internal data class MonarchAiEditProposalSpanColors(
    val text: Color,
    val background: Color,
    val decoration: TextDecoration?,
)

/** Component tokens and the pure logic of MonarchAiEditProposal. */
internal object MonarchAiEditProposalTokens {
    val Padding: Dp = MonarchTokens.Space.space4.dp
    val Gap: Dp = MonarchTokens.Space.space3.dp
    val HeaderGap: Dp = MonarchTokens.Space.space1.dp
    val HunkGap: Dp = MonarchTokens.Space.space2.dp
    val ActionGap: Dp = MonarchTokens.Space.space2.dp
    val HairlineWidth: Dp = MonarchTokens.Space.px.dp

    /** The border of the card. */
    fun cardBorder(colors: MonarchColors): Color = colors.borderDefault

    /** The fill of the card. */
    fun cardContainer(colors: MonarchColors): Color = colors.bgSurface

    /** The title and the text of a change. */
    fun text(colors: MonarchColors): Color = colors.textDefault

    /** The count line, the label of a change and "(No change)". */
    fun muted(colors: MonarchColors): Color = colors.textMuted

    /** The colour of a change's decision: strong success when accepted, muted when rejected. */
    fun statusColor(status: MonarchAiEditHunkStatus, colors: MonarchColors): Color =
        if (status == MonarchAiEditHunkStatus.Accepted) colors.successStrong else colors.textMuted

    /**
     * The colours of removed or added text in a change with [status]. Undecided: the AI diff tints, with
     * removed text struck through. Accepted: removed text is subtle and struck, added text plain. Rejected: added
     * text is subtle and struck, removed text plain, so the text that lost always reads as struck.
     */
    fun spanColors(
        kind: MonarchDiffViewerLineKind,
        status: MonarchAiEditHunkStatus,
        colors: MonarchColors,
    ): MonarchAiEditProposalSpanColors {
        val removed = kind == MonarchDiffViewerLineKind.Removed
        val loser = (removed && status == MonarchAiEditHunkStatus.Accepted) ||
            (!removed && status == MonarchAiEditHunkStatus.Rejected)
        val winner = status != MonarchAiEditHunkStatus.Proposed && !loser
        return when {
            loser -> MonarchAiEditProposalSpanColors(
                colors.textSubtle,
                Color.Transparent,
                TextDecoration.LineThrough,
            )
            winner -> MonarchAiEditProposalSpanColors(colors.textDefault, Color.Transparent, null)
            removed -> MonarchAiEditProposalSpanColors(
                colors.aiDiffRemoveStrong,
                colors.aiDiffRemove,
                TextDecoration.LineThrough,
            )
            else -> MonarchAiEditProposalSpanColors(colors.aiDiffAddStrong, colors.aiDiffAdd, null)
        }
    }
}
