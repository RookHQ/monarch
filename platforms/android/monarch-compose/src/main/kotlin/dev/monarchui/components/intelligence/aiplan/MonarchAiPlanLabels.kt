package dev.monarchui.components.intelligence.aiplan

import androidx.compose.runtime.Immutable
import dev.monarchui.components.interaction.reorderablelist.MonarchReorderableListLabels

/**
 * Replacements for the built-in strings of a `MonarchAiPlan`. Every `null`
 * keeps the built-in string `monarch_aiplan_<key>`.
 *
 * @property title the title and the spoken name of the plan in every state; `null` uses "Proposed plan", then
 * [approvedTitle] or [rejectedTitle].
 * @property description the line under the title while pending.
 * @property editHint added to the description while the plan can be edited.
 * @property approvedNotice the line under the title once approved; also announced.
 * @property rejectedNotice the line under the title once rejected; also announced.
 * @property stepLabel the spoken name of a step's text, given its position: "Step 2".
 * @property stepPlaceholder shown in an empty step, "Describe this step".
 * @property untitledStep the name of an empty step in spoken names, given its position: "step 2".
 * @property remove the spoken name of a step's remove button, given the step: "Remove Draft the reply".
 * @property removeText the visible text of the remove button when there is no remove icon, "Remove".
 * @property removed announced after a step is removed, given the step: "Removed Draft the reply".
 * @property addStep the button that adds a step, "Add step".
 * @property approve the button that approves the plan, "Approve plan".
 * @property reject the button that rejects the plan, "Reject".
 * @property emptyPlan the note shown while every step is empty.
 * @property reorder the strings of the reorderable list: the handle's name and the move announcements.
 * @property runState the state of the run in words: "Working", "Waiting for you", "Paused", "Stopped",
 * "Finished", "Finished with a problem". Return `null` to keep the built-in words.
 * @property progress where the run is, from the position and the number of steps: "Step 2 of 4".
 * @property elapsed writes an elapsed time or a duration, from milliseconds. The built-in form is `m:ss`, or
 * `h:mm:ss` from an hour up.
 * @property pause the button that pauses the run, "Pause".
 * @property resume the button that resumes a paused run, "Resume".
 * @property stop the button that stops the run, "Stop".
 * @property stepWaiting shown on a step that waits for the person, "Needs your go-ahead".
 * @property approveStep the button that lets a waiting step run, "Continue".
 * @property rejectStep the button that leaves a waiting step out, "Skip this step".
 * @property waitingFor announced when a step starts waiting, from the step: "Waiting for you: Send the reminders".
 * @property approvedTitle the title once approved, "Plan".
 * @property rejectedTitle the title once rejected, "Rejected plan".
 */
@Immutable
public class MonarchAiPlanLabels(
    public val title: String? = null,
    public val description: String? = null,
    public val editHint: String? = null,
    public val approvedNotice: String? = null,
    public val rejectedNotice: String? = null,
    public val stepLabel: ((position: Int) -> String)? = null,
    public val stepPlaceholder: String? = null,
    public val untitledStep: ((position: Int) -> String)? = null,
    public val remove: ((step: String) -> String)? = null,
    public val removeText: String? = null,
    public val removed: ((step: String) -> String)? = null,
    public val addStep: String? = null,
    public val approve: String? = null,
    public val reject: String? = null,
    public val emptyPlan: String? = null,
    public val reorder: MonarchReorderableListLabels = MonarchReorderableListLabels(),
    public val runState: ((MonarchAiPlanRun) -> String?)? = null,
    public val progress: ((position: Int, count: Int) -> String)? = null,
    public val elapsed: ((millis: Long) -> String)? = null,
    public val pause: String? = null,
    public val resume: String? = null,
    public val stop: String? = null,
    public val stepWaiting: String? = null,
    public val approveStep: String? = null,
    public val rejectStep: String? = null,
    public val waitingFor: ((step: String) -> String)? = null,
    public val approvedTitle: String? = null,
    public val rejectedTitle: String? = null,
)
