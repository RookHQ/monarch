import SwiftUI

/// An automation written as one sentence.
///
/// ```swift
/// MonarchAiAutomationSentence($automation, catalog: catalog) { enabled, automation in
///     try await save(automation)
/// }
/// ```
///
/// Typing suggests triggers, conditions and actions; every part becomes a tag that opens to change it, and what
/// is missing is marked in the sentence. The steps are listed once something is written, it can be tested before
/// it is turned on, and it reads and changes the same ``MonarchAiAutomation`` as ``MonarchAiFlow``.
///
/// Accessibility: the card is a container named by its title. A tag reads its words and, when it needs one,
/// "missing"; it is a menu or a button. Additions, removals, what is still missing and the result of a test are
/// announced. Undo is a VoiceOver action on the sentence, and Command-Z on a hardware keyboard.
@_spi(Experimental) public struct MonarchAiAutomationSentence: View {
    @Binding private var value: MonarchAiAutomation
    private let catalog: MonarchAiAutomationCatalog
    private let title: String?
    private let isReadOnly: Bool
    private let createId: (@MainActor () -> String)?
    private let words: MonarchAiAutomationWords
    private let labels: MonarchAiAutomationSentenceLabels
    private let onTest: (@MainActor (MonarchAiAutomation) async -> MonarchAiAutomationTestResult)?
    private let onEnabledChange: (@MainActor (Bool, MonarchAiAutomation) async throws -> Void)?

    @Environment(\.monarchTheme) private var theme
    @State private var query = ""
    @State private var tail: MonarchAiAutomationSentenceTokens.Tail?
    @State private var history: [MonarchAiAutomation] = []
    @State private var editing: Editing?
    @State private var draft = ""
    @State private var testing: Task<Void, Never>?
    @State private var result: MonarchAiAutomationTestResult?
    @State private var isSaving = false
    @State private var saveFailed = false
    @State private var asked = false
    @FocusState private var isWriting: Bool

    private typealias Tokens = MonarchAiAutomationSentenceTokens
    private typealias Strings = MonarchAiAutomationSentenceStrings

    /// The part being changed in a sheet.
    private struct Editing: Identifiable {
        let tag: MonarchAiAutomationSentenceTokens.Tag
        var id: String { tag.key }
    }

    /// A sentence.
    ///
    /// - Parameters:
    ///   - value: The automation.
    ///   - catalog: The triggers, actions and condition fields the app offers.
    ///   - title: The title of the card, such as the automation's name. "New automation" by default.
    ///   - isReadOnly: Shows the sentence without any way to change it.
    ///   - words: Replacements for the names of comparisons and the joining words.
    ///   - labels: Replacements for the built-in strings.
    ///   - onEnabledChange: Turns the automation on or off. Shows the button. A thrown error leaves it as it was.
    ///   - onTest: Tries the automation without turning it on. Shows "Test". The task is cancelled by Stop.
    ///   - createId: Makes the id of a new step.
    public init(
        _ value: Binding<MonarchAiAutomation>,
        catalog: MonarchAiAutomationCatalog,
        title: String? = nil,
        isReadOnly: Bool = false,
        words: MonarchAiAutomationWords = MonarchAiAutomationWords(),
        labels: MonarchAiAutomationSentenceLabels = MonarchAiAutomationSentenceLabels(),
        onEnabledChange: (@MainActor (Bool, MonarchAiAutomation) async throws -> Void)? = nil,
        onTest: (@MainActor (MonarchAiAutomation) async -> MonarchAiAutomationTestResult)? = nil,
        createId: (@MainActor () -> String)? = nil
    ) {
        self._value = value
        self.catalog = catalog
        self.title = title
        self.isReadOnly = isReadOnly
        self.createId = createId
        self.words = words
        self.labels = labels
        self.onTest = onTest
        self.onEnabledChange = onEnabledChange
    }

    private var sentenceWords: Tokens.Words {
        Tokens.Words(
            when: labels.when ?? Strings.string("when"),
            ifWord: labels.ifWord ?? Strings.string("if"),
            next: labels.next ?? Strings.string("then"),
            otherwise: labels.otherwise ?? Strings.string("otherwise"),
            either: labels.either ?? Strings.string("either"),
            something: Strings.string("something"),
            nothing: Strings.string("nothing"),
            anyCase: Strings.string("anyCase"),
            unknown: Strings.string("unknown")
        )
    }

