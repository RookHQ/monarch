import SwiftUI

#if canImport(UIKit)
    import UIKit
#endif

/// A text whose passages can be handed to the assistant: select one and a bar appears under the text to describe
/// a change or pick a quick action.
///
/// ```swift
/// MonarchAiSelectionActions($notice, isEditable: true) { request in
///     .replacement(try await assistant.rewrite(request.selection, request.instruction))
/// }
/// ```
///
/// The quick actions are also in the system edit menu of the selection. The passage stays marked while the
/// assistant works; the result is a suggestion to accept or reject, and an accepted change can be undone.
/// Nothing changes until the person accepts.
///
/// Accessibility: the bar is a container named "Edit selection". A suggestion is read as the words removed and
/// added; that it is ready, that it was accepted and that it was undone are announced.
@_spi(Experimental) public struct MonarchAiSelectionActions: View {
    @Binding private var text: String
    private let isEditable: Bool
    private let allowsReplacing: Bool
    private let actions: [MonarchAiSelectionAction]
    private let visibleActions: Int
    private let labels: MonarchAiSelectionActionsLabels
    private let onAccept: (@MainActor (MonarchAiSelectionChange) -> Void)?
    private let onReject: (@MainActor (MonarchAiSelectionChange) -> Void)?
    private let onRequest: @MainActor (MonarchAiSelectionRequest) async throws -> MonarchAiSelectionResult

    @Environment(\.monarchTheme) private var theme
    @Environment(\.dynamicTypeSize) private var typeSize
    @State private var selection: Range<Int>?
    @State private var phase = Phase.idle
    @State private var draft = ""
    @State private var task: Task<Void, Never>?

    private typealias Tokens = MonarchAiSelectionActionsTokens
    private var string: (String) -> String { MonarchAiSelectionActionsStrings.string }

    /// Where the request is.
    private enum Phase {
        case idle
        case working(Asked)
        case proposal(Asked, String)
        case answer(Asked, String)
        case failed(Asked, String, canRetry: Bool)
        case accepted(MonarchAiSelectionChange)
    }

    /// What was asked, about which passage.
    private struct Asked {
        let request: MonarchAiSelectionRequest
        let range: Range<Int>
    }

    /// A text with selection actions.
    ///
    /// - Parameters:
    ///   - text: The text.
    ///   - isEditable: Whether the person can also type in it.
    ///   - allowsReplacing: False for text that must not change: a suggestion can only be copied.
    ///   - actions: What to offer.
    ///   - visibleActions: How many actions are on the bar; the rest are in its menu.
    ///   - defaultSelection: A passage to start selected, for a tour or a preview.
    ///   - labels: Replacements for the built-in strings.
    ///   - onAccept: Called when the person accepts a change; the text is already updated.
    ///   - onReject: Called when the person rejects a change.
    ///   - onRequest: Asks the assistant. The task is cancelled by Stop.
    public init(
        _ text: Binding<String>,
        isEditable: Bool = false,
        allowsReplacing: Bool = true,
        actions: [MonarchAiSelectionAction] = MonarchAiSelectionAction.standard,
        visibleActions: Int = 2,
        defaultSelection: String? = nil,
        labels: MonarchAiSelectionActionsLabels = MonarchAiSelectionActionsLabels(),
        onAccept: (@MainActor (MonarchAiSelectionChange) -> Void)? = nil,
        onReject: (@MainActor (MonarchAiSelectionChange) -> Void)? = nil,
        onRequest: @escaping @MainActor (MonarchAiSelectionRequest) async throws -> MonarchAiSelectionResult
    ) {
        self._text = text
        self.isEditable = isEditable
        self.allowsReplacing = allowsReplacing
        self.actions = actions
        self.visibleActions = visibleActions
        self.labels = labels
        self.onAccept = onAccept
        self.onReject = onReject
        self.onRequest = onRequest
        self._selection = State(
            initialValue: defaultSelection.flatMap { Tokens.range(of: $0, in: text.wrappedValue) }
        )
    }

    private var isBusy: Bool {
        switch phase {
        case .idle, .accepted: false
        default: true
        }
    }

    /// The content of the view.
    public var body: some View {
        VStack(alignment: .leading, spacing: Tokens.spacing) {
            passage
            switch phase {
            case .idle:
                if selection != nil { bar }
            case .working(let asked):
                panel { working(asked) }
            case .proposal(let asked, let replacement):
                panel { proposal(asked, replacement) }
            case .answer(let asked, let answer):
                panel { answerView(asked, answer) }
            case .failed(let asked, let message, let canRetry):
                panel { failure(asked, message, canRetry: canRetry) }
            case .accepted(let change):
                accepted(change)
            }
        }
        .frame(maxWidth: .infinity, alignment: .leading)
        .onDisappear { task?.cancel() }
    }

