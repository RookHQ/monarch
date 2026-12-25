import SwiftUI
import UniformTypeIdentifiers

/// Connects a service by its keys: paste them in any order, one at a time or all at once, and each is recognised
/// by its pattern and placed in the right field.
///
/// ```swift
/// MonarchAiCredentialSetup("Harbour Desk", fields: fields, state: state) { values in connect(values) }
/// ```
///
/// Keys are masked with a button to show them. They live only in the fields while the card is on screen: they are
/// not saved, restored, logged or announced. They are checked for format, with plain help and a link to where each
/// is found. The card covers checking, refused, connected, replacing and disconnecting.
///
/// Accessibility: each key is a secure field named by its label. What was recognised and what is wrong is
/// announced by the name of the key, never by its value.
@_spi(Experimental) public struct MonarchAiCredentialSetup: View {
    private let service: String
    private let systemImage: String?
    private let url: URL?
    private let fields: [MonarchAiCredentialField]
    private let state: MonarchAiCredentialSetupState
    private let errorMessage: String?
    private let fieldErrors: [String: String]
    private let account: String?
    private let labels: MonarchAiCredentialSetupLabels
    private let onDisconnect: (@MainActor () -> Void)?
    private let onCancel: (@MainActor () -> Void)?
    private let onConnect: @MainActor ([String: String]) -> Void

    @Environment(\.monarchTheme) private var theme
    @State private var entered: [String: String] = [:]
    @State private var shown: Set<String> = []
    @State private var moved: Set<String> = []
    @State private var notes: [String: String] = [:]
    @State private var nothingFound = false
    @State private var isReplacing = false
    @State private var asksToDisconnect = false

    private typealias Tokens = MonarchAiCredentialSetupTokens
    private typealias Strings = MonarchAiCredentialSetupStrings

    /// A setup card.
    ///
    /// - Parameters:
    ///   - service: The name of the service.
    ///   - fields: The keys it needs.
    ///   - state: Where the connection stands.
    ///   - systemImage: The service's mark. Decorative: the name is always written.
    ///   - url: The service's own site.
    ///   - errorMessage: Why it failed, in plain words. Never include a key.
    ///   - fieldErrors: What is wrong with single keys, when the service says so.
    ///   - account: What it is connected to.
    ///   - labels: Replacements for the built-in strings.
    ///   - onDisconnect: Removes the connection. Shows Disconnect, which asks first.
    ///   - onCancel: Called when the person leaves Replace keys.
    ///   - onConnect: The keys by field id. Send them over HTTPS to your server and keep them nowhere else.
    public init(
        _ service: String,
        fields: [MonarchAiCredentialField],
        state: MonarchAiCredentialSetupState = .idle,
        systemImage: String? = nil,
        url: URL? = nil,
        errorMessage: String? = nil,
        fieldErrors: [String: String] = [:],
        account: String? = nil,
        labels: MonarchAiCredentialSetupLabels = MonarchAiCredentialSetupLabels(),
        onDisconnect: (@MainActor () -> Void)? = nil,
        onCancel: (@MainActor () -> Void)? = nil,
        onConnect: @escaping @MainActor ([String: String]) -> Void
    ) {
        self.service = service
        self.fields = fields
        self.state = state
        self.systemImage = systemImage
        self.url = url
        self.errorMessage = errorMessage
        self.fieldErrors = fieldErrors
        self.account = account
        self.labels = labels
        self.onDisconnect = onDisconnect
        self.onCancel = onCancel
        self.onConnect = onConnect
    }

    private var isSaved: Bool { state == .connected && !isReplacing }

    private var title: String {
        isSaved ? service : labels.title?(service) ?? Strings.string("title", service)
    }

    /// The content of the view.
    public var body: some View {
        MonarchCard {
            VStack(alignment: .leading, spacing: Tokens.spacing) {
                header
                if isSaved { saved } else { form }
            }
            .frame(maxWidth: .infinity, alignment: .leading)
        }
        .accessibilityElement(children: .contain)
        .accessibilityLabel(title)
        .onChange(of: state) { _, now in
            // Nothing is kept once the keys are accepted.
            if now == .connected {
                forget()
                isReplacing = false
                post(labels.connected ?? Strings.string("connected"))
            }
            if now == .failed { post(failure) }
        }
        .onDisappear(perform: forget)
    }