    private var pieces: [Tokens.Piece] {
        Tokens.pieces(
            value,
            catalog: catalog,
            words: sentenceWords,
            automation: words,
            tail: tail,
            isReadOnly: isReadOnly
        )
    }

    private var problems: [MonarchAiAutomationProblem] { value.problems(catalog: catalog) }

    /// The content of the view.
    public var body: some View {
        let pieces = pieces
        let rows = Tokens.rows(
            value,
            catalog: catalog,
            pieces: pieces,
            yes: Strings.string("yes"),
            otherwise: Strings.string("otherwiseBranch")
        )
        let title = self.title ?? labels.title ?? Strings.string("title")
        return MonarchCard {
            VStack(alignment: .leading, spacing: Tokens.spacing) {
                Text(title)
                    .monarchTextStyle(.label)
                    .foregroundStyle(theme.colors.textMuted)
                    .accessibilityAddTraits(.isHeader)
                sentence(pieces)
                if !isReadOnly, isWriting || !query.isEmpty {
                    suggestionList
                }
                if !rows.isEmpty {
                    MonarchDivider()
                    summary(rows)
                }
                if !isReadOnly, onTest != nil || onEnabledChange != nil {
                    MonarchDivider()
                    footer(pieces)
                }
            }
            .frame(maxWidth: .infinity, alignment: .leading)
        }
        .monarchCardOverride(.aiBorder)
        .accessibilityElement(children: .contain)
        .accessibilityLabel(title)
        .sheet(item: $editing) { item in
            editor(item.tag)
                .presentationDetents([.medium, .large])
        }
        .background {
            // Command-Z on a hardware keyboard.
            Button(Strings.string("undo"), action: undo)
                .keyboardShortcut("z", modifiers: .command)
                .disabled(history.isEmpty || isReadOnly)
                .opacity(0)
                .accessibilityHidden(true)
        }
        .onDisappear { testing?.cancel() }
    }

    // MARK: Sentence

    private func sentence(_ pieces: [Tokens.Piece]) -> some View {
        MonarchFlowLayout(spacing: Tokens.wordSpacing, rowSpacing: Tokens.lineSpacing) {
            ForEach(Array(pieces.enumerated()), id: \.offset) { _, piece in
                switch piece {
                case .word(let word):
                    Text(word)
                        .monarchTextStyle(.body)
                        .foregroundStyle(theme.colors.textMuted)
                        .frame(minHeight: Tokens.tagHeight)
                case .tag(let tag, let mark):
                    HStack(spacing: 0) {
                        tagView(tag)
                        if !mark.isEmpty {
                            Text(mark)
                                .monarchTextStyle(.body)
                                .foregroundStyle(theme.colors.textMuted)
                        }
                    }
                }
            }
            if !isReadOnly {
                TextField(placeholder, text: $query)
                    .textFieldStyle(.plain)
                    .monarchTextStyle(.body)
                    .foregroundStyle(theme.colors.textDefault)
                    .focused($isWriting)
                    .submitLabel(.return)
                    .onSubmit {
                        if !Tokens.query(query, skip: Strings.skip).isEmpty, let first = suggestions().first {
                            first.pick()
                            isWriting = true
                        }
                    }
                    .frame(minWidth: 160, minHeight: 44)
                    .accessibilityLabel(Strings.string("write"))
            }
        }
        .accessibilityElement(children: .contain)
        .accessibilityLabel(Strings.string("sentence"))
        .accessibilityAction(named: Strings.string("undo"), undo)
    }

    private var placeholder: String {
        guard value.trigger != nil else { return labels.start ?? Strings.string("start") }
        return Strings.string(value.steps.isEmpty ? "act" : "more")
    }

