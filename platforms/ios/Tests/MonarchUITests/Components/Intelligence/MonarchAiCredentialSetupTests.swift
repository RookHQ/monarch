import Foundation
import SwiftUI
import Testing

@_spi(Experimental) @testable import MonarchUI

enum MonarchAiCredentialSetupFixtures: ComponentFixtures {
    static let id = "ai-credential-setup"

    static let fields = [
        MonarchAiCredentialField(
            id: "bot",
            label: "Bot key",
            pattern: "demo-bot-[a-z-]{6,}",
            format: "Starts with demo-bot-",
            place: .init(label: "Apps and bots", url: URL(string: "https://example.com/apps") ?? URL(filePath: "/"))
        ),
        MonarchAiCredentialField(
            id: "signing",
            label: "Signing key",
            pattern: "demo-sign-[a-z-]{6,}",
            format: "Starts with demo-sign-",
            place: .init(label: "Basic details", url: URL(string: "https://example.com/details") ?? URL(filePath: "/"))
        ),
    ]

    @MainActor static func card(
        _ state: MonarchAiCredentialSetupState,
        fieldErrors: [String: String] = [:]
    ) -> MonarchAiCredentialSetup {
        MonarchAiCredentialSetup(
            "Harbour Desk",
            fields: fields,
            state: state,
            url: URL(string: "https://example.com"),
            fieldErrors: fieldErrors,
            account: "Northfield workspace",
            onDisconnect: {},
            onConnect: { _ in }
        )
    }

    static let fixtures: [Fixture] = [
        Fixture("empty") { card(.idle) },
        Fixture("refused") { card(.failed, fieldErrors: ["signing": "This key belongs to another app."]) },
        Fixture("checking") { card(.verifying) },
        Fixture("connected") { card(.connected) },
    ]
}

@Suite("AiCredentialSetup")
struct MonarchAiCredentialSetupTests {
    private typealias Tokens = MonarchAiCredentialSetupTokens
    private let fields = MonarchAiCredentialSetupFixtures.fields

    @Test("Keys are recognised in any order, from lines, names and JSON")
    func recognise() {
        let both = ["bot": "demo-bot-abcdef", "signing": "demo-sign-ghijkl"]
        for text in [
            "demo-sign-ghijkl\ndemo-bot-abcdef",
            "BOT_KEY=demo-bot-abcdef\nSIGNING_KEY=\"demo-sign-ghijkl\"",
            "{\"bot\": \"demo-bot-abcdef\", \"signing\": \"demo-sign-ghijkl\"}",
        ] {
            #expect(MonarchAiCredentialField.credentials(in: text, fields: fields) == both)
        }
        #expect(MonarchAiCredentialField.credentials(in: "hello there", fields: fields).isEmpty)
        #expect(fields[0].matches("demo-bot-abcdef and more") == false)
    }

    @Test("A key pasted into the wrong field moves; typing moves nothing")
    func pasted() {
        let moved = Tokens.changed("signing", to: "demo-bot-abcdef", from: [:], fields: fields)
        #expect(moved.values["bot"] == "demo-bot-abcdef")
        #expect(moved.values["signing"] == "")
        #expect(moved.moved == ["bot"])
        let typed = Tokens.changed("signing", to: "d", from: [:], fields: fields)
        #expect(typed.values == ["signing": "d"])
        let own = Tokens.changed("bot", to: "demo-bot-abcdef", from: [:], fields: fields)
        #expect(own.moved.isEmpty)
        #expect(own.values["bot"] == "demo-bot-abcdef")
    }

    @Test("Empty required keys and wrong formats stop a connection")
    func problems() {
        #expect(Tokens.problems([:], fields: fields) == ["bot", "signing"])
        #expect(Tokens.problems(["bot": " demo-bot-abcdef ", "signing": "nope"], fields: fields) == ["signing"])
        #expect(
            Tokens.values(["bot": " demo-bot-abcdef ", "signing": " "], fields: fields) == ["bot": "demo-bot-abcdef"]
        )
    }
}
