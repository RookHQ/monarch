@file:OptIn(ExperimentalMonarchApi::class)

package dev.monarchui.components.intelligence.aifinetune

import androidx.compose.runtime.Stable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateListOf
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.setValue
import dev.monarchui.ExperimentalMonarchApi

private const val HISTORY = 100

/** What can be undone and which suggestions are decided. */
@Stable
internal class AiFineTuneState {
    private class Snapshot(
        val values: Map<String, MonarchAiFineTuneValue>,
        val proposal: String?,
        val decided: Set<String>,
    )

    private val past = mutableStateListOf<Snapshot>()
    private var gesture: String? = null
    private var proposal by mutableStateOf<String?>(null)
    private var ids by mutableStateOf(emptySet<String>())

    val canUndo: Boolean get() = past.isNotEmpty()

    fun decided(id: String?): Set<String> = if (proposal == id) ids else emptySet()

    fun decide(id: String?, fields: List<String>) {
        ids = decided(id) + fields
        proposal = id
    }

    /** Keeps [values] for Undo; typing in one field ([during]) is one step. */
    fun remember(values: Map<String, MonarchAiFineTuneValue>, during: String?) {
        if (during != null && gesture == during) return
        gesture = during
        past.add(Snapshot(values, proposal, ids))
        if (past.size > HISTORY) past.removeAt(0)
    }

    /** Takes the last step back and returns the values it had. */
    fun undo(): Map<String, MonarchAiFineTuneValue>? {
        val last = past.removeLastOrNull() ?: return null
        gesture = null
        proposal = last.proposal
        ids = last.decided
        return last.values
    }
}
