package dev.monarchui.components.intelligence.aitablechanges

import dev.monarchui.ExperimentalMonarchApi

/** What is proposed for a row; unchanged rows give context. */
@ExperimentalMonarchApi
public enum class MonarchAiTableChangeKind { Add, Remove, Edit, Unchanged }
