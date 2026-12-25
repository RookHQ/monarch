package dev.monarchui.components.intelligence.aitablechanges

import androidx.compose.runtime.Immutable
import dev.monarchui.ExperimentalMonarchApi

/**
 * One row of the proposal.
 *
 * @param id unique within the table.
 * @param kind what the assistant proposes for the row.
 * @param values the row as it is now, or the row to add, as formatted text keyed by column id.
 * @param changes for [MonarchAiTableChangeKind.Edit], the new values of the cells that change.
 * @param name names the row for TalkBack; `null` uses the first cell.
 * @param reason why the assistant proposes this, shown when the person asks.
 * @param result after applying, what happened to this row.
 * @param error for a failed row, what went wrong in plain words.
 */
@ExperimentalMonarchApi
@Immutable
public data class MonarchAiTableChangeRow(
    val id: String,
    val kind: MonarchAiTableChangeKind,
    val values: Map<String, String?>,
    val changes: Map<String, String?> = emptyMap(),
    val name: String? = null,
    val reason: String? = null,
    val result: MonarchAiTableChangeResult? = null,
    val error: String? = null,
)