    // MARK: Text

    private var marked: Range<Int>? {
        switch phase {
        case .idle: selection
        case .working(let asked), .proposal(let asked, _), .answer(let asked, _), .failed(let asked, _, _):
            asked.range
        case .accepted: nil
        }
    }

    @ViewBuilder private var passage: some View {
        #if canImport(UIKit)
            MonarchAiSelectionTextView(
                text: $text,
                isEditable: isEditable,
                isLocked: isBusy,
                marked: marked,
                actions: actions,
                font: UIFont.preferredFont(
                    forTextStyle: .body,
                    compatibleWith: UITraitCollection(preferredContentSizeCategory: UIContentSizeCategory(typeSize))
                ),
                textColor: UIColor(theme.colors.textDefault),
                markColor: UIColor(theme.colors.bgMuted),
                onSelect: { range in
                    let next = range.flatMap { Tokens.trimmed($0, in: text) }
                    if next != selection { selection = next }
                    if case .accepted = phase, next != nil { phase = .idle }
                },
                onAction: { run($0, instruction: $0.instruction) }
            )
        #else
            // The build host has no system text view; the passage is drawn marked.
            Text(markedText)
                .monarchTextStyle(.body)
                .foregroundStyle(theme.colors.textDefault)
                .textSelection(.enabled)
                .frame(maxWidth: .infinity, alignment: .leading)
        #endif
    }

    private var markedText: AttributedString {
        var result = AttributedString(text)
        if let marked, marked.upperBound <= result.characters.count {
            let lower = result.index(result.startIndex, offsetByCharacters: marked.lowerBound)
            let upper = result.index(result.startIndex, offsetByCharacters: marked.upperBound)
            result[lower..<upper][AttributeScopes.SwiftUIAttributes.BackgroundColorAttribute.self] =
                theme.colors.bgMuted
        }
        return result
    }

    // MARK: Bar

    private var bar: some View {
        let parts = Tokens.split(actions, visible: visibleActions)
        return panel {
            VStack(alignment: .leading, spacing: Tokens.buttonSpacing) {
                HStack(spacing: Tokens.buttonSpacing) {
                    TextField(labels.describe ?? string("describe"), text: $draft)
                        .textFieldStyle(.plain)
                        .monarchTextStyle(.body)
                        .submitLabel(.send)
                        .onSubmit(send)
                        .frame(minHeight: 44)
                        .padding(.horizontal, Tokens.barInset)
                    if !draft.isEmpty {
                        Button(action: send) {
                            MonarchIcon(systemName: Tokens.sendSymbol)
                                .foregroundStyle(theme.colors.textDefault)
                                .monarchMinimumHitTarget()
                        }
                        .buttonStyle(.plain)
                        .accessibilityLabel(labels.send ?? string("send"))
                    }
                }
                MonarchDivider()
                HStack(alignment: .top, spacing: Tokens.buttonSpacing) {
                    MonarchFlowLayout(spacing: Tokens.buttonSpacing) {
                        ForEach(parts.bar) { action in
                            Button(action.label) { run(action, instruction: action.instruction) }
                                .buttonStyle(.monarch(.ghost, size: .sm))
                        }
                        if !parts.menu.isEmpty {
                            Menu {
                                ForEach(parts.menu, id: \.group) { entry in
                                    Section(entry.group) {
                                        ForEach(entry.actions) { action in
                                            Button(action.label) { run(action, instruction: action.instruction) }
                                        }
                                    }
                                }
                            } label: {
                                MonarchIcon(systemName: Tokens.moreSymbol)
                                    .foregroundStyle(theme.colors.textDefault)
                                    .monarchMinimumHitTarget()
                            }
                            .menuStyle(.button)
                            .buttonStyle(.plain)
                            .menuIndicator(.hidden)
                            .accessibilityLabel(labels.more ?? string("more"))
                        }
                    }
                    .frame(maxWidth: .infinity, alignment: .leading)
                    Button(action: close) {
                        MonarchIcon(systemName: Tokens.closeSymbol, size: .sm)
                            .foregroundStyle(theme.colors.textMuted)
                            .monarchMinimumHitTarget()
                    }
                    .buttonStyle(.plain)
                    .accessibilityLabel(labels.dismiss ?? string("dismiss"))
                }
            }
        }
    }