    private func tagLabel(_ tag: Tokens.Tag) -> some View {
        HStack(spacing: Tokens.wordSpacing) {
            if tag.isMissing {
                MonarchIcon(systemName: Tokens.missingSymbol, size: .sm)
                    .foregroundStyle(theme.colors.warningStrong)
            }
            Text(tag.text)
                .monarchTextStyle(tag.isMissing || tag.isQuiet ? .body : .bodyStrong)
                .foregroundStyle(tag.isMissing || tag.isQuiet ? theme.colors.textMuted : theme.colors.textDefault)
                .multilineTextAlignment(.leading)
        }
        .padding(.horizontal, Tokens.tagInset)
        .frame(minHeight: Tokens.tagHeight)
        .background(RoundedRectangle(cornerRadius: theme.radius.md).fill(theme.colors.bgMuted))
        .accessibilityElement(children: .combine)
        .accessibilityValue(tag.isMissing ? Strings.string("missingTag") : "")
    }

    @ViewBuilder private func tagView(_ tag: Tokens.Tag) -> some View {
        if isReadOnly {
            tagLabel(tag)
        } else if let paramId = tag.paramId, let param = param(tag.stepId, paramId), let options = param.options {
            Menu {
                Section(param.label) {
                    ForEach(options) { option in
                        Button {
                            setParam(tag.stepId, paramId, .text(option.value))
                        } label: {
                            // The chosen one carries the menu’s checkmark.
                            if values(tag.stepId)[paramId]?.stored == option.value {
                                Label(option.label, systemImage: "checkmark")
                            } else {
                                Text(option.label)
                            }
                        }
                    }
                }
                if values(tag.stepId)[paramId] != nil {
                    Button(Strings.string("remove"), role: .destructive) { remove(tag) }
                }
            } label: {
                tagLabel(tag)
            }
            .menuStyle(.button)
            .buttonStyle(.plain)
            .menuIndicator(.hidden)
        } else if tag.paramId == nil, let step = plain(tag.stepId) {
            // A trigger or an action: choose another in the same place, or take it out.
            Menu {
                ForEach(step.blocks) { block in
                    Button(block.phrase ?? block.label) { swap(tag.stepId, to: block) }
                }
                Divider()
                Button(Strings.string("remove"), role: .destructive) { remove(tag) }
            } label: {
                tagLabel(tag)
            }
            .menuStyle(.button)
            .buttonStyle(.plain)
            .menuIndicator(.hidden)
        } else if tag.stepId == nil {
            Menu {
                ForEach(catalog.triggers) { block in
                    Button(block.phrase ?? block.label) { swap(nil, to: block) }
                }
            } label: {
                tagLabel(tag)
            }
            .menuStyle(.button)
            .buttonStyle(.plain)
            .menuIndicator(.hidden)
        } else {
            Button {
                draft = tag.paramId.flatMap { values(tag.stepId)[$0]?.stored } ?? ""
                editing = Editing(tag: tag)
            } label: {
                tagLabel(tag)
            }
            .buttonStyle(.plain)
        }
    }

    // MARK: Suggestions

    private struct Suggestion: Identifiable {
        let id: String
        let group: String
        let label: String
        var systemImage: String?
        let pick: @MainActor () -> Void
    }

