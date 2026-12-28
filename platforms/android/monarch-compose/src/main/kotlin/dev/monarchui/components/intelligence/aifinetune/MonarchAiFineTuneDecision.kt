package dev.monarchui.components.intelligence.aifinetune

import dev.monarchui.ExperimentalMonarchApi

/** What happened to suggested values: taken, turned down, or overwritten by the person's own change. */
@ExperimentalMonarchApi
public enum class MonarchAiFineTuneDecision { Accepted, Reverted, Replaced }
