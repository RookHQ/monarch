import Foundation
import SwiftUI
import Testing

@_spi(Experimental) @testable import MonarchUI

enum MonarchAiFlowFixtures: ComponentFixtures {
    static let id = "ai-flow"

    static let catalog = MonarchAiAutomationCatalog(
        triggers: [
            MonarchAiAutomationBlock(
                type: "form.submitted",
                label: "Form submitted",
                phrase: "a form is submitted",
                systemImage: "list.bullet",
                params: [
                    MonarchAiAutomationParam(
                        id: "form",
                        label: "Form",
                        placeholder: "any form",
                        before: "in",
                        options: [
                            MonarchAiAutomationChoice("visit", label: "Visit request"),
                            MonarchAiAutomationChoice("contact", label: "Contact form"),
                        ],
                        isRequired: false
                    )
                ]
            ),
            MonarchAiAutomationBlock(
                type: "date.due",
                label: "Date arrives",
                phrase: "a date arrives",
                systemImage: "calendar"
            ),
        ],
        actions: [
            MonarchAiAutomationBlock(
                type: "message.send",
                label: "Send a message",
                phrase: "send a message",
                group: "Tell people",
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
                type: "person.assign",
                label: "Assign a person",
                phrase: "assign it",
                group: "Do the work",
                systemImage: "person.2",
                params: [
                    MonarchAiAutomationParam(
                        id: "person",
                        label: "Person",
                        placeholder: "someone",
                        before: "to",
                        options: [
                            MonarchAiAutomationChoice("amara", label: "Amara Okafor"),
                            MonarchAiAutomationChoice("jonas", label: "Jonas Weber"),
                        ]
                    )
                ]
            ),
            MonarchAiAutomationBlock(
                type: "note.add",
                label: "Add a note",
                phrase: "add a note",
                detail: "Saves the answers on the visit",
                group: "Do the work",
                systemImage: "pencil"
            ),
        ],
        fields: [
            MonarchConditionField(id: "guests", label: "Guests", kind: .number),
            MonarchConditionField(
                id: "language",
                label: "Language",
                kind: .select([
                    MonarchComboboxOption(id: "en", label: "English"),
                    MonarchComboboxOption(id: "pt", label: "Portuguese"),
                ])
            ),
        ]
    )

    static let visit = MonarchAiAutomation(
        trigger: MonarchAiAutomationTrigger(id: "start", type: "form.submitted", params: ["form": .text("visit")]),
        steps: [
            .condition(
                MonarchAiAutomationCondition(
                    id: "large",
                    conditions: [
                        MonarchCondition(id: "guests", field: "guests", operator: .atLeast, value: .number(10)),
                        MonarchCondition(id: "language", field: "language", operator: .equals, value: .option("pt")),
                    ],
                    then: [
                        .action(
                            MonarchAiAutomationAction(
                                id: "guide",
                                type: "person.assign",
                                params: ["person": .text("amara")]
                            )
                        )
                    ],
                    otherwise: [.action(MonarchAiAutomationAction(id: "desk", type: "message.send"))]
                )
            ),
            .action(MonarchAiAutomationAction(id: "note", type: "note.add")),
        ]
    )

    static let run: [String: MonarchAiAutomationStepRun] = [
        "start": MonarchAiAutomationStepRun(.done),
        "large": MonarchAiAutomationStepRun(.done),
        "guide": MonarchAiAutomationStepRun(.running),
        "desk": MonarchAiAutomationStepRun(.skipped),
        "note": MonarchAiAutomationStepRun(.waiting),
    ]

