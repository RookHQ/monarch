import Foundation
import SwiftUI
import Testing

@_spi(Experimental) @testable import MonarchUI

enum MonarchAiFineTuneFixtures: ComponentFixtures {
    static let id = "ai-fine-tune"

    static let sections = [
        MonarchAiFineTuneSection(
            id: "layout",
            title: "Layout",
            fields: [
                MonarchAiFineTuneField(
                    id: "direction",
                    label: "Direction",
                    kind: .choice([
                        MonarchAiFineTuneOption("row", label: "Row", systemImage: "rectangle.split.2x1"),
                        MonarchAiFineTuneOption("column", label: "Column", systemImage: "rectangle.split.1x2"),
                    ])
                ),
                MonarchAiFineTuneField(
                    id: "padding",
                    label: "Padding",
                    kind: .number(range: 0...48, step: 4, unit: "px")
                ),
                MonarchAiFineTuneField(id: "radius", label: "Radius", kind: .number(range: 0...32, unit: "px")),
            ]
        ),
        MonarchAiFineTuneSection(
            id: "content",
            title: "Content",
            fields: [
                MonarchAiFineTuneField(id: "heading", label: "Heading", kind: .text(maxLength: 40)),
                MonarchAiFineTuneField(
                    id: "fill",
                    label: "Fill",
                    kind: .color([
                        MonarchAiFineTuneOption("surface", label: "Surface", color: .white),
                        MonarchAiFineTuneOption("subtle", label: "Subtle", color: .gray),
                    ])
                ),
                MonarchAiFineTuneField(id: "outline", label: "Outline", kind: .toggle),
            ]
        ),
    ]

    static let values: [String: MonarchAiFineTuneValue] = [
        "direction": .text("row"), "padding": .number(16), "radius": .number(8),
        "heading": .text("Office closed Friday"), "fill": .text("surface"), "outline": .flag(true),
    ]

    static let proposal = MonarchAiFineTuneProposal(
        id: "softer",
        note: "Rounder corners, more room and a quieter fill.",
        values: ["padding": .number(24), "radius": .number(20), "fill": .text("subtle")]
    )

    static let fixtures: [Fixture] = [
        Fixture("adjust and ask") {
            MonarchAiFineTune(.constant(values), sections: sections, title: "Notice", onAsk: { _ in })
        },
        Fixture("suggested changes") {
            MonarchAiFineTune(.constant(values), sections: sections, title: "Notice", proposal: proposal)
        },
        Fixture("working") {
            MonarchAiFineTune(.constant(values), sections: sections, isAsking: true, onAsk: { _ in })
        },
    ]
}

@Suite("AiFineTune")
struct MonarchAiFineTuneTests {
    private typealias Tokens = MonarchAiFineTuneTokens
    private let sections = MonarchAiFineTuneFixtures.sections
    private let values = MonarchAiFineTuneFixtures.values
    private let proposal = MonarchAiFineTuneFixtures.proposal

    @Test("Only undecided suggestions that differ are pending, in shown order")
    func pending() {
        #expect(
            Tokens.pending(proposal, sections: sections, values: values, decided: []) == ["padding", "radius", "fill"]
        )
        #expect(
            Tokens.pending(proposal, sections: sections, values: values, decided: ["radius"]) == ["padding", "fill"]
        )
        var same = values
        same["padding"] = .number(24)
        #expect(!Tokens.pending(proposal, sections: sections, values: same, decided: []).contains("padding"))
        #expect(Tokens.pending(nil, sections: sections, values: values, decided: []).isEmpty)
    }

    @Test("Dragging steps and stays in range")
    func drag() {
        #expect(Tokens.dragged(from: 16, by: 8, step: 4, range: 0...48) == 24)
        #expect(Tokens.dragged(from: 16, by: -100, step: 4, range: 0...48) == 0)
        #expect(Tokens.dragged(from: 16, by: 1, step: 4, range: nil) == 16)
    }

    @Test("Values read with their unit or option name, and typed numbers parse")
    func words() {
        let fields = sections.flatMap(\.fields)
        let read = { (id: String, value: MonarchAiFineTuneValue) in
            Tokens.text(value, field: fields.first { $0.id == id }!, on: "On", off: "Off", empty: "Empty")
        }
        #expect(read("padding", .number(16)) == "16 px")
        #expect(read("fill", .text("subtle")) == "Subtle")
        #expect(read("outline", .flag(false)) == "Off")
        #expect(read("heading", .text("")) == "Empty")
        #expect(Tokens.parse("2,5", locale: Locale(identifier: "de_DE")) == 2.5)
        #expect(Tokens.parse("abc") == nil)
    }
}