    /// The raised surface the bar and its results sit on.
    private func panel<Content: View>(@ViewBuilder content: () -> Content) -> some View {
        content()
            .padding(Tokens.barInset)
            .frame(maxWidth: .infinity, alignment: .leading)
            .background(RoundedRectangle(cornerRadius: theme.radius.xl).fill(theme.colors.bgRaised))
            .overlay(RoundedRectangle(cornerRadius: theme.radius.xl).strokeBorder(theme.colors.borderDefault))
            .monarchElevation(.md, in: RoundedRectangle(cornerRadius: theme.radius.xl))
            .accessibilityElement(children: .contain)
            .accessibilityLabel(labels.label ?? string("label"))
    }

    private func working(_ asked: Asked) -> some View {
        HStack(spacing: Tokens.spacing) {
            ProgressView().controlSize(.small)
            Text(MonarchAiSelectionActionsStrings.working(asked.request.action?.label ?? string("typed")))
                .monarchTextStyle(.body)
                .foregroundStyle(theme.colors.textDefault)
                .frame(maxWidth: .infinity, alignment: .leading)
            Button(labels.stop ?? string("stop"), action: close)
                .buttonStyle(.monarch(.ghost, size: .sm))
        }
        .padding(Tokens.barInset)
    }

    @ViewBuilder private func proposal(_ asked: Asked, _ replacement: String) -> some View {
        let same = replacement == asked.request.selection
        VStack(alignment: .leading, spacing: Tokens.spacing) {
            if same {
                Text(labels.same ?? string("same"))
                    .monarchTextStyle(.body)
                    .foregroundStyle(theme.colors.textDefault)
                    .padding(Tokens.barInset)
            } else {
                Text(diff(asked.request.selection, replacement))
                    .monarchTextStyle(.body)
                    .foregroundStyle(theme.colors.textDefault)
                    .padding(Tokens.barInset)
                    .accessibilityLabel("\(labels.proposal ?? string("proposal")): \(replacement)")
            }
            MonarchFlowLayout(spacing: Tokens.buttonSpacing, justification: .trailing) {
                Button(labels.retry ?? string("retry")) { start(asked) }
                    .buttonStyle(.monarch(.ghost, size: .sm))
                if same {
                    Button(labels.dismiss ?? string("dismiss"), action: close)
                        .buttonStyle(.monarch(.ghost, size: .sm))
                } else if allowsReplacing {
                    Button(labels.reject ?? string("reject")) { reject(asked, replacement) }
                        .buttonStyle(.monarch(.ghost, size: .sm))
                    Button(labels.accept ?? string("accept")) { accept(asked, replacement) }
                        .buttonStyle(.monarch(.primary, size: .sm))
                } else {
                    Button(labels.dismiss ?? string("dismiss"), action: close)
                        .buttonStyle(.monarch(.ghost, size: .sm))
                    MonarchCopyButton(labels.copy ?? string("copy"), value: replacement, variant: .ghost, size: .sm)
                }
            }
            .frame(maxWidth: .infinity, alignment: .trailing)
        }
    }

    private func answerView(_ asked: Asked, _ answer: String) -> some View {
        VStack(alignment: .leading, spacing: Tokens.spacing) {
            Text(answer)
                .monarchTextStyle(.body)
                .foregroundStyle(theme.colors.textDefault)
                .textSelection(.enabled)
                .padding(Tokens.barInset)
            MonarchFlowLayout(spacing: Tokens.buttonSpacing, justification: .trailing) {
                MonarchCopyButton(labels.copy ?? string("copy"), value: answer, variant: .ghost, size: .sm)
                Button(labels.done ?? string("done"), action: close)
                    .buttonStyle(.monarch(.secondary, size: .sm))
            }
            .frame(maxWidth: .infinity, alignment: .trailing)
        }
    }

    private func failure(_ asked: Asked, _ message: String, canRetry: Bool) -> some View {
        VStack(alignment: .leading, spacing: Tokens.spacing) {
            HStack(alignment: .firstTextBaseline, spacing: Tokens.barInset) {
                MonarchIcon(systemName: Tokens.failedSymbol, size: .sm)
                    .foregroundStyle(theme.colors.dangerStrong)
                Text(message)
                    .monarchTextStyle(.body)
                    .foregroundStyle(theme.colors.textDefault)
            }
            .padding(Tokens.barInset)
            .accessibilityElement(children: .combine)
            MonarchFlowLayout(spacing: Tokens.buttonSpacing, justification: .trailing) {
                Button(labels.dismiss ?? string("dismiss"), action: close)
                    .buttonStyle(.monarch(.ghost, size: .sm))
                if canRetry {
                    Button(labels.retry ?? string("retry")) { start(asked) }
                        .buttonStyle(.monarch(.secondary, size: .sm))
                }
            }
            .frame(maxWidth: .infinity, alignment: .trailing)
        }
    }