    static let fixtures: [Fixture] = [
        Fixture("edit") { MonarchAiFlow(.constant(visit), catalog: catalog) },
        Fixture("a step open") { MonarchAiFlow(.constant(visit), catalog: catalog, selection: "guide") },
        Fixture("a run") { MonarchAiFlow(.constant(visit), catalog: catalog, run: run) },
        Fixture("failed, read only") {
            MonarchAiFlow(
                .constant(
                    MonarchAiAutomation(
                        trigger: MonarchAiAutomationTrigger(id: "start", type: "date.due"),
                        steps: [.action(MonarchAiAutomationAction(id: "x", type: "gone"))]
                    )
                ),
                catalog: catalog,
                run: ["x": MonarchAiAutomationStepRun(.failed, detail: "The channel was not found.")]
            )
        },
        Fixture("empty") { MonarchAiFlow(.constant(MonarchAiAutomation()), catalog: catalog) },
        Fixture("loading") { MonarchAiFlow(.constant(MonarchAiAutomation()), catalog: catalog, isLoading: true) },
        Fixture("error") {
            MonarchAiFlow(.constant(MonarchAiAutomation()), catalog: catalog, errorMessage: "", onRetry: {})
        },
    ]
}

@Suite("AiFlow")
struct MonarchAiFlowTests {
    private let catalog = MonarchAiFlowFixtures.catalog
    private let visit = MonarchAiFlowFixtures.visit

    @Test("Problems list what is missing in reading order")
    func problems() {
        #expect(visit.problems(catalog: catalog) == [.init(.param, stepId: "desk", paramId: "channel")])
        #expect(
            MonarchAiAutomation().problems(catalog: catalog) == [.init(.trigger), .init(.steps)]
        )
    }

    @Test("Steps are inserted, moved, removed and replaced in place")
    func editing() {
        #expect(visit.allSteps.map(\.id) == ["large", "guide", "desk", "note"])
        #expect(visit.slot(of: "desk") == MonarchAiAutomationSlot(parent: "large", branch: .otherwise, index: 0))
        let moved = visit.moving("note", to: MonarchAiAutomationSlot(parent: "large", index: 0))
        #expect(moved.allSteps.map(\.id) == ["large", "note", "guide", "desk"])
        #expect(visit.removing("large").allSteps.map(\.id) == ["note"])
        #expect(visit.removing("start").trigger == nil)
        // A condition never goes inside itself.
        #expect(visit.slots(for: "large").allSatisfy { $0.parent == nil })
    }

    @Test("A drop counts the dragged step out, and ignores places that would change nothing")
    func drop() {
        let tokens = MonarchAiFlowTokens.self
        #expect(tokens.drop("large", on: .init(index: 2), in: visit) == .init(index: 1))
        #expect(tokens.drop("large", on: .init(index: 1), in: visit) == nil)
        #expect(tokens.drop("large", on: .init(parent: "large", index: 0), in: visit) == nil)
        #expect(tokens.neighbour("note", by: 1, in: visit) == nil)
        #expect(tokens.neighbour("note", by: -1, in: visit) != nil)
    }

    @Test("The automation reads as one line")
    func describe() {
        #expect(
            visit.describe(catalog: catalog)
                == "When a form is submitted in Visit request, if Guests is at least 10 and Language is Portuguese, assign it to Amara Okafor; otherwise send a message to a channel, then add a note"
        )
    }

    @Test("Only real changes of a run are announced")
    func news() {
        let text = MonarchAiFlowTokens.runNews(
            ["a": .init(.done), "b": .init(.waiting), "c": .init(.failed, detail: "No access.")],
            after: ["a": .init(.done)],
            order: ["a", "b", "c"],
            name: { $0.uppercased() },
            word: { $0.rawValue }
        )
        #expect(text == "C: failed. No access.")
    }

    @Test("A new id is free, and a new condition starts with one blank test")
    func newSteps() {
        #expect(!visit.allIds.contains(MonarchAiFlowTokens.freshId(visit)))
        guard case .condition(let condition) = MonarchAiFlowTokens.newStep(id: "s", block: nil, fields: catalog.fields)
        else {
            Issue.record("expected a condition")
            return
        }
        #expect(condition.conditions.map(\.field) == ["guests"])
        #expect(MonarchAiFlowTokens.grouped(catalog.actions).map(\.group) == ["Tell people", "Do the work"])
    }
}