    private func suggestions() -> [Suggestion] {
        let search = Tokens.query(query, skip: Strings.skip)
        func blocks(_ list: [MonarchAiAutomationBlock], group: String, isTrigger: Bool) -> [Suggestion] {
            list.filter { Tokens.matches("\($0.phrase ?? $0.label) \($0.label) \($0.keywords ?? "")", search) }
                .map { block in
                    let phrase = block.phrase ?? block.label
                    return Suggestion(
                        id: "\(isTrigger ? "t" : "a")-\(block.type)",
                        group: block.group ?? group,
                        label: phrase,
                        systemImage: block.systemImage
                    ) {
                        if isTrigger {
                            swap(nil, to: block)
                        } else {
                            let id = newId()
                            commit(
                                value.inserting(
                                    .action(MonarchAiAutomationAction(id: id, type: block.type)),
                                    at: Tokens.end(of: value.steps, tail: tail)
                                )
                            )
                            tail = nil
                        }
                        query = ""
                        post(Strings.string("added", phrase))
                    }
                }
        }
        guard value.trigger != nil else {
            return blocks(catalog.triggers, group: Strings.string("triggers"), isTrigger: true)
        }
        var out: [Suggestion] = []
        // First what is missing, the most recent step first: "send a message" asks for the channel.
        if let gap = problems.reversed().first(where: { $0.kind == .param }), let paramId = gap.paramId,
            let param = param(gap.stepId, paramId)
        {
            var text = search
            if let before = param.before, text.lowercased().hasPrefix(before.lowercased() + " ") {
                text = String(text.dropFirst(before.count + 1))
            }
            func fill(_ next: MonarchAiAutomationValue, _ said: String) -> @MainActor () -> Void {
                {
                    setParam(gap.stepId, paramId, next)
                    query = ""
                    post(Strings.string("added", said))
                }
            }
            if let options = param.options {
                out += options.filter { Tokens.matches($0.label, text) }.map {
                    Suggestion(
                        id: "p-\($0.value)",
                        group: param.label,
                        label: $0.label,
                        pick: fill(.text($0.value), $0.label)
                    )
                }
            } else if !text.isEmpty, !param.isNumber || Double(text) != nil {
                let next: MonarchAiAutomationValue = param.isNumber ? .number(Double(text) ?? 0) : .text(text)
                out.append(
                    Suggestion(
                        id: "p-text",
                        group: param.label,
                        label: Strings.string("use", text),
                        pick: fill(next, text)
                    )
                )
            }
        }
        out += blocks(catalog.actions, group: Strings.string("actions"), isTrigger: false)
        var extra: [Suggestion] = []
        if case .condition(let last) = value.steps.last {
            if !last.then.isEmpty, last.otherwise.isEmpty, tail == nil {
                extra.append(
                    Suggestion(id: "otherwise", group: "", label: "\(sentenceWords.otherwise)…") { tail = .otherwise }
                )
            }
            if !last.then.isEmpty, tail == nil {
                let either = sentenceWords.either.trimmingCharacters(in: CharacterSet(charactersIn: ",،、"))
                extra.append(Suggestion(id: "either", group: "", label: "\(either)…") { tail = .either })
            }
        } else if !catalog.fields.isEmpty {
            extra.append(
                Suggestion(
                    id: "condition",
                    group: "",
                    label: Strings.string("condition"),
                    systemImage: MonarchAiFlowTokens.conditionSymbol
                ) {
                    let id = newId()
                    let step = MonarchAiFlowTokens.newStep(id: id, block: nil, fields: catalog.fields)
                    commit(value.inserting(step, at: Tokens.end(of: value.steps, tail: nil)))
                    query = ""
                    // A new condition opens at once.
                    editing = Editing(tag: Tokens.Tag(key: id, text: "", stepId: id))
                }
            )
        }
        out += extra.filter { Tokens.matches($0.label, search) }
        return out
    }

    private var suggestionList: some View {
        let items = Array(suggestions().prefix(Tokens.maxSuggestions))
        return VStack(alignment: .leading, spacing: 0) {
            if items.isEmpty {
                Text(Strings.string("noMatch"))
                    .monarchTextStyle(.caption)
                    .foregroundStyle(theme.colors.textMuted)
            }
            ForEach(Array(items.enumerated()), id: \.element.id) { index, item in
                if !item.group.isEmpty, index == 0 || items[index - 1].group != item.group {
                    Text(item.group)
                        .monarchTextStyle(.caption)
                        .foregroundStyle(theme.colors.textMuted)
                        .padding(.top, Tokens.wordSpacing)
                        .accessibilityAddTraits(.isHeader)
                }
                Button(action: item.pick) {
                    HStack(spacing: Tokens.tagInset) {
                        if let image = item.systemImage {
                            MonarchIcon(systemName: image, size: .sm)
                                .foregroundStyle(theme.colors.textMuted)
                        }
                        Text(item.label)
                            .monarchTextStyle(.body)
                            .foregroundStyle(theme.colors.textDefault)
                            .multilineTextAlignment(.leading)
                        Spacer(minLength: 0)
                    }
                    .frame(minHeight: 44)
                    .contentShape(Rectangle())
                }
                .buttonStyle(.plain)
            }
        }
    }

    // MARK: Editor sheet