    private var header: some View {
        VStack(alignment: .leading, spacing: Tokens.tightSpacing) {
            HStack(spacing: Tokens.tightSpacing) {
                MonarchIcon(systemName: systemImage ?? Tokens.serviceSymbol)
                    .foregroundStyle(theme.colors.textDefault)
                    .accessibilityHidden(true)
                Text(title)
                    .monarchTextStyle(.subheading)
                    .foregroundStyle(theme.colors.textDefault)
                    .accessibilityAddTraits(.isHeader)
            }
            if isSaved {
                HStack(spacing: Tokens.tightSpacing) {
                    MonarchIcon(systemName: Tokens.connectedSymbol, size: .sm)
                        .foregroundStyle(theme.colors.successStrong)
                    Text(labels.connected ?? Strings.string("connected"))
                        .monarchTextStyle(.body)
                        .foregroundStyle(theme.colors.textDefault)
                }
                .accessibilityElement(children: .combine)
                if let account {
                    Text(account).monarchTextStyle(.body).foregroundStyle(theme.colors.textMuted)
                }
            } else if let url {
                Link(labels.open?(service) ?? Strings.string("open", service), destination: url)
                    .monarchTextStyle(.label)
                    .foregroundStyle(theme.colors.textMuted)
                    .underline()
                    .frame(minHeight: 44)
            }
        }
    }

    // MARK: Entering

    private var failure: String {
        errorMessage ?? labels.failed?(service) ?? Strings.string("failed", service)
    }

    private var form: some View {
        VStack(alignment: .leading, spacing: Tokens.spacing) {
            ForEach(fields) { field in
                key(field)
            }
            if nothingFound {
                note(Strings.string("noneRecognised"), isError: true)
            }
            if state == .failed {
                note(failure, isError: true)
            }
            MonarchFlowLayout(spacing: Tokens.tightSpacing, justification: .spaceBetween) {
                PasteButton(payloadType: String.self) { strings in
                    let text = strings.joined(separator: "\n")
                    Task { @MainActor in paste(text) }
                }
                .disabled(state == .verifying)
                HStack(spacing: Tokens.tightSpacing) {
                    if isReplacing {
                        Button(labels.cancel ?? Strings.string("cancel")) {
                            isReplacing = false
                            forget()
                            onCancel?()
                        }
                        .buttonStyle(.monarch(.ghost, size: .sm))
                    }
                    MonarchButton(
                        state == .verifying
                            ? labels.verifying ?? Strings.string("verifying")
                            : labels.connect ?? Strings.string("connect"),
                        variant: .primary,
                        size: .sm,
                        isLoading: state == .verifying,
                        action: connect
                    )
                }
            }
            .frame(maxWidth: .infinity)
        }
    }

    private func key(_ field: MonarchAiCredentialField) -> some View {
        let value = entered[field.id] ?? ""
        let error = fieldErrors[field.id] ?? notes[field.id]
        let isShown = shown.contains(field.id)
        let text = Binding(
            get: { entered[field.id] ?? "" },
            set: { change(field.id, to: $0) }
        )
        return VStack(alignment: .leading, spacing: Tokens.tightSpacing) {
            MonarchFlowLayout(spacing: Tokens.tightSpacing, justification: .spaceBetween) {
                HStack(spacing: Tokens.tightSpacing) {
                    Text(field.label)
                        .monarchTextStyle(.label)
                        .foregroundStyle(theme.colors.textDefault)
                    if field.isOptional {
                        Text(labels.optional ?? Strings.string("optional"))
                            .monarchTextStyle(.caption)
                            .foregroundStyle(theme.colors.textMuted)
                    }
                }
                .accessibilityHidden(true)
                if let place = field.place {
                    Link(place.label, destination: place.url)
                        .monarchTextStyle(.caption)
                        .foregroundStyle(theme.colors.textMuted)
                        .underline()
                        .accessibilityLabel(Strings.place(field.label.localizedLowercase, place.label))
                }
            }
            .frame(maxWidth: .infinity)
            HStack(spacing: Tokens.tightSpacing) {
                Group {
                    if isShown {
                        TextField(field.label, text: text, prompt: field.format.map { Text($0) })
                    } else {
                        SecureField(field.label, text: text, prompt: field.format.map { Text($0) })
                    }
                }
                .textFieldStyle(.plain)
                .monarchTextStyle(.body)
                .autocorrectionDisabled()
                #if os(iOS)
                    .textInputAutocapitalization(.never)
                    .textContentType(.password)
                #endif
                .privacySensitive()
                .disabled(state == .verifying)
                .frame(minHeight: 44)
                Button {
                    if isShown { shown.remove(field.id) } else { shown.insert(field.id) }
                } label: {
                    MonarchIcon(systemName: isShown ? Tokens.hideSymbol : Tokens.showSymbol)
                        .foregroundStyle(theme.colors.textMuted)
                        .monarchMinimumHitTarget()
                }
                .buttonStyle(.plain)
                .accessibilityLabel(Strings.string(isShown ? "hide" : "show", field.label.localizedLowercase))
            }
            .padding(.leading, Tokens.spacing)
            .background(RoundedRectangle(cornerRadius: theme.radius.field).fill(theme.colors.bgSurface))
            .overlay(
                RoundedRectangle(cornerRadius: theme.radius.field)
                    .strokeBorder(error != nil ? theme.colors.dangerStrong : theme.colors.borderStrong)
            )
            if let error {
                note(error, isError: true)
            } else if moved.contains(field.id) {
                note(Strings.string("moved", field.label.localizedLowercase), isError: false)
            } else if field.matches(value) == true {
                note(Strings.string("valid"), isError: false)
            }
        }
    }

