package dev.monarchui.components.intelligence.aiassistantpanel

import androidx.compose.foundation.background
import androidx.compose.foundation.horizontalScroll
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.heightIn
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.selection.selectable
import androidx.compose.foundation.selection.selectableGroup
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.draw.clip
import androidx.compose.ui.semantics.Role
import androidx.compose.ui.semantics.contentDescription
import androidx.compose.ui.semantics.semantics
import dev.monarchui.R
import dev.monarchui.internal.monarchString
import dev.monarchui.theme.MonarchTheme

/** The open conversations as tabs; the one in view has a neutral fill. */
@Composable
internal fun AiAssistantPanelTabs(
    tabs: List<MonarchAiAssistantTab>,
    activeTab: String?,
    onTabChange: ((String) -> Unit)?,
    labels: MonarchAiAssistantPanelLabels,
    modifier: Modifier = Modifier,
) {
    val tokens = MonarchAiAssistantPanelTokens
    val colors = MonarchTheme.colors
    val name = monarchString(labels.conversations, R.string.monarch_aiassistantpanel_conversations)
    val shown = tabs.firstOrNull { it.id == activeTab } ?: tabs.firstOrNull()
    Row(
        modifier = modifier
            .horizontalScroll(rememberScrollState())
            .selectableGroup()
            .semantics { contentDescription = name },
        horizontalArrangement = Arrangement.spacedBy(tokens.TitleGap),
    ) {
        tabs.forEach { tab ->
            val selected = tab.id == shown?.id
            Column(
                modifier = Modifier
                    .clip(MonarchTheme.shapes.md)
                    .background(if (selected) colors.bgMuted else Color.Transparent)
                    .selectable(selected = selected, role = Role.Tab) { onTabChange?.invoke(tab.id) }
                    .heightIn(min = tokens.TabHeight)
                    .padding(horizontal = tokens.Gap),
                verticalArrangement = Arrangement.Center,
                horizontalAlignment = Alignment.CenterHorizontally,
            ) {
                Text(
                    text = tab.title,
                    style = MonarchTheme.typography.label,
                    color = if (selected) tokens.titleColor(colors) else tokens.mutedColor(colors),
                    maxLines = 1,
                )
                tab.state?.let { state ->
                    Text(
                        text = stateText(state, labels),
                        style = MonarchTheme.typography.caption,
                        color = tokens.mutedColor(colors),
                        maxLines = 1,
                    )
                }
            }
        }
    }
}

@Composable
private fun stateText(state: MonarchAiAssistantTab.State, labels: MonarchAiAssistantPanelLabels): String =
    labels.tabState?.invoke(state) ?: monarchString(
        null,
        when (state) {
            MonarchAiAssistantTab.State.Working -> R.string.monarch_aiassistantpanel_tab_working
            MonarchAiAssistantTab.State.Waiting -> R.string.monarch_aiassistantpanel_tab_waiting
            MonarchAiAssistantTab.State.Unread -> R.string.monarch_aiassistantpanel_tab_unread
        },
    )
