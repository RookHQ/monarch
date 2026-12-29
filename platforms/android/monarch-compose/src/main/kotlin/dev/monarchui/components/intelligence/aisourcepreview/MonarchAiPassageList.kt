package dev.monarchui.components.intelligence.aisourcepreview

import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.defaultMinSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.padding
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.platform.LocalUriHandler
import androidx.compose.ui.res.pluralStringResource
import androidx.compose.ui.res.stringResource
import androidx.compose.ui.semantics.LiveRegionMode
import androidx.compose.ui.semantics.Role
import androidx.compose.ui.semantics.clearAndSetSemantics
import androidx.compose.ui.semantics.contentDescription
import androidx.compose.ui.semantics.heading
import androidx.compose.ui.semantics.liveRegion
import androidx.compose.ui.semantics.onClick
import androidx.compose.ui.semantics.semantics
import androidx.compose.ui.text.style.TextOverflow
import dev.monarchui.R
import dev.monarchui.accessibility.monarchFocusRing
import dev.monarchui.accessibility.monarchMinimumTouchTarget
import dev.monarchui.components.datadisplay.favicon.MonarchFavicon
import dev.monarchui.components.datadisplay.favicon.MonarchFaviconSize
import dev.monarchui.components.feedback.skeleton.MonarchSkeleton
import dev.monarchui.components.feedback.skeleton.MonarchSkeletonShape
import dev.monarchui.components.intelligence.aisourcelist.MonarchAiSourceListTokens
import dev.monarchui.components.layout.divider.MonarchDivider
import dev.monarchui.components.layout.divider.MonarchDividerVariant
import dev.monarchui.internal.MonarchShapeDefaults
import dev.monarchui.internal.monarchString
import dev.monarchui.theme.MonarchTheme

/**
 * The passages the assistant found before it answered: where each is, how much
 * was read, the text itself and the source it can be opened in. A plain list
 * with hairlines, not a card.
 *
 * @param passages the passages, best match first.
 * @param modifier the modifier of the list.
 * @param onOpen called when a source is pressed, for example to show `MonarchAiSourcePreview` at the passage.
 * Without it a source with a safe address opens through `LocalUriHandler`.
 * @param loading the search is still running: placeholders follow the passages so far.
 * @param lines how many lines of text are shown per passage.
 * @param labels replacements for the built-in strings.
 */
@Composable
public fun MonarchAiPassageList(
    passages: List<MonarchAiPassage>,
    modifier: Modifier = Modifier,
    onOpen: ((MonarchAiPassage) -> Unit)? = null,
    loading: Boolean = false,
    lines: Int = 3,
    labels: MonarchAiPassageListLabels = MonarchAiPassageListLabels(),
) {
    val colors = MonarchTheme.colors
    Column(modifier = modifier.fillMaxWidth()) {
        Row(
            horizontalArrangement = Arrangement.spacedBy(MonarchAiSourcePreviewTokens.HeaderGap),
            verticalAlignment = Alignment.CenterVertically,
        ) {
            Text(
                text = monarchString(labels.heading, R.string.monarch_aisourcepreview_passages),
                modifier = Modifier.semantics { heading() },
                style = MonarchTheme.typography.bodyStrong,
                color = colors.textDefault,
            )
            if (passages.isNotEmpty()) {
                val spoken = labels.count?.invoke(passages.size) ?: pluralStringResource(
                    R.plurals.monarch_aisourcepreview_passage_count,
                    passages.size,
                    passages.size,
                )
                Text(
                    text = passages.size.toString(),
                    modifier = Modifier.clearAndSetSemantics { contentDescription = spoken },
                    style = MonarchTheme.typography.caption,
                    color = colors.textMuted,
                )
            }
        }
        passages.forEachIndexed { index, passage ->
            if (index > 0) MonarchDivider(variant = MonarchDividerVariant.Subtle)
            Passage(passage, onOpen, lines.coerceAtLeast(1), labels)
        }
        if (loading) {
            val spoken = monarchString(labels.loading, R.string.monarch_aisourcepreview_passages_loading)
            Column(
                modifier = Modifier
                    .fillMaxWidth()
                    .padding(vertical = MonarchAiSourcePreviewTokens.ParagraphGap)
                    .semantics(mergeDescendants = true) {
                        contentDescription = spoken
                        liveRegion = LiveRegionMode.Polite
                    },
                verticalArrangement = Arrangement.spacedBy(MonarchAiSourcePreviewTokens.ParagraphGap),
            ) {
                repeat(2) { MonarchSkeleton(shape = MonarchSkeletonShape.Text) }
            }
        } else if (passages.isEmpty()) {
            Text(
                text = monarchString(labels.empty, R.string.monarch_aisourcepreview_passages_empty),
                modifier = Modifier
                    .padding(vertical = MonarchAiSourcePreviewTokens.ParagraphGap)
                    .semantics { liveRegion = LiveRegionMode.Polite },
                style = MonarchTheme.typography.body,
                color = colors.textMuted,
            )
        }
    }
}

@Composable
private fun Passage(
    passage: MonarchAiPassage,
    onOpen: ((MonarchAiPassage) -> Unit)?,
    lines: Int,
    labels: MonarchAiPassageListLabels,
) {
    val colors = MonarchTheme.colors
    val uriHandler = LocalUriHandler.current
    Column(
        modifier = Modifier.fillMaxWidth().padding(vertical = MonarchAiSourcePreviewTokens.ParagraphGap),
        verticalArrangement = Arrangement.spacedBy(MonarchAiSourcePreviewTokens.TextGap),
    ) {
        Row(horizontalArrangement = Arrangement.spacedBy(MonarchAiSourcePreviewTokens.HeaderGap)) {
            Text(
                text = passage.title,
                modifier = Modifier.weight(1f),
                style = MonarchTheme.typography.label,
                color = colors.textDefault,
            )
            if (passage.size != null) {
                Text(text = passage.size, style = MonarchTheme.typography.caption, color = colors.textMuted)
            }
        }
        Text(
            text = passage.text,
            style = MonarchTheme.typography.body,
            color = colors.textMuted,
            maxLines = lines,
            overflow = TextOverflow.Ellipsis,
        )
        val url = MonarchAiSourceListTokens.safeUrl(passage.source.url)
        val open: (() -> Unit)? = when {
            onOpen != null -> ({ onOpen(passage) })
            url != null -> ({ uriHandler.openUri(url) })
            else -> null
        }
        val spoken = labels.open?.invoke(passage.source.title)
            ?: stringResource(R.string.monarch_aisourcepreview_open_source, passage.source.title)
        val link = if (open == null) {
            Modifier
        } else {
            Modifier
                .monarchMinimumTouchTarget()
                .monarchFocusRing(MonarchShapeDefaults.Row)
                .clickable(role = Role.Button, onClick = open)
                .semantics {
                    contentDescription = spoken
                    onClick(label = null, action = null)
                }
        }
        Row(
            modifier = link.defaultMinSize(minHeight = MonarchAiSourcePreviewTokens.ParagraphGap),
            horizontalArrangement = Arrangement.spacedBy(MonarchAiSourcePreviewTokens.TextGap * 2),
            verticalAlignment = Alignment.CenterVertically,
        ) {
            val host = MonarchAiSourceListTokens.host(passage.source.url)
            MonarchFavicon(image = null, name = host ?: passage.source.title, size = MonarchFaviconSize.Sm)
            Text(
                text = passage.source.title,
                modifier = if (open == null) Modifier else Modifier.clearAndSetSemantics {},
                style = MonarchTheme.typography.caption,
                color = colors.textDefault,
            )
        }
    }
}
