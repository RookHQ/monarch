@file:OptIn(ExperimentalMonarchApi::class)

package dev.monarchui.components.intelligence

import dev.monarchui.ExperimentalMonarchApi
import dev.monarchui.components.forms.select.MonarchSelectOption
import dev.monarchui.components.intelligence.aiflow.MonarchAiAutomation
import dev.monarchui.components.intelligence.aiflow.MonarchAiAutomationBlock
import dev.monarchui.components.intelligence.aiflow.MonarchAiAutomationCatalog
import dev.monarchui.components.intelligence.aiflow.MonarchAiAutomationParam
import dev.monarchui.components.intelligence.aiflow.MonarchAiAutomationStep
import dev.monarchui.components.intelligence.aiflow.MonarchAiAutomationTrigger
import dev.monarchui.components.workflow.conditioneditor.MonarchCondition
import dev.monarchui.components.workflow.conditioneditor.MonarchConditionField
import dev.monarchui.components.workflow.conditioneditor.MonarchConditionFieldType
import dev.monarchui.components.workflow.conditioneditor.MonarchConditionOperator
import dev.monarchui.components.workflow.conditioneditor.MonarchConditionValue

private fun options(vararg pairs: Pair<String, String>) = pairs.map { MonarchSelectOption(it.first, it.second) }

/** The catalogue of the web docs. */
internal val AiAutomationTestCatalog = MonarchAiAutomationCatalog(
    triggers = listOf(
        MonarchAiAutomationBlock(
            type = "form.submitted",
            label = "Form submitted",
            phrase = "a form is submitted",
            params = listOf(
                MonarchAiAutomationParam(
                    "form",
                    "Form",
                    "any form",
                    before = "in",
                    options = options("visit" to "Visit request", "contact" to "Contact form"),
                    required = false,
                ),
            ),
        ),
    ),
    actions = listOf(
        MonarchAiAutomationBlock(
            type = "message.send",
            label = "Send a message",
            phrase = "send a message",
            params = listOf(
                MonarchAiAutomationParam(
                    "channel",
                    "Channel",
                    "a channel",
                    before = "to",
                    options = options("front" to "Front desk", "events" to "Events team"),
                ),
            ),
        ),
        MonarchAiAutomationBlock(
            type = "person.assign",
            label = "Assign a person",
            phrase = "assign it",
            params = listOf(
                MonarchAiAutomationParam(
                    "person",
                    "Person",
                    "someone",
                    before = "to",
                    options = options("amara" to "Amara Okafor", "jonas" to "Jonas Weber"),
                ),
            ),
        ),
        MonarchAiAutomationBlock(type = "note.add", label = "Add a note", phrase = "add a note"),
    ),
    fields = listOf(
        MonarchConditionField("guests", "Guests", MonarchConditionFieldType.Number),
        MonarchConditionField(
            "language",
            "Language",
            MonarchConditionFieldType.Select,
            options = options("en" to "English", "pt" to "Portuguese"),
        ),
    ),
)

/** The automation of the flow fixture. */
internal val AiAutomationTestValue = MonarchAiAutomation(
    trigger = MonarchAiAutomationTrigger("start", "form.submitted", mapOf("form" to "visit")),
    steps = listOf(
        MonarchAiAutomationStep.Condition(
            id = "large",
            conditions = listOf(
                MonarchCondition("guests", "guests", MonarchConditionOperator.Gte, MonarchConditionValue.Number("10")),
                MonarchCondition("language", "language", MonarchConditionOperator.Eq, MonarchConditionValue.Text("pt")),
            ),
            then = listOf(MonarchAiAutomationStep.Action("guide", "person.assign", mapOf("person" to "amara"))),
            otherwise = listOf(MonarchAiAutomationStep.Action("desk", "message.send", mapOf("channel" to "front"))),
        ),
        MonarchAiAutomationStep.Action("note", "note.add"),
    ),
)