    private func note(_ text: String, isError: Bool) -> some View {
        HStack(alignment: .firstTextBaseline, spacing: Tokens.tightSpacing) {
            MonarchIcon(systemName: isError ? Tokens.errorSymbol : Tokens.connectedSymbol, size: .sm)
                .foregroundStyle(isError ? theme.colors.dangerStrong : theme.colors.successStrong)
            Text(text)
                .monarchTextStyle(.caption)
                .foregroundStyle(theme.colors.textDefault)
        }
        .accessibilityElement(children: .combine)
    }

    // MARK: Connected

    private var saved: some View {
        VStack(alignment: .leading, spacing: 0) {
            ForEach(fields) { field in
                MonarchDivider()
                HStack {
                    Text(field.label).monarchTextStyle(.body).foregroundStyle(theme.colors.textDefault)
                    Spacer()
                    Text(labels.saved ?? Strings.string("saved"))
                        .monarchTextStyle(.body)
                        .foregroundStyle(theme.colors.textMuted)
                }
                .padding(.vertical, Tokens.tightSpacing)
                .accessibilityElement(children: .combine)
            }
            MonarchDivider()
            MonarchFlowLayout(spacing: Tokens.tightSpacing, justification: .spaceBetween) {
                if onDisconnect != nil {
                    Button(labels.disconnect ?? Strings.string("disconnect")) { asksToDisconnect = true }
                        .buttonStyle(.monarch(.ghost, size: .sm))
                        .confirmationDialog(
                            Strings.string("disconnectTitle", service),
                            isPresented: $asksToDisconnect,
                            titleVisibility: .visible
                        ) {
                            Button(labels.disconnect ?? Strings.string("disconnect"), role: .destructive) {
                                onDisconnect?()
                            }
                        } message: {
                            Text(Strings.string("disconnectDescription"))
                        }
                }
                Button(labels.replace ?? Strings.string("replace")) { isReplacing = true }
                    .buttonStyle(.monarch(.secondary, size: .sm))
            }
            .frame(maxWidth: .infinity)
            .padding(.top, Tokens.spacing)
        }
    }

    // MARK: Actions

    private func forget() {
        entered = [:]
        shown = []
        moved = []
        notes = [:]
        nothingFound = false
    }

    private func change(_ id: String, to value: String) {
        nothingFound = false
        let result = Tokens.changed(id, to: value, from: entered, fields: fields)
        entered = result.values
        moved.remove(id)
        moved.formUnion(result.moved)
        for key in result.moved.union([id]) { notes[key] = nil }
        if !result.moved.isEmpty { announce(result.moved) }
    }

    private func paste(_ text: String) {
        let filled = Set(entered.filter { !$0.value.isEmpty }.keys)
        let found = MonarchAiCredentialField.credentials(in: text, fields: fields, filled: filled)
        nothingFound = found.isEmpty
        if found.isEmpty {
            post(Strings.string("noneRecognised"))
            return
        }
        for (key, value) in found {
            entered[key] = value
            notes[key] = nil
        }
        moved = found.count > 1 ? Set(found.keys) : []
        announce(Set(found.keys))
    }

    private func announce(_ ids: Set<String>) {
        let names = fields.filter { ids.contains($0.id) }.map(\.label)
        post(Strings.string("recognised", names.joined(separator: ", ")))
    }

    private func connect() {
        let problems = Tokens.problems(entered, fields: fields)
        notes = [:]
        guard problems.isEmpty else {
            for field in fields where problems.contains(field.id) {
                let empty = (entered[field.id] ?? "").trimmingCharacters(in: .whitespacesAndNewlines).isEmpty
                notes[field.id] =
                    empty
                    ? Strings.string("missing", field.label.localizedLowercase)
                    : Strings.invalid(field.label.localizedLowercase, format: field.format)
            }
            post(fields.compactMap { notes[$0.id] }.first ?? "")
            return
        }
        onConnect(Tokens.values(entered, fields: fields))
    }

    private func post(_ text: String) {
        AccessibilityNotification.Announcement(text).post()
    }
}

#if DEBUG
    #Preview("MonarchAiCredentialSetup") {
        MonarchPreviewMatrix {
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
                onConnect: { _ in }
            )
        }
    }
#endif
