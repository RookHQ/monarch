import Foundation
import SwiftUI
import Testing

@_spi(Experimental) @testable import MonarchUI

enum MonarchAiSelectionActionsFixtures: ComponentFixtures {
    static let id = "ai-selection-actions"

    static let selection = "Volunteers should arrive at eight in the morning."
    static let text = "The spring market moves to the old town hall this year. \(selection)"

    static let fixtures: [Fixture] = [
        Fixture("nothing selected") {
            MonarchAiSelectionActions(.constant(text)) { _ in .answer("") }
        },
        Fixture("a passage selected") {
            MonarchAiSelectionActions(.constant(text), defaultSelection: selection) { _ in .answer("") }
        },
        Fixture("editable, three actions, own labels") {
            MonarchAiSelectionActions(
                .constant(text),
                isEditable: true,
                visibleActions: 3,
                defaultSelection: selection,
                labels: MonarchAiSelectionActionsLabels(describe: "What should change?")
            ) { _ in .replacement("Arrive at eight.") }
        },
    ]
}

@Suite("AiSelectionActions")
struct MonarchAiSelectionActionsTests {
    private typealias Tokens = MonarchAiSelectionActionsTokens

    @Test("A passage is found, trimmed and replaced by characters")
    func ranges() throws {
        let text = "Héllo 👋 world. Again."
        let range = try #require(Tokens.range(of: "👋 world", in: text))
        #expect(range == 6..<13)
        #expect(Tokens.passage(range, in: text) == "👋 world")
        #expect(Tokens.replacing(range, with: "there", in: text) == "Héllo there. Again.")
        #expect(Tokens.trimmed(5..<13, in: text) == 6..<13)
        #expect(Tokens.trimmed(5..<6, in: text) == nil)
        #expect(Tokens.range(of: "missing", in: text) == nil)
    }

    @Test("The first actions are on the bar, the rest grouped in the menu")
    func split() {
        let parts = Tokens.split(MonarchAiSelectionAction.standard, visible: 2)
        #expect(parts.bar.map(\.id) == ["explain", "improve"])
        #expect(parts.menu.map(\.group) == ["", "Tone"])
        #expect(parts.menu.last?.actions.count == 4)
        #expect(Tokens.split([], visible: 2).menu.isEmpty)
    }

    @Test("Explain only reads; the others edit")
    func kinds() {
        let actions = MonarchAiSelectionAction.standard
        #expect(actions.filter { $0.kind == .answer }.map(\.id) == ["explain"])
        #expect(actions.last?.instruction.hasPrefix("Rewrite in this tone: Executive.") == true)
    }
}
