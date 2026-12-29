package dev.monarchui.components.intelligence.aitablechanges

import androidx.compose.runtime.Immutable
import dev.monarchui.ExperimentalMonarchApi

/**
 * One column of the table.
 *
 * @param id the key of the column in a row's values and changes.
 * @param header the column's name.
 * @param alignEnd lines up numbers and amounts in the wide layout.
 */
@ExperimentalMonarchApi
@Immutable
public data class MonarchAiTableChangesColumn(
    val id: String,
    val header: String,
    val alignEnd: Boolean = false,
)
