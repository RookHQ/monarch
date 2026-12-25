package dev.monarchui.components.intelligence.aiselectionactions

import androidx.compose.runtime.Immutable
import dev.monarchui.ExperimentalMonarchApi

/** Replacements for every built-in string of `MonarchAiSelectionActions`; `null` keeps the built-in one. */
@ExperimentalMonarchApi
@Immutable
public class MonarchAiSelectionActionsLabels(
    public val label: String? = null,
    public val describe: String? = null,
    public val send: String? = null,
    public val more: String? = null,
    public val working: ((action: String) -> String)? = null,
    public val typed: String? = null,
    public val stop: String? = null,
    public val failed: String? = null,
    public val changed: String? = null,
    public val same: String? = null,
    public val retry: String? = null,
    public val dismiss: String? = null,
    public val proposal: String? = null,
    public val accept: String? = null,
    public val reject: String? = null,
    public val accepted: String? = null,
    public val undo: String? = null,
    public val copy: String? = null,
    public val done: String? = null,
    public val announceOpen: String? = null,
    public val announceReady: String? = null,
    public val undone: String? = null,
)