    private func accepted(_ change: MonarchAiSelectionChange) -> some View {
        HStack(spacing: Tokens.barInset) {
            MonarchIcon(systemName: Tokens.doneSymbol, size: .sm)
                .foregroundStyle(theme.colors.successStrong)
            Text(labels.accepted ?? string("accepted"))
                .monarchTextStyle(.body)
                .foregroundStyle(theme.colors.textDefault)
                .frame(maxWidth: .infinity, alignment: .leading)
            // Undo only while the text is still what Accept made it.
            if text == change.after {
                Button(labels.undo ?? string("undo")) {
                    text = change.before
                    phase = .idle
                    post(string("undone"))
                }
                .buttonStyle(.monarch(.ghost, size: .sm))
            }
        }
    }

    private func diff(_ before: String, _ after: String) -> AttributedString {
        var result = AttributedString()
        for segment in MonarchAiEditProposalDiff.words(before, after) {
            var piece = AttributedString(segment.text)
            switch segment.kind {
            case .equal: break
            case .delete:
                piece[AttributeScopes.SwiftUIAttributes.ForegroundColorAttribute.self] = theme.colors.dangerStrong
                piece[AttributeScopes.SwiftUIAttributes.StrikethroughStyleAttribute.self] = .single
            case .insert:
                piece[AttributeScopes.SwiftUIAttributes.ForegroundColorAttribute.self] = theme.colors.successStrong
                piece[AttributeScopes.SwiftUIAttributes.UnderlineStyleAttribute.self] = .single
            }
            result += piece
        }
        return result
    }

    // MARK: Requests

    private func send() {
        let instruction = draft.trimmingCharacters(in: .whitespacesAndNewlines)
        if !instruction.isEmpty { run(nil, instruction: instruction) }
    }

    private func run(_ action: MonarchAiSelectionAction?, instruction: String) {
        guard let range = selection else { return }
        let request = MonarchAiSelectionRequest(
            selection: Tokens.passage(range, in: text),
            text: text,
            instruction: instruction,
            action: action
        )
        start(Asked(request: request, range: range))
    }

    private func start(_ asked: Asked) {
        task?.cancel()
        phase = .working(asked)
        let request = asked.request
        task = Task { @MainActor in
            do {
                let result = try await onRequest(request)
                if Task.isCancelled { return }
                if text != request.text {
                    phase = .failed(asked, labels.changed ?? string("changed"), canRetry: false)
                } else {
                    switch result {
                    case .replacement(let replacement): phase = .proposal(asked, replacement)
                    case .answer(let answer): phase = .answer(asked, answer)
                    }
                    post(string("announceReady"))
                }
            } catch {
                if Task.isCancelled { return }
                phase = .failed(asked, labels.failed ?? string("failed"), canRetry: true)
                post(labels.failed ?? string("failed"))
            }
        }
    }

    private func close() {
        task?.cancel()
        phase = .idle
        draft = ""
    }

    private func change(_ asked: Asked, _ replacement: String) -> MonarchAiSelectionChange {
        MonarchAiSelectionChange(
            selection: asked.request.selection,
            replacement: replacement,
            before: asked.request.text,
            after: Tokens.replacing(asked.range, with: replacement, in: asked.request.text)
        )
    }

    private func accept(_ asked: Asked, _ replacement: String) {
        guard text == asked.request.text else {
            phase = .failed(asked, labels.changed ?? string("changed"), canRetry: false)
            return
        }
        let change = change(asked, replacement)
        text = change.after
        selection = nil
        draft = ""
        phase = .accepted(change)
        onAccept?(change)
        post(labels.accepted ?? string("accepted"))
    }

    private func reject(_ asked: Asked, _ replacement: String) {
        onReject?(change(asked, replacement))
        close()
    }

    private func post(_ message: String) {
        AccessibilityNotification.Announcement(message).post()
    }
}

#if DEBUG
    #Preview("MonarchAiSelectionActions") {
        let text =
            "The spring market moves to the old town hall this year. Volunteers should arrive at eight in the morning so that there is enough time to set up the tables before the first visitors arrive at nine."
        MonarchPreviewMatrix {
            MonarchAiSelectionActions(
                .constant(text),
                isEditable: true,
                defaultSelection:
                    "Volunteers should arrive at eight in the morning so that there is enough time to set up the tables before the first visitors arrive at nine."
            ) { _ in
                .replacement("Volunteers arrive at eight to set up the tables. Visitors arrive at nine.")
            }
        }
    }
#endif
