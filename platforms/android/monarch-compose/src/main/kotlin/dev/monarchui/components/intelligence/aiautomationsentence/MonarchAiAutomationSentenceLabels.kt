package dev.monarchui.components.intelligence.aiautomationsentence

import androidx.compose.runtime.Immutable
import dev.monarchui.ExperimentalMonarchApi

/** Replacements for the built-in strings of `MonarchAiAutomationSentence`; `null` keeps the built-in one. */
@ExperimentalMonarchApi
@Immutable
public class MonarchAiAutomationSentenceLabels(
    public val title: String? = null,
    public val write: String? = null,
    public val start: String? = null,
    public val act: String? = null,
    public val more: String? = null,
    public val use: ((text: String) -> String)? = null,
    public val noMatch: String? = null,
    public val missing: ((names: String) -> String)? = null,
    public val remove: String? = null,
    public val clear: String? = null,
    public val done: String? = null,
    public val undo: String? = null,
    public val test: String? = null,
    public val testing: String? = null,
    public val stop: String? = null,
    public val passed: String? = null,
    public val failed: String? = null,
    public val turnOn: String? = null,
    public val turnOff: String? = null,
    public val on: String? = null,
    public val notSaved: String? = null,
    public val added: ((name: String) -> String)? = null,
    public val removed: ((name: String) -> String)? = null,
    public val undone: String? = null,
)
