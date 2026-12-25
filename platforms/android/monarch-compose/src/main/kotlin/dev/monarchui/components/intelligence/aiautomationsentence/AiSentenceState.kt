@file:OptIn(ExperimentalMonarchApi::class)

package dev.monarchui.components.intelligence.aiautomationsentence

import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.setValue
import dev.monarchui.ExperimentalMonarchApi
import dev.monarchui.components.intelligence.aiflow.AiAutomationTree
import dev.monarchui.components.intelligence.aiflow.MonarchAiAutomation
import dev.monarchui.components.intelligence.aiflow.MonarchAiAutomationBlock
import dev.monarchui.components.intelligence.aiflow.MonarchAiAutomationCatalog
import dev.monarchui.components.intelligence.aiflow.MonarchAiAutomationStep
import dev.monarchui.components.intelligence.aiflow.MonarchAiAutomationTrigger
import dev.monarchui.components.workflow.conditioneditor.MonarchCondition
import kotlinx.coroutines.Job

private const val History = 30

/** A suggestion under the field. */
internal data class AiSentenceOption(
    val id: String,
    val label: String,
    val group: String?,
    val selected: Boolean = false,
    val pick: () -> Unit,
)

/** What one sentence remembers between frames. */
internal class AiSentenceState {
    var query by mutableStateOf("")
    var tail by mutableStateOf<AiSentenceTail?>(null)
    var openTag by mutableStateOf<String?>(null)
    var asked by mutableStateOf(false)
    var saving by mutableStateOf(false)
    var saveFailed by mutableStateOf(false)
    var testing by mutableStateOf(false)
    var result by mutableStateOf<MonarchAiAutomationTestResult?>(null)
    var job: Job? = null
    private var history by mutableStateOf<List<MonarchAiAutomation>>(emptyList())

    /** The field being typed in: its letters are undone together. */
    private var typing = ""

    val canUndo: Boolean get() = history.isNotEmpty()

    /** Records [before] and forgets the last test, which said how the automation was. */
    fun changed(before: MonarchAiAutomation, field: String = "") {
        if (field.isEmpty() || field != typing) history = (history + before).takeLast(History)
        typing = field
        forgetTest()
        saveFailed = false
    }

    fun undo(): MonarchAiAutomation? {
        val before = history.lastOrNull() ?: return null
        history = history.dropLast(1)
        typing = ""
        tail = null
        openTag = null
        forgetTest()
        return before
    }

    fun forgetTest() {
        job?.cancel()
        testing = false
        result = null
    }
}

/** The edits of a sentence. [emit] passes the new value on. */
internal class AiSentenceEdits(
    val value: MonarchAiAutomation,
    val catalog: MonarchAiAutomationCatalog,
    private val state: AiSentenceState,
    private val createId: (() -> String)?,
    private val emit: (MonarchAiAutomation) -> Unit,
) {
    fun newId(): String = createId?.invoke() ?: AiAutomationTree.freshId(value)

    fun commit(next: MonarchAiAutomation, field: String = "") {
        state.changed(value, field)
        emit(next)
    }

    fun paramsOf(stepId: String): Map<String, String> = value.trigger?.takeIf { it.id == stepId }?.params
        ?: (step(stepId) as? MonarchAiAutomationStep.Action)?.params.orEmpty()

    fun step(id: String?): MonarchAiAutomationStep? =
        AiAutomationTree.all(value.steps).firstOrNull { it.id == id }

    fun setParam(stepId: String, param: String, next: String?) {
        val params = paramsOf(stepId).toMutableMap()
        if (next == null) params.remove(param) else params[param] = next
        val trigger = value.trigger
        val action = step(stepId) as? MonarchAiAutomationStep.Action
        val field = "$stepId:$param"
        if (action != null) {
            commit(AiAutomationTree.replace(value, action.copy(params = params)), field)
        } else if (trigger?.id == stepId) {
            commit(value.copy(trigger = trigger.copy(params = params)), field)
        }
    }

    /** Another trigger or action in the same place. Parts with the same id keep their value. */
    fun swap(stepId: String?, block: MonarchAiAutomationBlock) {
        val known = block.params.map { it.id }.toSet()
        val kept = stepId?.let { id -> paramsOf(id).filterKeys { it in known } }.orEmpty()
        val action = step(stepId) as? MonarchAiAutomationStep.Action
        if (action != null) {
            commit(AiAutomationTree.replace(value, action.copy(type = block.type, params = kept)))
        } else {
            val id = value.trigger?.id ?: newId()
            commit(value.copy(trigger = MonarchAiAutomationTrigger(id, block.type, kept)))
        }
    }

    fun add(block: MonarchAiAutomationBlock) {
        val place = AiSentenceModel.endOf(value.steps, state.tail)
        val action = MonarchAiAutomationStep.Action(newId(), block.type)
        commit(AiAutomationTree.insert(value, place.parent, place.then, place.index, action))
        state.tail = null
    }

    fun addCondition() {
        val id = newId()
        val place = AiSentenceModel.endOf(value.steps, null)
        val first = MonarchCondition.create("$id-1", catalog.fields.firstOrNull { it.enabled })
        val step = MonarchAiAutomationStep.Condition(id, conditions = listOf(first))
        commit(AiAutomationTree.insert(value, place.parent, place.then, place.index, step))
        state.openTag = id
    }

    fun remove(stepId: String) {
        state.tail = null
        state.openTag = null
        commit(AiAutomationTree.remove(value, stepId))
    }
}
