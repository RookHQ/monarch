package dev.monarchui.components.intelligence.aiflow

import androidx.compose.runtime.Immutable
import dev.monarchui.ExperimentalMonarchApi

/** Words of `describeAiAutomation`, to translate the one-line description. */
@ExperimentalMonarchApi
@Immutable
public data class MonarchAiAutomationWords(
    val operators: Map<String, String> = mapOf(
        "Eq" to "is",
        "Neq" to "is not",
        "In" to "is any of",
        "Nin" to "is none of",
        "Contains" to "contains",
        "NotContains" to "does not contain",
        "Gt" to "is more than",
        "Gte" to "is at least",
        "Lt" to "is less than",
        "Lte" to "is at most",
        "Before" to "is before",
        "After" to "is after",
        "IsTrue" to "is yes",
        "IsFalse" to "is no",
        "IsEmpty" to "is empty",
        "IsNotEmpty" to "is not empty",
    ),
    val and: String = "and",
    val or: String = "or",
    val anything: String = "…",
    val whenever: String = "When",
    val condition: String = "if",
    val then: String = "then",
    val otherwise: String = "otherwise",
    val nothing: String = "do nothing",
    val somethingHappens: String = "something happens",
)
