@_spi(Experimental) import MonarchUI
import SwiftUI

struct MonarchAiCredentialSetupSection: CataloguePage {
    static let title = "AI credential setup"

    @State private var state = MonarchAiCredentialSetupState.idle

    var body: some View {
        CatalogueCaption("Connect with demo keys: demo-bot-abcdef, demo-sign-abcdef")
        MonarchAiCredentialSetup(
            "Harbour Desk",
            fields: [
                MonarchAiCredentialField(
                    id: "bot",
                    label: "Bot key",
                    pattern: "demo-bot-[a-z-]{6,}",
                    format: "Starts with demo-bot-"
                ),
                MonarchAiCredentialField(
                    id: "signing",
                    label: "Signing key",
                    pattern: "demo-sign-[a-z-]{6,}",
                    format: "Starts with demo-sign-"
                ),
            ],
            state: state,
            account: "Northfield workspace",
            onDisconnect: { state = .idle },
            onConnect: { _ in state = .connected }
        )
    }
}