    @ViewBuilder private func editor(_ tag: Tokens.Tag) -> some View {
        NavigationStack {
            ScrollView {
                VStack(alignment: .leading, spacing: Tokens.spacing) {
                    if let paramId = tag.paramId, let param = param(tag.stepId, paramId) {
                        MonarchTextField(param.label, text: $draft, prompt: param.placeholder)
                            #if os(iOS)
                                .keyboardType(param.isNumber ? .decimalPad : .default)
                            #endif
                    } else if let condition = condition(tag.stepId) {
                        MonarchConditionEditor(
                            conditions: Binding(
                                get: { self.condition(tag.stepId)?.conditions ?? [] },
                                set: { next in
                                    var updated = self.condition(tag.stepId) ?? condition
                                    updated.conditions = next
                                    commit(value.replacing(.condition(updated)))
                                }
                            ),
                            fields: catalog.fields,
                            match: Binding(
                                get: { self.condition(tag.stepId)?.match ?? .all },
                                set: { next in
                                    var updated = self.condition(tag.stepId) ?? condition
                                    updated.match = next
                                    commit(value.replacing(.condition(updated)))
                                }
                            )
                        )
                        Button(Strings.string("remove"), role: .destructive) {
                            editing = nil
                            remove(tag)
                        }
                        .buttonStyle(.monarch(.ghost, size: .sm))
                    }
                }
                .padding()
            }
            .toolbar {
                ToolbarItem(placement: .confirmationAction) {
                    Button(Strings.string("done")) {
                        if let paramId = tag.paramId, let param = param(tag.stepId, paramId) {
                            let next: MonarchAiAutomationValue? =
                                draft.isEmpty
                                ? nil : param.isNumber ? Double(draft).map { .number($0) } : .text(draft)
                            setParam(tag.stepId, paramId, next)
                        }
                        editing = nil
                    }
                }
            }
        }
    }

    // MARK: Summary and footer

    private func summary(_ rows: [Tokens.Row]) -> some View {
        VStack(alignment: .leading, spacing: Tokens.tagInset) {
            ForEach(Array(rows.enumerated()), id: \.element.id) { index, row in
                let state = result?.steps[row.id]
                HStack(alignment: .firstTextBaseline, spacing: Tokens.spacing) {
                    Text(verbatim: "\(index + 1)")
                        .monarchTextStyle(.caption)
                        .monospacedDigit()
                        .foregroundStyle(theme.colors.textMuted)
                    VStack(alignment: .leading, spacing: 0) {
                        summaryLine(row)
                        if let detail = state?.detail {
                            Text(detail).monarchTextStyle(.caption).foregroundStyle(theme.colors.textMuted)
                        }
                    }
                    .frame(maxWidth: .infinity, alignment: .leading)
                    if let state {
                        HStack(spacing: Tokens.wordSpacing) {
                            MonarchIcon(systemName: Tokens.runSymbol(state.state), size: .sm)
                                .foregroundStyle(theme.colors[role: MonarchAiFlowTokens.color(state.state)])
                            Text(MonarchAiFlowStrings.state(state.state))
                                .monarchTextStyle(.caption)
                                .foregroundStyle(theme.colors.textMuted)
                        }
                    }
                }
                .padding(.leading, CGFloat(min(row.depth, 3)) * Tokens.branchIndent)
                .accessibilityElement(children: .combine)
            }
        }
        .accessibilityElement(children: .contain)
        .accessibilityLabel(Strings.string("summary"))
    }

    private func summaryLine(_ row: Tokens.Row) -> some View {
        var lead: [String] = []
        if let branch = row.branch { lead.append("\(branch):") }
        if row.isCondition { lead.append(sentenceWords.ifWord) }
        let start = lead.isEmpty ? "" : lead.joined(separator: " ") + " "
        let rest = row.values.isEmpty ? "" : " " + row.values
        return Text(
            "\(Text(start).foregroundStyle(theme.colors.textMuted))\(Text(row.title).fontWeight(.semibold))\(Text(rest).foregroundStyle(theme.colors.textMuted))"
        )
        .monarchTextStyle(.body)
        .foregroundStyle(theme.colors.textDefault)
    }

