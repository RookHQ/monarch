package dev.monarchui.components.intelligence.aiquestion

import androidx.compose.runtime.Immutable

/**
 * Replacements for the built-in strings of a `MonarchAiQuestion`. Every `null` keeps the built-in string
 * `monarch_aiquestion_<key>`.
 *
 * @property eyebrow the small text above the title, "The assistant asks". An empty string shows nothing.
 * @property title the title of the card when the part has none, "A question for you".
 * @property position the visible position when there are several questions, from the position counted from 1 and
 * the count: "1 of 3".
 * @property questionOf read by TalkBack with the question when the page changes: "Question 2 of 3".
 * @property back the button that shows the question before, "Back".
 * @property next the button that shows the question after, "Next".
 * @property submit the button that sends the answers, from the number of questions: "Send answer" for one,
 * "Send answers" for several.
 * @property skip the button that skips the question in view, "Skip".
 * @property other the choice that opens a field for the person's own answer, "Something else".
 * @property answer the label of that field, and of a text question's field, "Your answer".
 * @property requiredChoice shown when a required choice question has no choice yet, "Choose an option to continue.".
 * @property requiredText shown when a required text question is empty, "Write an answer to continue.".
 * @property answered shown once answered, "Answered".
 * @property skipped shown once skipped, and for a skipped question in the summary, "Skipped".
 * @property cancelled shown when the reply ended before the person answered, "No longer needed".
 * @property waiting shown on a read-only card whose question is still open, "Waiting for an answer".
 * @property announce announced once when the card appears, from the first question: "The assistant has a question:
 * Who is the update for?".
 */
@Immutable
public class MonarchAiQuestionLabels(
    public val eyebrow: String? = null,
    public val title: String? = null,
    public val position: ((position: Int, count: Int) -> String)? = null,
    public val questionOf: ((position: Int, count: Int) -> String)? = null,
    public val back: String? = null,
    public val next: String? = null,
    public val submit: ((count: Int) -> String)? = null,
    public val skip: String? = null,
    public val other: String? = null,
    public val answer: String? = null,
    public val requiredChoice: String? = null,
    public val requiredText: String? = null,
    public val answered: String? = null,
    public val skipped: String? = null,
    public val cancelled: String? = null,
    public val waiting: String? = null,
    public val announce: ((question: String) -> String)? = null,
)
