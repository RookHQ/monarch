package dev.monarchui.components.intelligence.aiactivitytrace

import android.content.res.Resources
import dev.monarchui.R
import dev.monarchui.components.intelligence.aireasoning.MonarchAiReasoningTokens
import dev.monarchui.components.intelligence.aitoolcall.MonarchAiToolCallForms
import dev.monarchui.components.intelligence.aitoolcall.MonarchAiToolCallTokens
import java.text.NumberFormat
import java.util.Locale

/** The words of a trace: the app's labels, else the built-in strings. */
internal class AiActivityTexts(
    private val resources: Resources,
    private val locale: Locale,
    private val labels: MonarchAiActivityTraceLabels,
    private val toolLabels: Map<String, String>,
) {
    private val numbers = NumberFormat.getIntegerInstance(locale)

    /** A duration: "42s" or "1m 5s". */
    fun duration(millis: Long): String =
        labels.formatDuration?.invoke(millis) ?: MonarchAiReasoningTokens.duration(millis, locale)

    /** One line in plain words, without its state. */
    fun line(item: MonarchAiActivityItem): String {
        val live = item.state == MonarchAiActivityState.Running
        return when (item) {
            is MonarchAiActivityItem.Reasoning -> reasoning(item, live)
            is MonarchAiActivityItem.Step -> item.label
            is MonarchAiActivityItem.Search -> search(item.query, live)
            is MonarchAiActivityItem.Edit -> {
                val verb = labels.fileAction?.invoke(item.action)
                    ?: resources.getString(MonarchAiToolCallForms.fileActionText(item.action))
                val name = MonarchAiToolCallForms.fileBaseName(item.path)
                resources.getString(R.string.monarch_aiactivitytrace_file_title, verb, name)
            }
            is MonarchAiActivityItem.Tool -> item.label ?: MonarchAiToolCallTokens.label(item.name, toolLabels)
        }
    }

    private fun reasoning(item: MonarchAiActivityItem.Reasoning, live: Boolean): String = when {
        item.redacted ->
            labels.reasoningHidden ?: resources.getString(R.string.monarch_aiactivitytrace_reasoning_hidden)
        live -> labels.thinking ?: resources.getString(R.string.monarch_aiactivitytrace_thinking)
        else -> labels.thought ?: resources.getString(R.string.monarch_aiactivitytrace_thought)
    }

    private fun search(query: String, live: Boolean): String = if (live) {
        labels.searching?.invoke(query) ?: resources.getString(R.string.monarch_aiactivitytrace_searching, query)
    } else {
        labels.searched?.invoke(query) ?: resources.getString(R.string.monarch_aiactivitytrace_searched, query)
    }

    /** The state of a line as a word. */
    fun state(state: MonarchAiActivityState): String =
        labels.state?.invoke(state) ?: resources.getString(MonarchAiActivityTraceTokens.stateText(state))

    /** "8 sources". */
    fun sources(count: Int): String = labels.sources?.invoke(count)
        ?: resources.getQuantityString(R.plurals.monarch_aiactivitytrace_sources, count, count)

    /** `+12`, or `−3` when [added] is false. */
    fun lines(count: Int, added: Boolean): String = (if (added) "+" else "\u2212") + numbers.format(count)

    /** "12 lines added", or "3 lines removed". */
    private fun linesSpoken(count: Int, added: Boolean): String {
        val custom = if (added) labels.linesAdded else labels.linesRemoved
        val plural =
            if (added) R.plurals.monarch_aitoolcall_lines_added else R.plurals.monarch_aitoolcall_lines_removed
        return custom?.invoke(count) ?: resources.getQuantityString(plural, count, count)
    }

    /** "1 failed". */
    fun failed(count: Int): String = labels.failedCount?.invoke(count)
        ?: resources.getQuantityString(R.plurals.monarch_aiactivitytrace_failed_count, count, count)

    /** The summary once the work ended: "Worked for 42s", or "Worked". */
    private fun done(total: Long?): String = if (total == null) {
        labels.worked ?: resources.getString(R.string.monarch_aiactivitytrace_worked)
    } else {
        val time = duration(total)
        labels.workedFor?.invoke(time) ?: resources.getString(R.string.monarch_aiactivitytrace_worked_for, time)
    }

    /** The summary: the current line while the assistant works, then how long it worked. */
    fun summary(items: List<MonarchAiActivityItem>, total: Long?): String {
        val tokens = MonarchAiActivityTraceTokens
        if (tokens.state(items) != AiActivityTraceState.Running) return done(total)
        val current = tokens.current(items)
        return if (current == null) {
            labels.working ?: resources.getString(R.string.monarch_aiactivitytrace_working)
        } else {
            resources.getString(R.string.monarch_aiactivitytrace_current, line(current))
        }
    }

    /** The outcome as it is announced: "Worked for 42s, 1 failed". */
    fun outcome(total: Long?, failed: Int): String = if (failed > 0) {
        resources.getString(R.string.monarch_aiactivitytrace_outcome, done(total), failed(failed))
    } else {
        done(total)
    }

    /** Everything a line says, for one TalkBack element. */
    fun spoken(item: MonarchAiActivityItem): String = listOfNotNull(
        line(item),
        (item as? MonarchAiActivityItem.Search)?.sourceCount?.let(::sources),
        (item as? MonarchAiActivityItem.Edit)?.additions?.let { linesSpoken(it, added = true) },
        (item as? MonarchAiActivityItem.Edit)?.deletions?.let { linesSpoken(it, added = false) },
        state(item.state),
        item.durationMs?.takeIf { item.state != MonarchAiActivityState.Running }?.let(::duration),
        detail(item),
    ).joinToString(", ")

    /** The second line: what the model thought, or the detail of a step. */
    fun detail(item: MonarchAiActivityItem): String? = when (item) {
        is MonarchAiActivityItem.Reasoning -> item.text.takeIf { !item.redacted && it.isNotEmpty() }
        is MonarchAiActivityItem.Step -> item.detail?.takeIf { it.isNotEmpty() }
        else -> null
    }
}
