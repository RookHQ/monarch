package dev.monarchui.components.intelligence.aiactivitytrace

import androidx.compose.runtime.Immutable
import dev.monarchui.components.intelligence.aitoolcall.MonarchAiToolFileAction

/**
 * Replacements for the built-in strings of a `MonarchAiActivityTrace`. Every `null` keeps the built-in string.
 *
 * @property prefix read by TalkBack before the summary, "Assistant activity:".
 * @property working the summary while work goes on and nothing names the current line, "Working…".
 * @property workedFor the summary once done, from the formatted duration: "Worked for 42s".
 * @property worked the summary once done when no duration is known, "Worked".
 * @property failedCount added to the summary when lines failed, from their number: "1 failed".
 * @property formatDuration writes a duration, from milliseconds. The built-in form is "42s" or "1m 5s".
 * @property list the TalkBack name of the list, "Activity".
 * @property thinking a reasoning line while it runs, "Thinking".
 * @property thought a reasoning line once done, "Thought".
 * @property reasoningHidden a reasoning line whose text is withheld, "Reasoning hidden".
 * @property searching a search line while it runs, from the query: "Searching for “Q3 plan”".
 * @property searched a search line once done, from the query: "Searched for “Q3 plan”".
 * @property sources how many sources a search found, "8 sources".
 * @property fileAction the verb before a file name: "Created", "Edited", "Deleted", "Renamed". Return `null` to
 * keep the built-in verb.
 * @property linesAdded read by TalkBack for `+12`, "12 lines added".
 * @property linesRemoved read by TalkBack for `−3`, "3 lines removed".
 * @property state the state of a line in words: "In progress", "Done", "Failed". Return `null` to keep the
 * built-in word.
 * @property expanded the state TalkBack reads on the summary while the list is shown, "Expanded".
 * @property collapsed the state TalkBack reads on the summary while the list is hidden, "Collapsed".
 */
@Immutable
public class MonarchAiActivityTraceLabels(
    public val prefix: String? = null,
    public val working: String? = null,
    public val workedFor: ((duration: String) -> String)? = null,
    public val worked: String? = null,
    public val failedCount: ((count: Int) -> String)? = null,
    public val formatDuration: ((millis: Long) -> String)? = null,
    public val list: String? = null,
    public val thinking: String? = null,
    public val thought: String? = null,
    public val reasoningHidden: String? = null,
    public val searching: ((query: String) -> String)? = null,
    public val searched: ((query: String) -> String)? = null,
    public val sources: ((count: Int) -> String)? = null,
    public val fileAction: ((MonarchAiToolFileAction) -> String?)? = null,
    public val linesAdded: ((count: Int) -> String)? = null,
    public val linesRemoved: ((count: Int) -> String)? = null,
    public val state: ((MonarchAiActivityState) -> String?)? = null,
    public val expanded: String? = null,
    public val collapsed: String? = null,
)
