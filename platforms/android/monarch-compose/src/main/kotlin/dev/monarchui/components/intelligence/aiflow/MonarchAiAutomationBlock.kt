package dev.monarchui.components.intelligence.aiflow

import androidx.compose.runtime.Immutable
import androidx.compose.ui.graphics.vector.ImageVector
import dev.monarchui.ExperimentalMonarchApi

/**
 * A trigger or an action the app offers.
 *
 * @param type a stable id stored on the step, such as `message.send`.
 * @param label its name on a card or in a menu.
 * @param phrase how it reads inside a sentence; `null` uses [label].
 * @param description one line about it, shown when it has nothing to fill in.
 * @param group a heading it is listed under.
 * @param keywords other words people might type for it.
 * @param icon a decorative icon.
 * @param params what the person fills in.
 */
@ExperimentalMonarchApi
@Immutable
public data class MonarchAiAutomationBlock(
    val type: String,
    val label: String,
    val phrase: String? = null,
    val description: String? = null,
    val group: String? = null,
    val keywords: String? = null,
    val icon: ImageVector? = null,
    val params: List<MonarchAiAutomationParam> = emptyList(),
)
