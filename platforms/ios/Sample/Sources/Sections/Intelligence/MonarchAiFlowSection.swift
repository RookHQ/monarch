@_spi(Experimental) import MonarchUI
import SwiftUI

struct MonarchAiFlowSection: CataloguePage {
    static let title = "AI flow"

    @State private var automation = AiFlowSampleData.automation

    var body: some View {
        CatalogueCaption("Edit a flow")
        MonarchAiFlow($automation, catalog: AiFlowSampleData.catalog)

        CatalogueCaption("A run")
        MonarchAiFlow(
            $automation,
            catalog: AiFlowSampleData.catalog,
            run: [
                "start": MonarchAiAutomationStepRun(.done),
                "large": MonarchAiAutomationStepRun(.done),
                "guide": MonarchAiAutomationStepRun(.running),
            ]
        )
    }
}

/// Sample data shared by the flow and the sentence pages.
enum AiFlowSampleData {
    static let catalog = MonarchAiAutomationCatalog(
        triggers: [
            MonarchAiAutomationBlock(
                type: "form.submitted",
                label: "Form submitted",
                phrase: "a form is submitted",
                systemImage: "list.bullet"
            )
        ],
        actions: [
            MonarchAiAutomationBlock(
                type: "message.send",
                label: "Send a message",
                phrase: "send a message",
                systemImage: "tray",
                params: [
                    MonarchAiAutomationParam(
                        id: "channel",
                        label: "Channel",
                        placeholder: "a channel",
                        before: "to",
                        options: [
                            MonarchAiAutomationChoice("front", label: "Front desk"),
                            MonarchAiAutomationChoice("events", label: "Events team"),
                        ]
                    )
                ]
            ),
            MonarchAiAutomationBlock(
                type: "note.add",
                label: "Add a note",
                phrase: "add a note",
                systemImage: "pencil"
            ),
        ],
        fields: [MonarchConditionField(id: "guests", label: "Guests", kind: .number)]
    )

    static let automation = MonarchAiAutomation(
        trigger: MonarchAiAutomationTrigger(id: "start", type: "form.submitted"),
        steps: [
            .condition(
                MonarchAiAutomationCondition(
                    id: "large",
                    conditions: [
                        MonarchCondition(id: "guests", field: "guests", operator: .atLeast, value: .number(10))
                    ],
                    then: [.action(MonarchAiAutomationAction(id: "guide", type: "message.send"))]
                )
            )
        ]
    )
}