    @ViewBuilder private func footer(_ pieces: [Tokens.Piece]) -> some View {
        let missing = problems.isEmpty ? nil : missingText(pieces)
        if saveFailed {
            note(labels.notSaved ?? Strings.string("notSaved"), symbol: Tokens.failedSymbol, color: \.dangerStrong)
        } else if testing != nil {
            HStack(spacing: Tokens.tagInset) {
                ProgressView().controlSize(.small)
                Text(labels.testing ?? Strings.string("testing"))
                    .monarchTextStyle(.caption)
                    .foregroundStyle(theme.colors.textMuted)
            }
        } else if let result {
            note(
                result.message
                    ?? (result.isSuccess
                        ? labels.passed ?? Strings.string("passed") : labels.failed ?? Strings.string("failed")),
                symbol: result.isSuccess ? Tokens.passedSymbol : Tokens.failedSymbol,
                color: result.isSuccess ? \.successStrong : \.dangerStrong
            )
        } else if asked, let missing {
            note(missing, symbol: Tokens.missingSymbol, color: \.warningStrong)
        } else if value.isEnabled {
            note(labels.on ?? Strings.string("on"), symbol: Tokens.passedSymbol, color: \.successStrong)
        }
        MonarchFlowLayout(spacing: Tokens.tagInset, justification: .trailing) {
            if testing != nil {
                Button(labels.stop ?? Strings.string("stop")) {
                    testing?.cancel()
                    testing = nil
                }
                .buttonStyle(.monarch(.ghost, size: .sm))
            } else if onTest != nil {
                Button(labels.test ?? Strings.string("test")) { test(pieces) }
                    .buttonStyle(.monarch(.ghost, size: .sm))
            }
            if onEnabledChange != nil {
                MonarchButton(
                    value.isEnabled
                        ? labels.turnOff ?? Strings.string("turnOff") : labels.turnOn ?? Strings.string("turnOn"),
                    variant: value.isEnabled ? .secondary : .primary,
                    size: .sm,
                    isLoading: isSaving
                ) {
                    toggle(pieces)
                }
            }
        }
        .frame(maxWidth: .infinity, alignment: .trailing)
    }

    private func note(_ text: String, symbol: String, color: MonarchColorRole) -> some View {
        HStack(alignment: .firstTextBaseline, spacing: Tokens.wordSpacing) {
            MonarchIcon(systemName: symbol, size: .sm)
                .foregroundStyle(theme.colors[role: color])
            Text(text)
                .monarchTextStyle(.caption)
                .foregroundStyle(theme.colors.textDefault)
        }
        .accessibilityElement(children: .combine)
    }

    // MARK: Edits

    private func newId() -> String { createId?() ?? MonarchAiFlowTokens.freshId(value) }

    private func commit(_ next: MonarchAiAutomation) {
        history.append(value)
        if history.count > 50 { history.removeFirst() }
        // A test says how the automation was, not how it is now.
        testing?.cancel()
        testing = nil
        result = nil
        saveFailed = false
        value = next
    }

    private func undo() {
        guard !isReadOnly, var before = history.popLast() else { return }
        testing?.cancel()
        testing = nil
        result = nil
        tail = nil
        before.isEnabled = value.isEnabled
        value = before
        post(Strings.string("undone"))
    }

    private func plain(_ id: String?) -> (
        blocks: [MonarchAiAutomationBlock], params: [String: MonarchAiAutomationValue], type: String
    )? {
        if let trigger = value.trigger, trigger.id == id {
            return (catalog.triggers, trigger.params, trigger.type)
        }
        if case .action(let action) = value.allSteps.first(where: { $0.id == id }) {
            return (catalog.actions, action.params, action.type)
        }
        return nil
    }

    private func condition(_ id: String?) -> MonarchAiAutomationCondition? {
        if case .condition(let condition) = value.allSteps.first(where: { $0.id == id }) { return condition }
        return nil
    }

    private func values(_ id: String?) -> [String: MonarchAiAutomationValue] { plain(id)?.params ?? [:] }

    private func param(_ id: String?, _ paramId: String) -> MonarchAiAutomationParam? {
        guard let step = plain(id) else { return nil }
        return step.blocks.first { $0.type == step.type }?.params.first { $0.id == paramId }
    }

    private func setParam(_ id: String?, _ paramId: String, _ next: MonarchAiAutomationValue?) {
        if var trigger = value.trigger, trigger.id == id {
            guard trigger.params[paramId] != next else { return }
            trigger.params[paramId] = next
            var updated = value
            updated.trigger = trigger
            commit(updated)
        } else if case .action(var action) = value.allSteps.first(where: { $0.id == id }) {
            guard action.params[paramId] != next else { return }
            action.params[paramId] = next
            commit(value.replacing(.action(action)))
        }
    }

