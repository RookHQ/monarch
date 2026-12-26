package dev.monarchui.components.intelligence.aiplan

import androidx.compose.runtime.Immutable
import dev.monarchui.components.intelligence.aiconversation.MonarchAiPlanRunState
import dev.monarchui.components.intelligence.aiconversation.MonarchAiPlanStep

/**
 * The controls of a running `MonarchAiPlan` for the places that show the card for you, such as a
 * `MonarchAiMessage`. Each has the meaning of the parameter of the same name.
 *
 * @property runState whether the approved plan is running, paused or stopped, when the app keeps it.
 * @property onPause shows Pause while the plan runs.
 * @property onResume shows Resume while it is paused.
 * @property onStop shows Stop until the plan has ended.
 * @property onApproveStep shows Continue on a step that waits for the person.
 * @property onRejectStep shows "Skip this step" on a step that waits for the person.
 */
@Immutable
public class MonarchAiPlanControls(
    public val runState: MonarchAiPlanRunState? = null,
    public val onPause: (() -> Unit)? = null,
    public val onResume: (() -> Unit)? = null,
    public val onStop: (() -> Unit)? = null,
    public val onApproveStep: ((MonarchAiPlanStep) -> Unit)? = null,
    public val onRejectStep: ((MonarchAiPlanStep) -> Unit)? = null,
)
