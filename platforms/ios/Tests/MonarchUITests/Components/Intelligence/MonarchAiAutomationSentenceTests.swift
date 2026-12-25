import Foundation
import SwiftUI
import Testing

@_spi(Experimental) @testable import MonarchUI

enum MonarchAiAutomationSentenceFixtures: ComponentFixtures {
    static let id = "ai-automation-sentence"

    static var catalog: MonarchAiAutomationCatalog { MonarchAiFlowFixtures.catalog }

    static let contact = MonarchAiAutomation(
        trigger: MonarchAiAutomationTrigger(id: "start", type: "form.submitted", params: ["form": .text("contact")]),
        steps: [
            .action(
                MonarchAiAutomationAction(id: "desk", type: "message.send", params: ["channel": .text("front")])
            ),
            .action(
                MonarchAiAutomationAction(id: "owner", type: "person.assign", params: ["person": .text("jonas")])
            ),
        ]
    )

    static let fixtures: [Fixture] = [
        Fixture("empty") {
            MonarchAiAutomationSentence(.constant(MonarchAiAutomation()), catalog: catalog) { _, _ in }
        },
        Fixture("complete, test and turn on") {
            MonarchAiAutomationSentence(
                .constant(contact),
                catalog: catalog,
                onEnabledChange: { _, _ in },
                onTest: { _ in MonarchAiAutomationTestResult(isSuccess: true) }
            )
        },
        Fixture("conditions, something missing") {
            MonarchAiAutomationSentence(.constant(MonarchAiFlowFixtures.visit), catalog: catalog) { _, _ in }
        },
        Fixture("on, read only") {
            MonarchAiAutomationSentence(
                .constant(MonarchAiAutomation(trigger: contact.trigger, steps: contact.steps, isEnabled: true)),
                catalog: catalog,
                title: "Contact requests",
                isReadOnly: true
            )
        },
    ]
}

@Suite("AiAutomationSentence")
struct MonarchAiAutomationSentenceTests {
    private typealias Tokens = MonarchAiAutomationSentenceTokens

    private let words = Tokens.Words(
        when: "When",
        ifWord: "if",
        next: "then",
        otherwise: "otherwise",
        either: "either way,",
        something: "something happens",
        nothing: "do nothing",
        anyCase: "something is true",
        unknown: "gone"
    )

    private func line(_ value: MonarchAiAutomation, tail: Tokens.Tail? = nil, readOnly: Bool = true) -> String {
        Tokens.pieces(
            value,
            catalog: MonarchAiFlowFixtures.catalog,
            words: words,
            automation: MonarchAiAutomationWords(),
            tail: tail,
            isReadOnly: readOnly
        )
        .map { piece in
            switch piece {
            case .word(let word): word
            case .tag(let tag, let mark): "[\(tag.text)]\(mark)"
            }
        }
        .joined(separator: " ")
    }

    @Test("The sentence keeps punctuation with its tag")
    func sentence() {
        #expect(
            line(MonarchAiAutomationSentenceFixtures.contact)
                == "When [a form is submitted] in [Contact form], [send a message] to [Front desk], then [assign it] to [Jonas Weber]"
        )
        #expect(line(MonarchAiAutomation()).isEmpty)
    }

    @Test("Conditions read with their branches, and what is missing is marked")
    func conditions() {
        let text = line(MonarchAiFlowFixtures.visit)
        #expect(text.contains("if [Guests is at least 10 and Language is Portuguese],"))
        #expect(text.contains("; otherwise [send a message] to [a channel]; either way, [add a note]"))
        let tags = Tokens.pieces(
            MonarchAiFlowFixtures.visit,
            catalog: MonarchAiFlowFixtures.catalog,
            words: words,
            automation: MonarchAiAutomationWords(),
            tail: nil,
            isReadOnly: true
        )
        .compactMap { if case .tag(let tag, _) = $0 { tag } else { nil } }
        #expect(tags.filter(\.isMissing).map(\.key) == ["desk:channel"])
    }

    @Test("Typing adds at the end of the open branch")
    func end() {
        let visit = MonarchAiFlowFixtures.visit
        #expect(Tokens.end(of: visit.steps, tail: nil) == MonarchAiAutomationSlot(index: 2))
        let open = Array(visit.steps.prefix(1))
        #expect(Tokens.end(of: open, tail: nil) == .init(parent: "large", branch: .otherwise, index: 1))
        #expect(Tokens.end(of: open, tail: .either) == .init(index: 1))
    }

    @Test("Joining words are not searched for, and matching ignores accents")
    func query() {
        #expect(Tokens.query(", and then send", skip: ["when", "then", "and", "and then"]) == "send")
        #expect(Tokens.query("andrea", skip: ["and"]) == "andrea")
        #expect(Tokens.matches("Send a café message", "cafe send"))
        #expect(!Tokens.matches("Send a message", "assign"))
    }

    @Test("The summary lists every step with its branch")
    func rows() {
        let catalog = MonarchAiFlowFixtures.catalog
        let rows = Tokens.rows(
            MonarchAiFlowFixtures.visit,
            catalog: catalog,
            pieces: [],
            yes: "Yes",
            otherwise: "Otherwise"
        )
        #expect(rows.map(\.id) == ["start", "large", "guide", "desk", "note"])
        #expect(rows.map(\.branch) == [nil, nil, "Yes", "Otherwise", nil])
    }
}