    /// Another trigger or action in the same place. Parts with the same id keep their value.
    private func swap(_ id: String?, to block: MonarchAiAutomationBlock) {
        let known = Set(block.params.map(\.id))
        let kept = values(id).filter { known.contains($0.key) }
        if case .action(var action) = value.allSteps.first(where: { $0.id == id }) {
            action.type = block.type
            action.params = kept
            commit(value.replacing(.action(action)))
        } else {
            var updated = value
            updated.trigger = MonarchAiAutomationTrigger(
                id: value.trigger?.id ?? newId(),
                type: block.type,
                params: kept
            )
            commit(updated)
        }
    }

    private func remove(_ tag: Tokens.Tag) {
        if let paramId = tag.paramId {
            setParam(tag.stepId, paramId, nil)
        } else if let id = tag.stepId {
            tail = nil
            commit(value.removing(id))
        }
        post(Strings.string("removed", tag.text))
    }

    // MARK: Test and turn on

    private func missingText(_ pieces: [Tokens.Piece]) -> String {
        let tags = pieces.compactMap { if case .tag(let tag, _) = $0 { tag } else { nil } }
        let names = problems.map { problem -> String in
            switch problem.kind {
            case .trigger: return Strings.string("missingTrigger")
            case .steps: return Strings.string("missingAction")
            case .condition: return Strings.string("missingCondition")
            case .unknown, .param:
                if let paramId = problem.paramId, let param = param(problem.stepId, paramId) {
                    return param.label.localizedLowercase
                }
                return tags.first { $0.key == problem.stepId }?.text ?? Strings.string("unknown")
            }
        }
        var seen: Set<String> = []
        return Strings.string("missing", names.filter { seen.insert($0).inserted }.joined(separator: ", "))
    }

    /// True when it is complete. Otherwise says what is missing.
    private func ready(_ pieces: [Tokens.Piece]) -> Bool {
        if problems.isEmpty { return true }
        asked = true
        post(missingText(pieces))
        return false
    }

    private func test(_ pieces: [Tokens.Piece]) {
        guard let onTest, ready(pieces) else { return }
        testing?.cancel()
        result = nil
        post(labels.testing ?? Strings.string("testing"))
        let automation = value
        testing = Task { @MainActor in
            let outcome = await onTest(automation)
            if Task.isCancelled { return }
            testing = nil
            result = outcome
            post(
                outcome.message
                    ?? (outcome.isSuccess
                        ? labels.passed ?? Strings.string("passed") : labels.failed ?? Strings.string("failed"))
            )
        }
    }

    private func toggle(_ pieces: [Tokens.Piece]) {
        guard let onEnabledChange, !isSaving else { return }
        let enabled = !value.isEnabled
        if enabled, !ready(pieces) { return }
        var next = value
        next.isEnabled = enabled
        saveFailed = false
        isSaving = true
        let requested = next
        Task { @MainActor in
            do {
                try await onEnabledChange(enabled, requested)
                // It may have been edited while this was saving.
                value.isEnabled = enabled
                if enabled { post(labels.on ?? Strings.string("on")) }
            } catch {
                saveFailed = true
            }
            isSaving = false
        }
    }

    private func post(_ text: String) {
        AccessibilityNotification.Announcement(text).post()
    }
}

#if DEBUG
    #Preview("MonarchAiAutomationSentence") {
        let automation = MonarchAiAutomation(
            trigger: MonarchAiAutomationTrigger(
                id: "start",
                type: "form.submitted",
                params: ["form": .text("contact")]
            ),
            steps: [
                .action(
                    MonarchAiAutomationAction(
                        id: "desk",
                        type: "message.send",
                        params: ["channel": .text("front")]
                    )
                ),
                .action(
                    MonarchAiAutomationAction(
                        id: "owner",
                        type: "person.assign",
                        params: ["person": .text("jonas")]
                    )
                ),
            ]
        )

        let catalog = MonarchAiAutomationCatalog(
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
                    type: "person.assign",
                    label: "Assign a person",
                    phrase: "assign it",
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
        MonarchPreviewMatrix {
            MonarchAiAutomationSentence(
                .constant(automation),
                catalog: catalog,
                onEnabledChange: { _, _ in },
                onTest: { _ in MonarchAiAutomationTestResult(isSuccess: true) }
            )
        }
    }
#endif
