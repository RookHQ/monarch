@file:OptIn(ExperimentalMonarchApi::class)

package dev.monarchui.components.intelligence.aiautomationsentence

import androidx.compose.foundation.background
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.FlowRow
import androidx.compose.foundation.layout.defaultMinSize
import androidx.compose.foundation.layout.padding
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.drawBehind
import androidx.compose.ui.geometry.CornerRadius
import androidx.compose.ui.graphics.PathEffect
import androidx.compose.ui.graphics.drawscope.Stroke
import androidx.compose.ui.semantics.Role
import androidx.compose.ui.semantics.contentDescription
import androidx.compose.ui.semantics.semantics
import dev.monarchui.ExperimentalMonarchApi
import dev.monarchui.theme.MonarchTheme

/** The sentence: words, and parts that open. */
@Composable
internal fun AiSentenceLine(
    pieces: List<AiSentencePiece>,
    missingTag: String,
    onOpen: ((AiSentenceTag) -> Unit)?,
) {
    FlowRow(
        horizontalArrangement = Arrangement.spacedBy(MonarchAiAutomationSentenceTokens.TextGap),
        itemVerticalAlignment = Alignment.CenterVertically,
    ) {
        pieces.forEach { piece ->
            when (piece) {
                is AiSentencePiece.Word -> Box(
                    modifier = Modifier.defaultMinSize(minHeight = MonarchAiAutomationSentenceTokens.Target),
                    contentAlignment = Alignment.Center,
                ) {
                    Text(
                        text = piece.text,
                        style = MonarchTheme.typography.subheading,
                        color = MonarchTheme.colors.textMuted,
                    )
                }
                is AiSentencePiece.Tag -> Part(piece.tag, missingTag, onOpen)
            }
        }
    }
}

/** A part of the sentence; a dashed outline marks one that must still be filled in. */
@Composable
private fun Part(tag: AiSentenceTag, missingTag: String, onOpen: ((AiSentenceTag) -> Unit)?) {
    val outline = MonarchTheme.colors.borderStrong
    val fill = if (tag.missing) Modifier else Modifier.background(MonarchTheme.colors.bgMuted, MonarchTheme.shapes.md)
    val dashes = Modifier.drawBehind {
        val dash = MonarchAiAutomationSentenceTokens.Dash.toPx()
        drawRoundRect(
            color = outline,
            cornerRadius = CornerRadius(dash * 2),
            style = Stroke(
                width = MonarchAiAutomationSentenceTokens.Line.toPx(),
                pathEffect = PathEffect.dashPathEffect(floatArrayOf(dash, dash)),
            ),
        )
    }
    Box(
        modifier = Modifier
            .defaultMinSize(
                minWidth = MonarchAiAutomationSentenceTokens.Target,
                minHeight = MonarchAiAutomationSentenceTokens.Target,
            )
            .then(if (onOpen == null) Modifier else Modifier.clickable(role = Role.Button) { onOpen(tag) })
            .then(
                if (tag.missing) {
                    Modifier.semantics { contentDescription = "${tag.text} ($missingTag)" }
                } else {
                    Modifier
                },
            ),
        contentAlignment = Alignment.Center,
    ) {
        Text(
            text = tag.text,
            modifier = fill
                .then(if (tag.missing) dashes else Modifier)
                .padding(
                    horizontal = MonarchAiAutomationSentenceTokens.Gap,
                    vertical = MonarchAiAutomationSentenceTokens.TextGap,
                ),
            style = MonarchTheme.typography.subheading,
            color = if (tag.missing || tag.quiet) MonarchTheme.colors.textMuted else MonarchTheme.colors.textDefault,
        )
    }
}
